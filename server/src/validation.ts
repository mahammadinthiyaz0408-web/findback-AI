import { z } from 'zod'
import {
  REPORT_CATEGORIES,
  type MatchExplanation,
  type NotificationDto,
  type NotificationRow,
  type PublicReportDto,
  type ReportRow,
} from './types.ts'

export { REPORT_CATEGORIES }

export const UPLOAD_URL_REGEX = /^\/api\/uploads\/([a-f0-9-]+\.(jpg|png|webp))$/

export const createReportSchema = z.object({
  type: z.enum(['lost', 'found']),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  category: z.enum(REPORT_CATEGORIES).or(z.string().trim().min(2).max(60)),
  description: z
    .string()
    .trim()
    .min(6, 'Description must be at least 6 characters')
    .max(1200),
  locationLabel: z.string().trim().min(2, 'Location is required').max(160),
  occurredAt: z.string().trim().min(2, 'Time window is required').max(80),
  imageUrl: z
    .string()
    .trim()
    .regex(UPLOAD_URL_REGEX, 'Invalid image upload URL')
    .nullable()
    .optional(),
  privateCluePrompt: z
    .string()
    .trim()
    .min(4, 'Verification prompt is required')
    .max(200)
    .optional(),
  privateClueAnswer: z
    .string()
    .trim()
    .min(2, 'Private verification clue is required')
    .max(140),
  reporterAlias: z.string().trim().min(2, 'Display alias must be at least 2 characters').max(60).optional(),
  reporterContact: z.string().trim().min(3, 'Protected contact is required').max(140),
})

export const verifyClaimSchema = z.object({
  answer: z.string().trim().min(1, 'Answer is required').max(160),
})

export const reportsQuerySchema = z.object({
  type: z.enum(['lost', 'found']).optional(),
  category: z.string().trim().max(60).optional(),
  status: z.enum(['open', 'matched', 'verified', 'recovered']).optional(),
  q: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
})

export function safeParseStringArray(jsonStr: string): string[] {
  try {
    const parsed = JSON.parse(jsonStr)
    return Array.isArray(parsed) ? (parsed as string[]) : []
  } catch {
    return []
  }
}

export function safeParseExplanation(jsonStr: string | null): MatchExplanation | null {
  if (!jsonStr) return null
  try {
    return JSON.parse(jsonStr) as MatchExplanation
  } catch {
    return null
  }
}

export function toPublicReportDto(
  row: ReportRow,
  matchCount?: number,
): PublicReportDto & { matchCount?: number } {
  const dto: PublicReportDto & { matchCount?: number } = {
    id: row.id,
    type: row.type,
    status: row.status,
    title: row.title,
    category: row.category,
    description: row.description,
    locationLabel: row.location_label,
    occurredAt: row.occurred_at,
    imageUrl: row.image_url,
    extractedTokens: safeParseStringArray(row.extracted_tokens),
    reporterAlias: row.reporter_alias,
    isDemoSeed: row.is_demo_seed === 1,
    createdAt: row.created_at,
  }
  if (typeof matchCount === 'number') {
    dto.matchCount = matchCount
  }
  return dto
}

export function toNotificationDto(row: NotificationRow): NotificationDto {
  return {
    id: row.id,
    reportId: row.report_id,
    matchId: row.match_id,
    kind: row.kind,
    title: row.title,
    message: row.message,
    score: row.score,
    read: row.is_read === 1,
    createdAt: row.created_at,
  }
}
