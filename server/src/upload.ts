import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { decode as decodeJpeg } from 'jpeg-js'
import { PNG } from 'pngjs'
import type { ImageFingerprint } from './types.ts'

const MAX_PIXELS = 25_000_000 // Guard against decompression bombs (<= 25 MP)
const MAX_DIMENSION = 8192

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max upload size
    files: 1,
  },
})

export function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }

  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png'
  }

  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }

  return null
}

/**
 * Strips EXIF/GPS/XMP/comment metadata chunks from JPEG buffers cleanly
 * without re-encoding image scanlines.
 */
export function stripJpegMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error('Malformed JPEG header.')
  }

  const chunks: Buffer[] = [buffer.subarray(0, 2)]
  let offset = 2

  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      throw new Error('Corrupted JPEG marker structure.')
    }

    while (offset + 1 < buffer.length && buffer[offset + 1] === 0xff) {
      offset += 1
    }
    if (offset + 1 >= buffer.length) break

    const marker = buffer[offset + 1]

    // EOI or standalone RST/TEM markers without payload length
    if (marker === 0xd9) {
      chunks.push(buffer.subarray(offset, offset + 2))
      break
    }
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(buffer.subarray(offset, offset + 2))
      offset += 2
      continue
    }

    // Start of Scan: copy entropy-coded payload to EOI
    if (marker === 0xda) {
      chunks.push(buffer.subarray(offset))
      break
    }

    if (offset + 4 > buffer.length) {
      throw new Error('Truncated JPEG segment.')
    }

    const segmentLen = buffer.readUInt16BE(offset + 2)
    if (segmentLen < 2 || offset + 2 + segmentLen > buffer.length) {
      throw new Error('Invalid JPEG segment length.')
    }

    // Drop APP1-APP15 (0xE1..0xEF, includes EXIF/GPS/XMP/IPTC) and COM (0xFE)
    const isMetadataMarker =
      (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe
    if (!isMetadataMarker) {
      chunks.push(buffer.subarray(offset, offset + 2 + segmentLen))
    }

    offset += 2 + segmentLen
  }

  return Buffer.concat(chunks)
}

/**
 * Strips PNG metadata chunks (eXIf, tEXt, zTXt, iTXt, tIME) while keeping pixels intact.
 */
export function stripPngMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 8) {
    throw new Error('Truncated PNG file.')
  }

  const chunks: Buffer[] = [buffer.subarray(0, 8)]
  const dropTypes = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'])
  let offset = 8
  let sawIend = false

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii')
    const totalLen = 12 + length

    if (offset + totalLen > buffer.length) {
      throw new Error('Invalid PNG chunk length.')
    }

    if (!dropTypes.has(type)) {
      chunks.push(buffer.subarray(offset, offset + totalLen))
    }

    offset += totalLen
    if (type === 'IEND') {
      sawIend = true
      break
    }
  }

  if (!sawIend) {
    throw new Error('Malformed PNG missing IEND terminator.')
  }

  return Buffer.concat(chunks)
}

/**
 * Strips EXIF / XMP RIFF subchunks from WebP uploads and clears VP8X metadata flags.
 */
export function stripWebpMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 12) {
    throw new Error('Truncated WebP file.')
  }

  const subchunks: Buffer[] = []
  let offset = 12

  while (offset + 8 <= buffer.length) {
    const fourCC = buffer.subarray(offset, offset + 4).toString('ascii')
    const size = buffer.readUInt32LE(offset + 4)
    const paddedSize = size + (size & 1)
    const end = offset + 8 + paddedSize

    if (end > buffer.length) {
      throw new Error('Corrupted WebP chunk length.')
    }

    if (fourCC !== 'EXIF' && fourCC !== 'XMP ') {
      const chunkCopy = Buffer.from(buffer.subarray(offset, end))
      if (fourCC === 'VP8X' && size >= 10) {
        // Clear XMP (bit 2 = 0x04) and EXIF (bit 3 = 0x08) flags in VP8X header
        chunkCopy[8] = chunkCopy[8] & ~0x0c
      }
      subchunks.push(chunkCopy)
    }

    offset = end
  }

  const body = Buffer.concat(subchunks)
  const header = Buffer.alloc(12)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(body.length + 4, 4)
  header.write('WEBP', 8, 'ascii')

  return Buffer.concat([header, body])
}

