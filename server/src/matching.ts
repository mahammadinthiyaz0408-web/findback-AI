import crypto from 'node:crypto'
import type { ImageFingerprint } from './upload.ts'
import type { ReportRow } from './validation.ts'

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'with',
  'near',
  'by',
  'at',
  'in',
  'on',
  'of',
  'to',
  'for',
  'from',
  'my',
  'item',
  'found',
  'lost',
  'missing',
  'left',
  'small',
  'around',
])

const SYNONYMS: Record<string, string> = {
  airpod: 'airpods',
  earbud: 'earbuds',
  earphone: 'earbuds',
  earphones: 'earbuds',
  headphone: 'headphones',
  headset: 'headphones',
  navy: 'blue',
  midnight: 'blue',
  charcoal: 'black',
  dark: 'black',
  mac: 'macbook',
  laptop: 'macbook',
  notebook: 'macbook',
  fuji: 'fujifilm',
  rangefinder: 'camera',
  carabiner: 'clip',
  billfold: 'wallet',
  keyring: 'key',
  keys: 'key',
}

export function extractSemanticTokens(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w))

  const tokenSet = new Set<string>()
  for (const word of words) {
    tokenSet.add(word)
    if (SYNONYMS[word]) {
      tokenSet.add(SYNONYMS[word])
    }
    if (word === 'airpods') tokenSet.add('earbuds')
    if (word === 'earbuds') tokenSet.add('airpods')
    if (word === 'xm5' || word === 'wh-1000xm5') {
      tokenSet.add('wh1000xm5')
      tokenSet.add('sony')
      tokenSet.add('headphones')
    }
  }

  return [...tokenSet].slice(0, 32)
}

function parseTokens(jsonStr: string): string[] {
  try {
    return JSON.parse(jsonStr) as string[]
  } catch {
    return []
  }
}

function parseFingerprint(jsonStr: string | null): ImageFingerprint | null {
  if (!jsonStr) return null
  try {
    return JSON.parse(jsonStr) as ImageFingerprint
  } catch {
    return null
  }
}

function scoreVisualSimilarity(
  source: ReportRow,
  candidate: ReportRow,
  sharedTokens: string[],
): { score: number; trace: string } {
  const fpA = parseFingerprint(source.image_fingerprint)
  const fpB = parseFingerprint(candidate.image_fingerprint)

  if (fpA && fpB) {
    if (fpA.quickHash === fpB.quickHash) {
      return {
        score: 99,
        trace:
          '[HEURISTIC VISION] Exact image perceptual signature match (99%)',
      }
    }

    let dot = 0
    let magA = 0
    let magB = 0
    for (let i = 0; i < 8; i++) {
      dot += fpA.histogram[i] * fpB.histogram[i]
      magA += fpA.histogram[i] * fpA.histogram[i]
      magB += fpB.histogram[i] * fpB.histogram[i]
    }
    const cosine =
      magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0.5
    const score = Math.round(Math.min(97, Math.max(48, cosine * 96)))
    return {
      score,
      trace: `[HEURISTIC VISION] Compared byte histograms between both uploads (${score}%)`,
    }
  }

  // Fallback to visual descriptor overlap when one/both entries omit images
  const visualTerms = sharedTokens.filter((t) =>
    [
      'black',
      'blue',
      'silver',
      'green',
      'olive',
      'red',
      'carbon',
      'leather',
      'metal',
      'brass',
      'woven',
      'case',
      'strap',
      'clip',
    ].includes(t),
  )
  const base = fpA || fpB ? 64 : 58
  const score = Math.min(95, base + visualTerms.length * 9)
  return {
    score,
    trace: `[HEURISTIC VISION] Visual descriptor overlap (${visualTerms.join(', ') || 'category cues'}) -> ${score}%`,
  }
}

