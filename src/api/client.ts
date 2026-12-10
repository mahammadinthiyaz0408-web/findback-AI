export interface ImageFingerprintDto {
  mimeType: string
  byteSize: number
  histogram: number[]
  quickHash: string
}

export interface ImageUploadResponse {
  filename: string
  imageUrl: string
  fingerprint: ImageFingerprintDto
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
  imageFingerprint?: ImageFingerprintDto | null
  privateCluePrompt?: string
  privateClueAnswer: string
  reporterAlias?: string
  reporterContact: string
}

export interface VerificationChallengeDto {
  matchId: string
  itemTitle: string
  locationLabel: string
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

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`)
  }
  return data
}

export async function checkBackendHealth(): Promise<{
  ok: boolean
  reportsCount: number
  matchesCount: number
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

export async function submitReport(
  payload: CreateReportPayload,
): Promise<{ report: PublicReportDto; matches: LiveMatchDto[] }> {
  const res = await fetch(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseJson(res)
}

export async function fetchReports(
  type?: 'lost' | 'found',
  q?: string,
): Promise<{ reports: PublicReportDto[] }> {
  const params = new URLSearchParams()
  if (type) params.set('type', type)
  if (q) params.set('q', q)
  const qs = params.toString()
  const res = await fetch(`${API_BASE}/reports${qs ? `?${qs}` : ''}`)
  return parseJson(res)
}

export async function fetchVerificationChallenge(
  matchId: string,
): Promise<VerificationChallengeDto> {
  const res = await fetch(`${API_BASE}/verification/${matchId}/challenge`)
  return parseJson(res)
}

export async function verifyOwnershipClaim(
  matchId: string,
  answer: string,
): Promise<VerificationSubmitResult> {
  const res = await fetch(`${API_BASE}/verification/${matchId}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer }),
  })
  const data = (await res.json()) as VerificationSubmitResult & { error?: string }
  if (!res.ok && res.status !== 403 && res.status !== 429) {
    throw new Error(data.error || `Verification error (${res.status})`)
  }
  return data
}
