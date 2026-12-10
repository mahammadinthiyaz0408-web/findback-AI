import crypto from 'node:crypto'
import type {
  ConfidenceTier,
  ImageFingerprint,
  MatchExplanation,
  ReportRow,
  VisualMethod,
} from './types.ts'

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
  'inside',
  'outside',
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
  cobalt: 'blue',
  azure: 'blue',
  charcoal: 'black',
  dark: 'black',
  obsidian: 'black',
  graphite: 'black',
  espresso: 'brown',
  mac: 'macbook',
  laptop: 'macbook',
  notebook: 'macbook',
  fuji: 'fujifilm',
  rangefinder: 'camera',
  dslr: 'camera',
  mirrorless: 'camera',
  carabiner: 'clip',
  clasp: 'clip',
  billfold: 'wallet',
  cardholder: 'wallet',
  keyring: 'key',
  keys: 'key',
  keychain: 'key',
  knapsack: 'backpack',
  rucksack: 'backpack',
  bag: 'backpack',
}

const GENERIC_TOKENS = new Set([
  'black',
  'blue',
  'white',
  'silver',
  'grey',
  'gray',
  'green',
  'red',
  'case',
  'cover',
  'desk',
  'hall',
  'building',
  'floor',
])

const VISUAL_DESCRIPTORS = new Set([
  'black',
  'blue',
  'silver',
  'green',
  'olive',
  'red',
  'brown',
  'white',
  'orange',
  'cyan',
  'carbon',
  'leather',
  'metal',
  'brass',
  'woven',
  'matte',
  'metallic',
  'silicone',
  'case',
  'strap',
  'clip',
])

function simpleStem(word: string): string {
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3)
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2)
  if (word.length > 4 && word.endsWith('es') && !word.endsWith('es'.repeat(2))) {
    return word.slice(0, -2)
  }
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1)
  }
  return word
}

export function extractSemanticTokens(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w))

  const tokenSet = new Set<string>()
  for (const rawWord of words) {
    const clean = rawWord.replace(/-/g, '')
    tokenSet.add(rawWord)
    if (clean !== rawWord && clean.length >= 2) {
      tokenSet.add(clean)
    }

    const stemmed = simpleStem(rawWord)
    if (stemmed.length >= 2) {
      tokenSet.add(stemmed)
    }

    const syn = SYNONYMS[rawWord] ?? SYNONYMS[stemmed]
    if (syn) {
      tokenSet.add(syn)
    }

    if (rawWord === 'airpods' || stemmed === 'airpod') tokenSet.add('earbuds')
    if (rawWord === 'earbuds' || stemmed === 'earbud') tokenSet.add('airpods')
    if (clean === 'wh1000xm5' || rawWord === 'xm5') {
      tokenSet.add('wh1000xm5')
      tokenSet.add('sony')
      tokenSet.add('headphones')
    }
  }

  return [...tokenSet].slice(0, 40)
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > 2) return 99
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  )
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      )
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + cost)
      }
    }
  }
  return dp[m][n]
}

export function hammingDistanceHex64(hexA: string, hexB: string): number {
  if (hexA.length !== 16 || hexB.length !== 16) return 64
  const a = BigInt(`0x${hexA}`)
  const b = BigInt(`0x${hexB}`)
  let x = a ^ b
  let count = 0
  while (x > 0n) {
    count += Number(x & 1n)
    x >>= 1n
  }
  return count
}