function scoreSemanticOverlap(
  source: ReportRow,
  candidate: ReportRow,
  tokensA: string[],
  tokensB: string[],
): { score: number; shared: string[]; trace: string } {
  const setB = new Set(tokensB)
  const shared = tokensA.filter((t) => setB.has(t))
  const unionSize = new Set([...tokensA, ...tokensB]).size || 1
  const jaccard = shared.length / unionSize
  const sameCategory =
    source.category.toLowerCase() === candidate.category.toLowerCase()

  const raw =
    (sameCategory ? 34 : 8) +
    Math.min(44, shared.length * 10) +
    Math.round(jaccard * 32)
  const score = Math.round(Math.min(98, Math.max(18, raw)))

  return {
    score,
    shared,
    trace: `[HEURISTIC SEMANTIC] ${shared.length} shared concepts (${shared.slice(0, 5).join(', ') || 'none'}) -> ${score}%`,
  }
}

function scoreGeoTemporal(
  source: ReportRow,
  candidate: ReportRow,
): { geoScore: number; temporalScore: number; trace: string } {
  const locTokensA = extractSemanticTokens(source.location_label)
  const locSetB = new Set(extractSemanticTokens(candidate.location_label))
  const locOverlap = locTokensA.filter((t) => locSetB.has(t))
  const geoScore = Math.min(98, 42 + locOverlap.length * 22)

  const timeA = Date.parse(source.occurred_at)
  const timeB = Date.parse(candidate.occurred_at)
  let temporalScore = 82

  if (!Number.isNaN(timeA) && !Number.isNaN(timeB)) {
    const diffHours = Math.abs(timeA - timeB) / (1000 * 60 * 60)
    if (diffHours <= 1) temporalScore = 96
    else if (diffHours <= 6) temporalScore = 90
    else if (diffHours <= 24) temporalScore = 82
    else if (diffHours <= 72) temporalScore = 70
    else temporalScore = 54
  }

  return {
    geoScore,
    temporalScore,
    trace: `[HEURISTIC GEO-TIME] Location fit ${geoScore}% (${locOverlap.join(', ') || 'city zone'}) · Time window fit ${temporalScore}%`,
  }
}

export interface ComputedMatch {
  id: string
  lostReportId: string
  foundReportId: string
  overallScore: number
  visualScore: number
  semanticScore: number
  geoScore: number
  temporalScore: number
  agentTraces: string[]
}

export function computeMatchesForReport(
  source: ReportRow,
  oppositeReports: ReportRow[],
): ComputedMatch[] {
  const tokensSource = parseTokens(source.extracted_tokens)
  const results: ComputedMatch[] = []

  for (const candidate of oppositeReports) {
    const tokensCand = parseTokens(candidate.extracted_tokens)
    const semantic = scoreSemanticOverlap(
      source,
      candidate,
      tokensSource,
      tokensCand,
    )
    const visual = scoreVisualSimilarity(source, candidate, semantic.shared)
    const geoTime = scoreGeoTemporal(source, candidate)

    const overallScore = Number(
      (
        visual.score * 0.3 +
        semantic.score * 0.42 +
        geoTime.geoScore * 0.16 +
        geoTime.temporalScore * 0.12
      ).toFixed(1),
    )

    if (overallScore < 42) continue

    const lostReportId = source.type === 'lost' ? source.id : candidate.id
    const foundReportId = source.type === 'found' ? source.id : candidate.id

    results.push({
      id: `match-${crypto.randomUUID().slice(0, 8)}`,
      lostReportId,
      foundReportId,
      overallScore,
      visualScore: visual.score,
      semanticScore: semantic.score,
      geoScore: geoTime.geoScore,
      temporalScore: geoTime.temporalScore,
      agentTraces: [
        visual.trace,
        semantic.trace,
        geoTime.trace,
        `[CONSENSUS] Weighted multi-agent heuristic score: ${overallScore}% (Simulated AI Agent Demo)`,
      ],
    })
  }

  return results.sort((a, b) => b.overallScore - a.overallScore).slice(0, 5)
}
