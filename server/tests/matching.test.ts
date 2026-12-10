import { describe, expect, it } from 'vitest'
import { PNG } from 'pngjs'
import type { ReportRow } from '../src/types.ts'
import { computeMatchesForReport, extractSemanticTokens } from '../src/matching.ts'
import { computeImageFingerprint } from '../src/upload.ts'

function buildReportRow(overrides: Partial<ReportRow> & { id: string; type: 'lost' | 'found'; title: string; description: string; category: string; location_label: string }): ReportRow {
  const combined = `${overrides.title} ${overrides.description}`
  return {
    status: 'open',
    occurred_at: new Date().toISOString(),
    image_url: null,
    image_fingerprint: null,
    extracted_tokens: JSON.stringify(extractSemanticTokens(combined)),
    private_clue_prompt: 'Identify clue:',
    private_clue_answer_hash: '00',
    private_clue_options: '[]',
    reporter_alias: 'Test User',
    reporter_contact: 'hidden@test.local',
    claimant_token_hash: null,
    is_demo_seed: 0,
    created_at: new Date().toISOString(),
    ...overrides,
  }
}

function makePatternPng(width: number, height: number, brightLeft: boolean): Buffer {
  const png = new PNG({ width, height })
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isLeft = x < width / 2
      const val = brightLeft ? (isLeft ? 235 : 25) : isLeft ? 25 : 235
      const idx = (y * width + x) * 4
      png.data[idx] = val
      png.data[idx + 1] = isLeft ? 180 : 30
      png.data[idx + 2] = 60
      png.data[idx + 3] = 255
    }
  }
  return PNG.sync.write(png)
}

describe('Intelligent Matching & Explainability', () => {
  it('eliminates false positives between unrelated items in the exact same category', () => {
    const lostKeys = buildReportRow({
      id: 'lost-keys',
      type: 'lost',
      category: 'Personal Essentials',
      title: 'Red Subaru Car Keys with Tile Tracker',
      description: 'Dropped silver key fob with plastic Tile square at North Gym.',
      location_label: 'North Gym Locker',
    })

    const foundWallet = buildReportRow({
      id: 'found-wallet',
      type: 'found',
      category: 'Personal Essentials',
      title: 'Brown Leather Bifold Passport Sleeve',
      description: 'Hand-stitched tan leather document holder near cafeteria exit.',
      location_label: 'South Cafeteria Counter',
    })

    const matches = computeMatchesForReport(lostKeys, [foundWallet])
    expect(matches).toHaveLength(0)

    const blackKeys = buildReportRow({
      id: 'lost-black-keys',
      type: 'lost',
      category: 'Personal Essentials',
      title: 'Black Car Keys',
      description: 'Dropped metal house keys near gym.',
      location_label: 'North Gym',
    })
    const blackWallet = buildReportRow({
      id: 'found-black-wallet',
      type: 'found',
      category: 'Personal Essentials',
      title: 'Black Wallet',
      description: 'Leather cardholder found by south gate.',
      location_label: 'South Gate',
    })
    expect(computeMatchesForReport(blackKeys, [blackWallet])).toHaveLength(0)
  })

  it('matches stemmed synonyms and fuzzy typos with structured explainability', () => {
    const lost = buildReportRow({
      id: 'lost-cam',
      type: 'lost',
      category: 'Photography',
      title: 'Fujiflim X100V Silver Rangefinder',
      description: 'Lost dark olive green woven neck straps around Botanical Courtyard Fountain.',
      location_label: 'Botanical Courtyard',
    })

    const found = buildReportRow({
      id: 'found-cam',
      type: 'found',
      category: 'Photography',
      title: 'Silver Fujifilm Camera Body',
      description: 'Found mirrorless body with olive woven strap by Botanical Bench.',
      location_label: 'Botanical Courtyard West Bench',
    })

    const matches = computeMatchesForReport(lost, [found])
    expect(matches.length).toBe(1)
    expect(matches[0].overallScore).toBeGreaterThanOrEqual(65)
    expect(matches[0].explanation.fuzzyTerms.some((f) => f.includes('fujiflim~fujifilm'))).toBe(true)
    expect(matches[0].explanation.matchedTerms).toContain('silver')
    expect(matches[0].explanation.geoReason).toContain('botanical')
  })

  it('scores visually similar uploaded PNGs significantly higher than opposite patterns via dHash', () => {
    const imgA = makePatternPng(32, 32, true)
    const imgAScaled = makePatternPng(48, 48, true)
    const imgDifferent = makePatternPng(48, 48, false)

    const fpA = JSON.stringify(computeImageFingerprint(imgA, 'image/png'))
    const fpAScaled = JSON.stringify(computeImageFingerprint(imgAScaled, 'image/png'))
    const fpDiff = JSON.stringify(computeImageFingerprint(imgDifferent, 'image/png'))

    const lost = buildReportRow({
      id: 'lost-bag',
      type: 'lost',
      category: 'Bags & Luggage',
      title: 'Cyan Striped Tech Backpack',
      description: 'Canvas commuter backpack near Library.',
      location_label: 'Main Library',
      image_fingerprint: fpA,
    })

    const samePatternFound = buildReportRow({
      id: 'found-bag-same',
      type: 'found',
      category: 'Bags & Luggage',
      title: 'Canvas Commuter Backpack',
      description: 'Found tech bag outside Main Library.',
      location_label: 'Main Library Atrium',
      image_fingerprint: fpAScaled,
    })

    const diffPatternFound = buildReportRow({
      id: 'found-bag-diff',
      type: 'found',
      category: 'Bags & Luggage',
      title: 'Canvas Commuter Backpack',
      description: 'Found tech bag outside Main Library.',
      location_label: 'Main Library Atrium',
      image_fingerprint: fpDiff,
    })

    const matches = computeMatchesForReport(lost, [diffPatternFound, samePatternFound])
    expect(matches).toHaveLength(2)
    expect(matches[0].foundReportId).toBe('found-bag-same')
    expect(matches[0].explanation.visualMethod).toBe('perceptual_pixel')
    expect(matches[0].visualScore).toBeGreaterThan(matches[1].visualScore)
  })

  it('penalizes implausible reports found long before reported loss time', () => {
    const baseTime = Date.now()
    const lost = buildReportRow({
      id: 'lost-phone',
      type: 'lost',
      category: 'Electronics',
      title: 'Matte Black Apple iPad Mini',
      description: 'Lost tablet near Science Hall.',
      location_label: 'Science Hall',
      occurred_at: new Date(baseTime).toISOString(),
    })

    const foundLater = buildReportRow({
      id: 'found-later',
      type: 'found',
      category: 'Electronics',
      title: 'Black iPad Mini Tablet',
      description: 'Found in Science Hall lobby.',
      location_label: 'Science Hall',
      occurred_at: new Date(baseTime + 30 * 60 * 1000).toISOString(),
    })

    const foundTwoDaysBefore = buildReportRow({
      id: 'found-before',
      type: 'found',
      category: 'Electronics',
      title: 'Black iPad Mini Tablet',
      description: 'Found in Science Hall lobby.',
      location_label: 'Science Hall',
      occurred_at: new Date(baseTime - 48 * 60 * 60 * 1000).toISOString(),
    })

    const [matchLater] = computeMatchesForReport(lost, [foundLater])
    const [matchBefore] = computeMatchesForReport(lost, [foundTwoDaysBefore])
    expect(matchLater.temporalScore).toBeGreaterThan(matchBefore.temporalScore)
  })
})