export function stripImageMetadata(buffer: Buffer, mimeType: string): Buffer {
  if (mimeType === 'image/jpeg') return stripJpegMetadata(buffer)
  if (mimeType === 'image/png') return stripPngMetadata(buffer)
  if (mimeType === 'image/webp') return stripWebpMetadata(buffer)
  throw new Error('Unsupported image MIME type.')
}

function readJpegDimensions(buffer: Buffer): { width: number; height: number } {
  let offset = 2
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) break
    while (offset + 1 < buffer.length && buffer[offset + 1] === 0xff) {
      offset += 1
    }
    const marker = buffer[offset + 1]
    if (marker === 0xd9 || marker === 0xda) break
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    const segLen = buffer.readUInt16BE(offset + 2)
    if (segLen < 2 || offset + 2 + segLen > buffer.length) break

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    if (isSof && segLen >= 7) {
      const height = buffer.readUInt16BE(offset + 5)
      const width = buffer.readUInt16BE(offset + 7)
      return { width, height }
    }
    offset += 2 + segLen
  }
  return { width: 0, height: 0 }
}

function validatePixelDimensions(width: number, height: number) {
  if (
    width <= 0 ||
    height <= 0 ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION ||
    width * height > MAX_PIXELS
  ) {
    throw new Error('Image dimensions exceed safe processing bounds.')
  }
}

/**
 * Computes a 64-bit difference hash (dHash) from decoded RGBA pixels using a 9x8 luminance grid.
 */
export function computeDHashFromRgba(
  data: Uint8Array | Buffer,
  width: number,
  height: number,
): string {
  const cols = 9
  const rows = 8
  const grid: number[] = new Array(cols * rows).fill(0)

  for (let row = 0; row < rows; row++) {
    const yStart = Math.floor((row * height) / rows)
    const yEnd = Math.max(yStart + 1, Math.floor(((row + 1) * height) / rows))
    for (let col = 0; col < cols; col++) {
      const xStart = Math.floor((col * width) / cols)
      const xEnd = Math.max(xStart + 1, Math.floor(((col + 1) * width) / cols))

      let lumSum = 0
      let samples = 0
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const idx = (y * width + x) * 4
          const r = data[idx] ?? 0
          const g = data[idx + 1] ?? 0
          const b = data[idx + 2] ?? 0
          lumSum += 0.299 * r + 0.587 * g + 0.114 * b
          samples += 1
        }
      }
      grid[row * cols + col] = samples > 0 ? lumSum / samples : 0
    }
  }

  let hex = ''
  for (let row = 0; row < rows; row++) {
    let byteVal = 0
    for (let col = 0; col < 8; col++) {
      const left = grid[row * cols + col]
      const right = grid[row * cols + col + 1]
      if (left < right) {
        byteVal |= 1 << (7 - col)
      }
    }
    hex += byteVal.toString(16).padStart(2, '0')
  }

  return hex
}

/**
 * Computes a 12-bin perceptual HSV/neutral color histogram from decoded RGBA pixels.
 * Bins: 0=dark, 1=neutral gray, 2=white, 3..11=hue sectors (40 degrees each).
 */
