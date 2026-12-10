import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { UPLOADS_DIR } from './db.ts'

export interface ImageFingerprint {
  mimeType: string
  byteSize: number
  histogram: number[]
  quickHash: string
}

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
    files: 1,
  },
})

export function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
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

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }

  return null
}

export function computeImageFingerprint(
  buffer: Buffer,
  mimeType: string,
): ImageFingerprint {
  const buckets = [0, 0, 0, 0, 0, 0, 0, 0]
  const stride = Math.max(1, Math.floor(buffer.length / 4096))
  let sampled = 0

  for (let i = 0; i < buffer.length; i += stride) {
    const bucketIdx = Math.min(7, Math.floor((buffer[i] / 256) * 8))
    buckets[bucketIdx] += 1
    sampled += 1
  }

  const normalized = buckets.map((count) =>
    sampled > 0 ? Number((count / sampled).toFixed(4)) : 0,
  )

  const quickHash = crypto
    .createHash('sha256')
    .update(buffer)
    .digest('hex')
    .slice(0, 16)

  return {
    mimeType,
    byteSize: buffer.length,
    histogram: normalized,
    quickHash,
  }
}

export function saveValidatedImage(buffer: Buffer): {
  filename: string
  imageUrl: string
  fingerprint: ImageFingerprint
} {
  const mimeType = detectImageMime(buffer)
  if (!mimeType || !ALLOWED_MIME_EXT[mimeType]) {
    throw new Error('Unsupported or invalid image file. Allowed: JPEG, PNG, WebP.')
  }

  const ext = ALLOWED_MIME_EXT[mimeType]
  const filename = `${crypto.randomUUID()}${ext}`
  const targetPath = path.join(UPLOADS_DIR, filename)

  fs.writeFileSync(targetPath, buffer)

  return {
    filename,
    imageUrl: `/api/uploads/${filename}`,
    fingerprint: computeImageFingerprint(buffer, mimeType),
  }
}