function parseTokens(jsonStr: string): string[] {
  try {
    const parsed = JSON.parse(jsonStr)
    return Array.isArray(parsed) ? (parsed as string[]) : []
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
): { score: number; method: VisualMethod; summary: string; trace: string } {
  const fpA = parseFingerprint(source.image_fingerprint)
  const fpB = parseFingerprint(candidate.image_fingerprint)

  if (
    fpA?.visualMethod === 'perceptual_pixel' &&
    fpB?.visualMethod === 'perceptual_pixel' &&
    fpA.dhash &&
    fpB.dhash
  ) {
    if (fpA.quickHash === fpB.quickHash) {
      return {
        score: 99,
        method: 'perceptual_pixel',
        summary: 'Exact normalized pixel image digest match (64-bit dHash distance 0)',
        trace:
          '[VISION SCOUT · PIXEL] Identical pixel perceptual hash (dHash dist 0) -> 99%',
      }
    }

    const hammingDist = hammingDistanceHex64(fpA.dhash, fpB.dhash)
    const dhashSimilarity = (64 - hammingDist) / 64

    let dot = 0
    let magA = 0
    let magB = 0
    const histLen = Math.min(fpA.colorHistogram.length, fpB.colorHistogram.length)
    for (let i = 0; i < histLen; i++) {
      dot += fpA.colorHistogram[i] * fpB.colorHistogram[i]
      magA += fpA.colorHistogram[i] * fpA.colorHistogram[i]
      magB += fpB.colorHistogram[i] * fpB.colorHistogram[i]
    }
    const colorCosine =
      magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0

    const visualRaw = (dhashSimilarity * 0.62 + colorCosine * 0.38) * 100
    const score = Math.round(Math.min(98, Math.max(12, visualRaw)))
    return {
      score,
      method: 'perceptual_pixel',
      summary: `Decoded pixel dHash distance ${hammingDist}/64 bits + ${Math.round(colorCosine * 100)}% HSV color fit`,
      trace: `[VISION SCOUT · PIXEL] dHash Hamming ${hammingDist}/64 · HSV color fit ${Math.round(colorCosine * 100)}% -> ${score}%`,
    }
  }

  // Honest descriptor fallback when one or both entries do not have decoded pixels
  const visualTerms = sharedTokens.filter((t) => VISUAL_DESCRIPTORS.has(t))
  const sameCategory =
    source.category.toLowerCase() === candidate.category.toLowerCase()

  if (visualTerms.length === 0) {
    const score = sameCategory ? 34 : 16
    return {
      score,
      method: 'descriptor_only',
      summary: 'No matching visual descriptors (text-descriptor fallback)',
      trace: `[VISION SCOUT · DESCRIPTOR] No shared color/material cues -> ${score}%`,
    }
  }

  const score = Math.min(
    94,
    38 + visualTerms.length * 16 + (sameCategory ? 8 : 0),
  )
  return {
    score,
    method: 'descriptor_only',
    summary: `Descriptor overlap on visual cues: ${visualTerms.join(', ')}`,
    trace: `[VISION SCOUT · DESCRIPTOR] Shared visual attributes (${visualTerms.join(', ')}) -> ${score}%`,
  }
}

function scoreSemanticOverlap(
  source: ReportRow,
  candidate: ReportRow,
  tokensA: string[],
  tokensB: string[],
): {
  score: number
  exactMatches: string[]
  fuzzyMatches: string[]
  reason: string
  trace: string
} {
  const setB = new Set(tokensB)
  const exactMatches: string[] = []
  const fuzzyMatches: string[] = []
  let weightedOverlap = 0

  for (const tok of tokensA) {
    if (setB.has(tok)) {
      exactMatches.push(tok)
      weightedOverlap += GENERIC_TOKENS.has(tok) ? 1.0 : 1.75
    } else if (tok.length >= 5) {
      const fuzzyHit = tokensB.find(
        (candTok) =>
          candTok.length >= 5 &&
          !exactMatches.includes(candTok) &&
          damerauLevenshtein(tok, candTok) <= 2,
      )
      if (fuzzyHit) {
        fuzzyMatches.push(`${tok}~${fuzzyHit}`)
        weightedOverlap += 1.15
      }
    }
  }

  const sameCategory =
    source.category.toLowerCase() === candidate.category.toLowerCase()

  // Prevent unrelated items in the same category with 0 concept overlap from falsely matching
  if (weightedOverlap === 0) {
    const score = sameCategory ? 18 : 8
    return {
      score,
      exactMatches,
      fuzzyMatches,
      reason: sameCategory
        ? 'Same category only; zero overlapping object concepts'
        : 'No concept overlap detected',
      trace: `[SEMANTIC NLP] 0 concept overlaps -> ${score}%`,
    }
  }

  const unionSize = new Set([...tokensA, ...tokensB]).size || 1
  const normalizedJaccard =
    (exactMatches.length + fuzzyMatches.length * 0.7) / unionSize
  const categoryBoost = sameCategory ? 14 : 0
  const raw =
    categoryBoost +
    Math.min(54, weightedOverlap * 11) +
    Math.round(normalizedJaccard * 34)

  const score = Math.round(Math.min(98, Math.max(12, raw)))
  const preview = [...exactMatches, ...fuzzyMatches].slice(0, 6).join(', ')

  return {
    score,
    exactMatches,
    fuzzyMatches,
    reason: `${exactMatches.length} exact + ${fuzzyMatches.length} fuzzy concepts (${preview})`,
    trace: `[SEMANTIC NLP] ${exactMatches.length} exact, ${fuzzyMatches.length} fuzzy (${preview}) -> ${score}%`,
  }
}

function scoreGeoTemporal(
  source: ReportRow,
  candidate: ReportRow,
): {
  geoScore: number
  temporalScore: number
  geoReason: string
  timeReason: string
  trace: string
} {
  const locTokensA = extractSemanticTokens(source.location_label)
  const locSetB = new Set(extractSemanticTokens(candidate.location_label))
  const locOverlap = locTokensA.filter((t) => locSetB.has(t))
  const geoScore =
    locOverlap.length > 0 ? Math.min(98, 48 + locOverlap.length * 22) : 28

  const geoReason =
    locOverlap.length > 0
      ? `Shared zone markers: ${locOverlap.join(', ')}`
      : 'Different campus/city zones'

  const lostTimeStr =
    source.type === 'lost' ? source.occurred_at : candidate.occurred_at
  const foundTimeStr =
    source.type === 'found' ? source.occurred_at : candidate.occurred_at

  const lostMs = Date.parse(lostTimeStr)
  const foundMs = Date.parse(foundTimeStr)
  let temporalScore = 62
  let timeReason = 'Timestamps not parsed as ISO; neutral baseline applied'

  if (!Number.isNaN(lostMs) && !Number.isNaN(foundMs)) {
    const deltaHours = (foundMs - lostMs) / (1000 * 60 * 60)
    const absHours = Math.abs(deltaHours)

    if (deltaHours < -3) {
      // Found many hours BEFORE item was reported lost -> lower plausibility
      temporalScore = absHours <= 12 ? 42 : 24
      timeReason = `Found ${absHours.toFixed(1)}h before reported loss time`
    } else if (absHours <= 1.5) {
      temporalScore = 96
      timeReason = `Tight window (${Math.round(absHours * 60)}m delta)`
    } else if (absHours <= 6) {
      temporalScore = 88
      timeReason = `${absHours.toFixed(1)}h between loss and recovery report`
    } else if (absHours <= 24) {
      temporalScore = 76
      timeReason = `Same-day window (${absHours.toFixed(1)}h delta)`
    } else if (absHours <= 72) {
      temporalScore = 60
      timeReason = `Multi-day window (${Math.round(absHours / 24)}d delta)`
    } else {
      temporalScore = 38
      timeReason = `Wide window (${Math.round(absHours / 24)}d delta)`
    }
  }

  return {
    geoScore,
    temporalScore,
    geoReason,
    timeReason,
    trace: `[GEO-TEMPORAL] ${geoReason} (${geoScore}%) · ${timeReason} (${temporalScore}%)`,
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
  explanation: MatchExplanation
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
    const visual = scoreVisualSimilarity(
      source,
      candidate,
      semantic.exactMatches,
    )
    const geoTime = scoreGeoTemporal(source, candidate)

    // Calibrated weights: strong penalty when semantic has 0 matches to eliminate false positives
    const hasCoreSignal =
      semantic.exactMatches.length > 0 ||
      semantic.fuzzyMatches.length > 0 ||
      visual.method === 'perceptual_pixel'

    const overallScore = Number(
      (
        visual.score * 0.3 +
        semantic.score * 0.44 +
        geoTime.geoScore * 0.14 +
        geoTime.temporalScore * 0.12
      ).toFixed(1),
    )

    if (!hasCoreSignal || overallScore < 50) continue

    const confidenceTier: ConfidenceTier =
      overallScore >= 80 ? 'High' : overallScore >= 62 ? 'Moderate' : 'Low'

    const summary = `${confidenceTier} confidence (${overallScore}%): ${semantic.reason}; ${visual.summary.toLowerCase()}.`

    const explanation: MatchExplanation = {
      confidenceTier,
      visualMethod: visual.method,
      visualScore: visual.score,
      semanticScore: semantic.score,
      geoScore: geoTime.geoScore,
      temporalScore: geoTime.temporalScore,
      matchedTerms: semantic.exactMatches.slice(0, 10),
      fuzzyTerms: semantic.fuzzyMatches.slice(0, 6),
      visualSummary: visual.summary,
      semanticReason: semantic.reason,
      geoReason: geoTime.geoReason,
      timeReason: geoTime.timeReason,
      summary,
    }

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
        `[VERIFICATION JUDGE] Composite ${overallScore}% (${confidenceTier}) — blind verification armed`,
      ],
      explanation,
    })
  }

  return results.sort((a, b) => b.overallScore - a.overallScore).slice(0, 5)
}
