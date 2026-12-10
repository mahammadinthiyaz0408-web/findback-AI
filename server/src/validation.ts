import { z } from 'zod'

export const REPORT_CATEGORIES = [
  'Audio / Tech',
  'Electronics',
  'Photography',
  'Personal Essentials',
  'Bags & Luggage',
  'Documents & IDs',
  'Other',
] as const

export const createReportSchema = z.object({
  type: z.enum(['lost', 'found']),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  category: z.string().trim().min(2).max(60),
  description: z
    .string()
    .trim()
    .min(6, 'Description must be at least 6 characters')
    .max(1200),
  locationLabel: z.string().trim().min(2, 'Location is required').max(160),
  occurredAt: z.string().trim().min(2).max(80),
  imageUrl: z
    .string()
    .trim()
    .regex(/^\/api\/uploads\/[a-zA-Z0-9._-]+$/, 'Invalid image upload URL')
    .nullable()
    .optional(),
  imageFingerprint: z
    .object({
      mimeType: z.string(),
      byteSize: z.number(),
      histogram: z.array(z.number()).length(8),
      quickHash: z.string(),
    })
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
  reporterAlias: z.string().trim().min(2).max(60).optional(),
  reporterContact: z.string().trim().min(3, 'Protected contact is required').max(140),
})

export const verifyClaimSchema = z.object({
  answer: z.string().trim().min(1, 'Answer is required').max(160),
})

export interface ReportRow {
  id: string
  type: 'lost' | 'found'
  status: string
  title: string
  category: string
  description: string
  location_label: string
  occurred_at: string
  image_url: string | null
  image_fingerprint: string | null
  extracted_tokens: string
  private_clue_prompt: string
  private_clue_answer_hash: string
  private_clue_options: string
  reporter_alias: string
  reporter_contact: string
  is_demo_seed: number
  created_at: string
}

export interface PublicReportDto {
  id: string
  type: 'lost' | 'found'
  status: string
  title: string
  category: string
  description: string
  locationLabel: string
  occurredAt: string
  imageUrl: string | null
  extractedTokens: string[]
  reporterAlias: string
  isDemoSeed: boolean
  createdAt: string
}

export function safeParseStringArray(jsonStr: string): string[] {
  try {
    const parsed = JSON.parse(jsonStr)
    return Array.isArray(parsed) ? (parsed as string[]) : []
  } catch {
    return []
  }
}

export function toPublicReportDto(row: ReportRow): PublicReportDto {
  return {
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
}

const DISTRACTOR_POOL: Record<string, string[]> = {
  'Audio / Tech': [
    'Silver monogrammed initials on inner hinge',
    'Red reflective tape strip on case top',
    'White airline dual-prong adapter inside pouch',
  ],
  Electronics: [
    'Blue anodized corner bumper with scratch',
    'Custom geometric decal near charging port',
    'Matte grey silicone sleeve with label',
  ],
  Photography: [
    'Blue leather half-case + serial ending 114',
    'Yellow paracord wrist strap + clear UV filter',
    'Matte black thumb grip + spare lens cap',
  ],
  'Personal Essentials': [
    'Compass rose icon + stamped tag 404-N',
    'Red paracord knot on brass split ring',
    'Embossed initials K.M. inside pocket',
  ],
}

export function buildShuffledOptions(category: string, realAnswer: string): string[] {
  const pool =
    DISTRACTOR_POOL[category] ?? [
      'Small silver engraving near the inner edge',
      'Faint blue ink mark on the underside',
      'Braided dark strap attached to the loop',
    ]

  const distractors = pool
    .filter((d) => d.toLowerCase() !== realAnswer.trim().toLowerCase())
    .slice(0, 2)

  const combined = [realAnswer.trim(), ...distractors]
  // Deterministic-free shuffle for presentation order
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = combined[i]
    combined[i] = combined[j]
    combined[j] = temp
  }
  return combined
}