export function computeColorHistogramFromRgba(
  data: Uint8Array | Buffer,
  width: number,
  height: number,
): number[] {
  const bins = new Array<number>(12).fill(0)
  const totalPixels = width * height
  const stride = Math.max(1, Math.floor(totalPixels / 4096))
  let counted = 0

  for (let p = 0; p < totalPixels; p += stride) {
    const idx = p * 4
    const alpha = data[idx + 3] ?? 255
    if (alpha < 32) continue

    const r = (data[idx] ?? 0) / 255
    const g = (data[idx + 1] ?? 0) / 255
    const b = (data[idx + 2] ?? 0) / 255

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const delta = max - min
    const sat = max === 0 ? 0 : delta / max

    if (max < 0.22) {
      bins[0] += 1
    } else if (sat < 0.18) {
      bins[max >= 0.72 ? 2 : 1] += 1
    } else {
      let hue = 0
      if (delta > 0) {
        if (max === r) hue = ((g - b) / delta) % 6
        else if (max === g) hue = (b - r) / delta + 2
        else hue = (r - g) / delta + 4
        hue *= 60
        if (hue < 0) hue += 360
      }
      const sector = Math.min(8, Math.floor(hue / 40))
      bins[3 + sector] += 1
    }
    counted += 1
  }

  return bins.map((count) =>
    counted > 0 ? Number((count / counted).toFixed(4)) : 0,
  )
}

export function computeImageFingerprint(
  cleanBuffer: Buffer,
  mimeType: string,
): ImageFingerprint {
  const quickHash = crypto
    .createHash('sha256')
    .update(cleanBuffer)
    .digest('hex')
    .slice(0, 16)

  if (mimeType === 'image/png') {
    if (cleanBuffer.length < 24) {
      throw new Error('Malformed PNG header.')
    }
    const preWidth = cleanBuffer.readUInt32BE(16)
    const preHeight = cleanBuffer.readUInt32BE(20)
    validatePixelDimensions(preWidth, preHeight)

    const decoded = PNG.sync.read(cleanBuffer)
    validatePixelDimensions(decoded.width, decoded.height)

    return {
      mimeType,
      byteSize: cleanBuffer.length,
      width: decoded.width,
      height: decoded.height,
      dhash: computeDHashFromRgba(decoded.data, decoded.width, decoded.height),
      colorHistogram: computeColorHistogramFromRgba(
        decoded.data,
        decoded.width,
        decoded.height,
      ),
      visualMethod: 'perceptual_pixel',
      quickHash,
    }
  }

  if (mimeType === 'image/jpeg') {
    const preDim = readJpegDimensions(cleanBuffer)
    if (preDim.width > 0 && preDim.height > 0) {
      validatePixelDimensions(preDim.width, preDim.height)
    }

    const decoded = decodeJpeg(cleanBuffer, {
      useTArray: true,
      maxResolutionInMP: 25,
      maxMemoryUsageInMB: 128,
    })
    validatePixelDimensions(decoded.width, decoded.height)

    return {
      mimeType,
      byteSize: cleanBuffer.length,
      width: decoded.width,
      height: decoded.height,
      dhash: computeDHashFromRgba(decoded.data, decoded.width, decoded.height),
      colorHistogram: computeColorHistogramFromRgba(
        decoded.data,
        decoded.width,
        decoded.height,
      ),
      visualMethod: 'perceptual_pixel',
      quickHash,
    }
  }

  // WebP: sanitized of EXIF/XMP chunks; honestly reports descriptor_only without pure-JS VP8 decode
  return {
    mimeType,
    byteSize: cleanBuffer.length,
    width: 0,
    height: 0,
    dhash: null,
    colorHistogram: [],
    visualMethod: 'descriptor_only',
    quickHash,
  }
}

export function saveValidatedImage(
  buffer: Buffer,
  uploadsDir: string,
): {
  filename: string
  imageUrl: string
  fingerprint: ImageFingerprint
} {
  const mimeType = detectImageMime(buffer)
  if (!mimeType || !ALLOWED_MIME_EXT[mimeType]) {
    throw new Error('Unsupported or invalid image file. Allowed: JPEG, PNG, WebP.')
  }

  const sanitized = stripImageMetadata(buffer, mimeType)
  const fingerprint = computeImageFingerprint(sanitized, mimeType)
  const ext = ALLOWED_MIME_EXT[mimeType]
  const filename = `${crypto.randomUUID()}${ext}`
  const targetPath = path.join(uploadsDir, filename)

  fs.mkdirSync(uploadsDir, { recursive: true })
  fs.writeFileSync(targetPath, sanitized)

  return {
    filename,
    imageUrl: `/api/uploads/${filename}`,
    fingerprint,
  }
}
