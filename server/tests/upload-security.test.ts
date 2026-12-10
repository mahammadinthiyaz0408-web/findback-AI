import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import jpeg from 'jpeg-js'
import { PNG } from 'pngjs'
import {
  computeImageFingerprint,
  detectImageMime,
  saveValidatedImage,
  stripImageMetadata,
} from '../src/upload.ts'

function makeSyntheticPng(
  width: number,
  height: number,
  paint: (x: number, y: number) => [number, number, number],
): Buffer {
  const png = new PNG({ width, height })
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = paint(x, y)
      const idx = (y * width + x) * 4
      png.data[idx] = r
      png.data[idx + 1] = g
      png.data[idx + 2] = b
      png.data[idx + 3] = 255
    }
  }
  return PNG.sync.write(png)
}

function injectPngTextChunk(pngBuffer: Buffer, key: string, text: string): Buffer {
  // Insert ancillary tEXt chunk right before IEND (final 12 bytes)
  const payload = Buffer.from(`${key}\0${text}`, 'utf8')
  const chunk = Buffer.alloc(12 + payload.length)
  chunk.writeUInt32BE(payload.length, 0)
  chunk.write('tEXt', 4, 'ascii')
  payload.copy(chunk, 8)
  chunk.writeUInt32BE(0, 8 + payload.length) // placeholder CRC unused by strip scanner
  const prefix = pngBuffer.subarray(0, pngBuffer.length - 12)
  const iend = pngBuffer.subarray(pngBuffer.length - 12)
  return Buffer.concat([prefix, chunk, iend])
}

function makeJpegWithExif(width: number, height: number, exifText: string): Buffer {
  const rgba = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      rgba[idx] = (x * 7) % 255
      rgba[idx + 1] = (y * 9) % 255
      rgba[idx + 2] = 180
      rgba[idx + 3] = 255
    }
  }
  const encoded = jpeg.encode({ width, height, data: rgba }, 85).data

  // Splice synthetic APP1 EXIF segment immediately after SOI (0xFF 0xD8)
  const exifPayload = Buffer.from(`Exif\0\0${exifText}`, 'utf8')
  const app1Header = Buffer.alloc(4)
  app1Header[0] = 0xff
  app1Header[1] = 0xe1
  app1Header.writeUInt16BE(exifPayload.length + 2, 2)

  return Buffer.concat([
    encoded.subarray(0, 2),
    app1Header,
    exifPayload,
    encoded.subarray(2),
  ])
}

describe('Upload Security & Perceptual Pixel Fingerprinting', () => {
  const tempDirs: string[] = []

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
    tempDirs.length = 0
  })

  it('rejects non-image payloads claiming to be images via magic-byte check', () => {
    const fakePng = Buffer.from('NOT_A_REAL_PNG_SCRIPT_<script>alert(1)</script>')
    expect(detectImageMime(fakePng)).toBeNull()

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fb-up-'))
    tempDirs.push(outDir)
    expect(() => saveValidatedImage(fakePng, outDir)).toThrow(/Unsupported/i)
  })

  it('strips PNG tEXt/EXIF metadata while preserving readable pixel dimensions', () => {
    const basePng = makeSyntheticPng(32, 32, (x, y) => [
      x > 16 ? 240 : 20,
      y > 16 ? 200 : 40,
      120,
    ])
    const dirtyPng = injectPngTextChunk(basePng, 'GPSCoordinates', '37.7749,-122.4194')
    expect(dirtyPng.includes(Buffer.from('GPSCoordinates'))).toBe(true)

    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fb-up-'))
    tempDirs.push(outDir)
    const saved = saveValidatedImage(dirtyPng, outDir)

    const diskBytes = fs.readFileSync(path.join(outDir, saved.filename))
    expect(diskBytes.includes(Buffer.from('GPSCoordinates'))).toBe(false)
    expect(saved.fingerprint.visualMethod).toBe('perceptual_pixel')
    expect(saved.fingerprint.width).toBe(32)
    expect(saved.fingerprint.height).toBe(32)
    expect(saved.fingerprint.dhash).toMatch(/^[a-f0-9]{16}$/)
    expect(saved.fingerprint.colorHistogram).toHaveLength(12)
  })

  it('strips JPEG APP1 EXIF GPS segments completely on save', () => {
    const dirtyJpeg = makeJpegWithExif(24, 24, 'SECRET_CAMERA_SERIAL_9988')
    expect(dirtyJpeg.includes(Buffer.from('SECRET_CAMERA_SERIAL_9988'))).toBe(true)

    const cleaned = stripImageMetadata(dirtyJpeg, 'image/jpeg')
    expect(cleaned.includes(Buffer.from('SECRET_CAMERA_SERIAL_9988'))).toBe(false)

    const fp = computeImageFingerprint(cleaned, 'image/jpeg')
    expect(fp.visualMethod).toBe('perceptual_pixel')
    expect(fp.width).toBe(24)
    expect(fp.height).toBe(24)
    expect(fp.dhash).toMatch(/^[a-f0-9]{16}$/)
  })

  it('blocks extreme-dimension PNG decompression bombs before allocating pixel buffers', () => {
    const bomb = Buffer.from(makeSyntheticPng(8, 8, () => [10, 20, 30]))
    // Overwrite IHDR width/height to 20000x20000 without allocating memory
    bomb.writeUInt32BE(20000, 16)
    bomb.writeUInt32BE(20000, 20)

    expect(() => computeImageFingerprint(bomb, 'image/png')).toThrow(/exceed safe/i)
  })

  it('produces identical dHash for differently sized PNGs depicting the same visual gradient pattern', () => {
    const paint = (x: number, y: number, w: number, h: number): [number, number, number] => [
      Math.round((x / w) * 255),
      Math.round((y / h) * 200),
      40,
    ]
    const small = makeSyntheticPng(32, 32, (x, y) => paint(x, y, 32, 32))
    const larger = makeSyntheticPng(64, 64, (x, y) => paint(x, y, 64, 64))

    const fpSmall = computeImageFingerprint(small, 'image/png')
    const fpLarge = computeImageFingerprint(larger, 'image/png')

    expect(fpSmall.dhash).toBe(fpLarge.dhash)
  })
})
