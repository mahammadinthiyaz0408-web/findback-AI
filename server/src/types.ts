export const REPORT_CATEGORIES = [
  'Audio / Tech',
  'Electronics',
  'Photography',
  'Personal Essentials',
  'Bags & Luggage',
  'Documents & IDs',
  'Other',
] as const

export type ReportType = 'lost' | 'found'

export type VisualMethod = 'perceptual_pixel' | 'descriptor_only'

export type ConfidenceTier = 'High' | 'Moderate' | 'Low'

export interface ImageFingerprint {
  mimeType: string
  byteSize: number
  width: number
  height: number
  dhash: string | null
  colorHistogram: number[]
  visualMethod: VisualMethod
  quickHash: string
}

export interface MatchExplanation {
  confidenceTier: ConfidenceTier
  visualMethod: VisualMethod
  visualScore: number
  semanticScore: number
  geoScore: number
  temporalScore: number
  matchedTerms: string[]
  fuzzyTerms: string[]
  visualSummary: string
  semanticReason: string
  geoReason: string
  timeReason: string
  summary: string
}

export interface ReportRow {
  id: string
  type: ReportType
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
  claimant_token_hash: string | null
  is_demo_seed: number
  created_at: string
}

export interface UploadRow {
  filename: string
  mime_type: string
  byte_size: number
  width: number
  height: number
  dhash: string | null
  color_histogram: string
  visual_method: VisualMethod
  quick_hash: string
  created_at: string
}

export interface MatchRow {
  id: string
  lost_report_id: string
  found_report_id: string
  overall_score: number
  visual_score: number
  semantic_score: number
  geo_score: number
  temporal_score: number
  agent_traces: string
  explanation: string | null
  status: string
  created_at: string
}

export interface VerificationAttemptRow {
  id: string
  match_id: string
  attempts_used: number
  passed: number
  handoff_code: string | null
  handoff_desk: string | null
  updated_at: string
}

export interface NotificationRow {
  id: string
  report_id: string
  match_id: string | null
  kind: 'match_found' | 'verification_passed'
  title: string
  message: string
  score: number | null
  is_read: number
  created_at: string
}

export interface PublicReportDto {
  id: string
  type: ReportType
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

export interface NotificationDto {
  id: string
  reportId: string
  matchId: string | null
  kind: 'match_found' | 'verification_passed'
  title: string
  message: string
  score: number | null
  read: boolean
  createdAt: string
}
