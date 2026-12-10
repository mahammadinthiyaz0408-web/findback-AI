export const REPORT_CATEGORIES = [
  'Audio / Tech',
  'Electronics',
  'Photography',
  'Personal Essentials',
  'Bags & Luggage',
  'Documents & IDs',
  'Other',
] as const

export type VisualMethod = 'perceptual_pixel' | 'descriptor_only'
export type ConfidenceTier = 'High' | 'Moderate' | 'Low'

export interface ImageFingerprintDto {
  mimeType: string
  byteSize: number
  width: number
  height: number
  dhash: string | null
  colorHistogram: number[]
  visualMethod: VisualMethod
  quickHash: string
}

export interface ImageUploadResponse {
  filename: string
  imageUrl: string
  fingerprint: ImageFingerprintDto
}

export interface MatchExplanationDto {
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
  matchCount?: number
}

export interface LiveMatchDto {
  id: string
  lostReportId: string
  foundReportId: string
  overallScore: number
  visualScore: number
  semanticScore: number
  geoScore: number
  temporalScore: number
  agentTraces: string[]
  explanation: MatchExplanationDto | null
  status: string
  createdAt: string
  counterpart: PublicReportDto | null
}

export interface CreateReportPayload {
  type: 'lost' | 'found'
  title: string
  category: string
  description: string
  locationLabel: string
  occurredAt: string
  imageUrl?: string | null
  privateCluePrompt?: string
  privateClueAnswer: string
  reporterAlias?: string
  reporterContact: string
}

export interface VerificationChallengeDto {
  matchId: string
  itemTitle: string
  locationLabel: string
  challengeMode: 'demo_choices' | 'free_text'
  prompt: string
  options: string[]
  attemptsUsed: number
  maxAttempts: number
  passed: boolean
  handoffCode: string | null
  handoffDesk: string | null
  protectedContact: string | null
}

export interface VerificationSubmitResult {
  passed: boolean
  handoffCode?: string
  handoffDesk?: string
  protectedContact?: string
  reporterAlias?: string
  attemptsRemaining?: number
  message: string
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

export class ApiHttpError extends Error {
  status: number
  details?: Array<{ path: string; message: string }>

  constructor(
    message: string,
    status: number,
    details?: Array<{ path: string; message: string }>,
  ) {
    super(message)
    this.name = 'ApiHttpError'
    this.status = status
    this.details = details
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'
const CLAIM_TOKENS_KEY = 'findback_claim_tokens_v1'

export function saveClaimantToken(reportId: string, token: string): void {
  if (typeof window === 'undefined' || !token) return
  try {
    const raw = window.sessionStorage.getItem(CLAIM_TOKENS_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {}
    map[reportId] = token
    window.sessionStorage.setItem(CLAIM_TOKENS_KEY, JSON.stringify(map))
  } catch {
    // Ignore storage unavailability in private contexts
  }
}

export function getClaimantToken(reportId?: string | null): string | undefined {
  if (typeof window === 'undefined' || !reportId) return undefined
  try {
    const raw = window.sessionStorage.getItem(CLAIM_TOKENS_KEY)
    if (!raw) return undefined
    const map = JSON.parse(raw) as Record<string, string>
    return map[reportId]
  } catch {
    return undefined
  }
}

export function getAnyMatchClaimantToken(
  lostReportId?: string | null,
  foundReportId?: string | null,
): string | undefined {
  return getClaimantToken(lostReportId) ?? getClaimantToken(foundReportId)
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & {
    error?: string
    details?: Array<{ path: string; message: string }>
  }
  if (!res.ok) {
    const detailMsg = data.details?.[0]?.message
    const combined =
      detailMsg && data.error === 'Validation failed'
        ? `${data.error}: ${detailMsg}`
        : data.error || `Request failed with status ${res.status}`
    throw new ApiHttpError(combined, res.status, data.details)
  }
  return data
}

export async function checkBackendHealth(): Promise<{
  ok: boolean
  reportsCount: number
  matchesCount: number
  unreadNotificationsCount: number
}> {
  const res = await fetch(`${API_BASE}/health`)
  return parseJson(res)
}

export async function uploadItemImage(file: File): Promise<ImageUploadResponse> {
  const formData = new FormData()
  formData.append('image', file)
  const res = await fetch(`${API_BASE}/uploads/image`, {
    method: 'POST',
    body: formData,
  })
  return parseJson(res)
}

export async function submitReport(payload: CreateReportPayload): Promise<{
  report: PublicReportDto
  claimantToken: string
  matches: LiveMatchDto[]
}> {
  const res = await fetch(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = await parseJson<{
    report: PublicReportDto
    claimantToken: string
    matches: LiveMatchDto[]
  }>(res)
  if (result.claimantToken) {
    saveClaimantToken(result.report.id, result.claimantToken)
  }
  return result
}

export interface FetchReportsOptions {
  type?: 'lost' | 'found'
  category?: string
  status?: 'open' | 'matched' | 'verified' | 'recovered'
  q?: string
  limit?: number
  offset?: number
}

export async function fetchReports(
  options?: FetchReportsOptions,
): Promise<{
  reports: PublicReportDto[]
  total: number
  limit: number
  offset: number
}> {
  const params = new URLSearchParams()
  if (options?.type) params.set('type', options.type)
  if (options?.category && options.category !== 'all') {
    params.set('category', options.category)
  }
  if (options?.status) params.set('status', options.status)
  if (options?.q?.trim()) params.set('q', options.q.trim())
  if (typeof options?.limit === 'number') params.set('limit', String(options.limit))
  if (typeof options?.offset === 'number') params.set('offset', String(options.offset))

  const qs = params.toString()
  const res = await fetch(`${API_BASE}/reports${qs ? `?${qs}` : ''}`)
  return parseJson(res)
}

export async function fetchMatchesForReport(
  reportId: string,
): Promise<{ matches: LiveMatchDto[] }> {
  const res = await fetch(`${API_BASE}/matches/${encodeURIComponent(reportId)}`)
  return parseJson(res)
}

export async function fetchVerificationChallenge(
  matchId: string,
  claimantToken?: string,
): Promise<VerificationChallengeDto> {
  const headers: Record<string, string> = {}
  if (claimantToken) {
    headers['x-claimant-token'] = claimantToken
  }
  const res = await fetch(
    `${API_BASE}/verification/${encodeURIComponent(matchId)}/challenge`,
    { headers },
  )
  return parseJson(res)
}

export async function verifyOwnershipClaim(
  matchId: string,
  answer: string,
  claimantToken?: string,
): Promise<VerificationSubmitResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (claimantToken) {
    headers['x-claimant-token'] = claimantToken
  }
  const res = await fetch(
    `${API_BASE}/verification/${encodeURIComponent(matchId)}/verify`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ answer }),
    },
  )
  const data = (await res.json()) as VerificationSubmitResult & { error?: string }
  if (!res.ok && res.status !== 403 && res.status !== 429) {
    throw new ApiHttpError(
      data.error || `Verification error (${res.status})`,
      res.status,
    )
  }
  return data
}

export async function fetchNotifications(
  unreadOnly = false,
): Promise<{ notifications: NotificationDto[]; unreadCount: number }> {
  const qs = unreadOnly ? '?unread=true' : ''
  const res = await fetch(`${API_BASE}/notifications${qs}`)
  return parseJson(res)
}

export async function markNotificationRead(
  id: string,
): Promise<{ ok: boolean; unreadCount: number }> {
  const res = await fetch(
    `${API_BASE}/notifications/${encodeURIComponent(id)}/read`,
    { method: 'PATCH' },
  )
  return parseJson(res)
}

export async function markAllNotificationsRead(): Promise<{
  ok: boolean
  unreadCount: number
}> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, {
    method: 'POST',
  })
  return parseJson(res)
}
