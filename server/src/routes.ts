import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Router, type Request, type Response } from 'express'
import rateLimit from 'express-rate-limit'
import { db, hashAnswer, UPLOADS_DIR } from './db.ts'
import { computeMatchesForReport, extractSemanticTokens } from './matching.ts'
import { saveValidatedImage, uploadMiddleware } from './upload.ts'
import {
  buildShuffledOptions,
  createReportSchema,
  safeParseStringArray,
  toPublicReportDto,
  verifyClaimSchema,
  type ReportRow,
} from './validation.ts'

export const apiRouter = Router()

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down briefly.' },
})

const verifyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many verification attempts. Try again later.' },
})

interface MatchRow {
  id: string
  lost_report_id: string
  found_report_id: string
  overall_score: number
  visual_score: number
  semantic_score: number
  geo_score: number
  temporal_score: number
  agent_traces: string
  status: string
  created_at: string
}

interface VerificationAttemptRow {
  id: string
  match_id: string
  attempts_used: number
  passed: number
  handoff_code: string | null
  handoff_desk: string | null
  updated_at: string
}

function formatMatchWithCounterpart(
  match: MatchRow,
  sourceReportId: string,
) {
  const counterpartId =
    match.lost_report_id === sourceReportId
      ? match.found_report_id
      : match.lost_report_id

  const counterpart = db
    .prepare('SELECT * FROM reports WHERE id = ?')
    .get(counterpartId) as ReportRow | undefined

  return {
    id: match.id,
    lostReportId: match.lost_report_id,
    foundReportId: match.found_report_id,
    overallScore: match.overall_score,
    visualScore: match.visual_score,
    semanticScore: match.semantic_score,
    geoScore: match.geo_score,
    temporalScore: match.temporal_score,
    agentTraces: safeParseStringArray(match.agent_traces),
    status: match.status,
    createdAt: match.created_at,
    counterpart: counterpart ? toPublicReportDto(counterpart) : null,
  }
}

apiRouter.get('/health', (_req: Request, res: Response) => {
  const reportsCount = (
    db.prepare('SELECT COUNT(*) as total FROM reports').get() as {
      total: number
    }
  ).total
  const matchesCount = (
    db.prepare('SELECT COUNT(*) as total FROM matches').get() as {
      total: number
    }
  ).total

  res.json({
    ok: true,
    database: 'sqlite',
    reportsCount,
    matchesCount,
    timestamp: new Date().toISOString(),
  })
})

apiRouter.post(
  '/uploads/image',
  submitLimiter,
  uploadMiddleware.single('image'),
  (req: Request, res: Response) => {
    if (!req.file || !req.file.buffer) {
      res.status(400).json({ error: 'No image file provided under field "image".' })
      return
    }

    try {
      const saved = saveValidatedImage(req.file.buffer)
      res.status(201).json(saved)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Invalid image upload.'
      res.status(400).json({ error: message })
    }
  },
)

apiRouter.get('/uploads/:filename', (req: Request, res: Response) => {
  const rawName = String(req.params.filename || '')
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid filename.' })
    return
  }

  const filePath = path.resolve(UPLOADS_DIR, rawName)
  if (
    !filePath.startsWith(`${path.resolve(UPLOADS_DIR)}${path.sep}`) ||
    !fs.existsSync(filePath)
  ) {
    res.status(404).json({ error: 'Image not found.' })
    return
  }

  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'public, max-age=86400')
  res.sendFile(filePath)
})

apiRouter.get('/reports', (req: Request, res: Response) => {
  const typeParam =
    req.query.type === 'lost' || req.query.type === 'found'
      ? req.query.type
      : null
  const queryParam =
    typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : ''

  let rows: ReportRow[]
  if (typeParam) {
    rows = db
      .prepare(
        'SELECT * FROM reports WHERE type = ? ORDER BY created_at DESC LIMIT 50',
      )
      .all(typeParam) as unknown as ReportRow[]
  } else {
    rows = db
      .prepare('SELECT * FROM reports ORDER BY created_at DESC LIMIT 50')
      .all() as unknown as ReportRow[]
  }

  if (queryParam) {
    rows = rows.filter(
      (r) =>
        r.title.toLowerCase().includes(queryParam) ||
        r.description.toLowerCase().includes(queryParam) ||
        r.location_label.toLowerCase().includes(queryParam) ||
        r.category.toLowerCase().includes(queryParam),
    )
  }

  res.json({
    reports: rows.map(toPublicReportDto),
  })
})

apiRouter.post('/reports', submitLimiter, (req: Request, res: Response) => {
  const parsed = createReportSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    })
    return
  }

  const data = parsed.data
  const combinedText = `${data.title} ${data.category} ${data.description} ${data.locationLabel}`
  const tokens = extractSemanticTokens(combinedText)

  const id = `rep-${crypto.randomUUID().slice(0, 10)}`
  const now = new Date().toISOString()
  const prompt =
    data.privateCluePrompt ||
    'Identify the hidden distinguishing mark or detail for this item:'
  const options = buildShuffledOptions(data.category, data.privateClueAnswer)
  const answerHash = hashAnswer(data.privateClueAnswer)

  db.prepare(`
    INSERT INTO reports (
      id, type, status, title, category, description, location_label, occurred_at,
      image_url, image_fingerprint, extracted_tokens, private_clue_prompt,
      private_clue_answer_hash, private_clue_options, reporter_alias,
      reporter_contact, is_demo_seed, created_at
    ) VALUES (?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    id,
    data.type,
    data.title,
    data.category,
    data.description,
    data.locationLabel,
    data.occurredAt,
    data.imageUrl ?? null,
    data.imageFingerprint ? JSON.stringify(data.imageFingerprint) : null,
    JSON.stringify(tokens),
    prompt,
    answerHash,
    JSON.stringify(options),
    data.reporterAlias || 'Anonymous User',
    data.reporterContact,
    now,
  )

  const createdRow = db
    .prepare('SELECT * FROM reports WHERE id = ?')
    .get(id) as unknown as ReportRow

  const oppositeType = data.type === 'lost' ? 'found' : 'lost'
  const oppositeRows = db
    .prepare(
      "SELECT * FROM reports WHERE type = ? AND status != 'recovered' ORDER BY created_at DESC LIMIT 100",
    )
    .all(oppositeType) as unknown as ReportRow[]

  const computedMatches = computeMatchesForReport(createdRow, oppositeRows)

  const insertMatchStmt = db.prepare(`
    INSERT INTO matches (
      id, lost_report_id, found_report_id, overall_score,
      visual_score, semantic_score, geo_score, temporal_score,
      agent_traces, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification', ?)
    ON CONFLICT(lost_report_id, found_report_id) DO UPDATE SET
      overall_score = excluded.overall_score,
      visual_score = excluded.visual_score,
      semantic_score = excluded.semantic_score,
      geo_score = excluded.geo_score,
      temporal_score = excluded.temporal_score,
      agent_traces = excluded.agent_traces
  `)

  for (const m of computedMatches) {
    insertMatchStmt.run(
      m.id,
      m.lostReportId,
      m.foundReportId,
      m.overallScore,
      m.visualScore,
      m.semanticScore,
      m.geoScore,
      m.temporalScore,
      JSON.stringify(m.agentTraces),
      now,
    )
  }

  if (computedMatches.length > 0) {
    db.prepare("UPDATE reports SET status = 'matched' WHERE id = ?").run(id)
  }

  const savedMatches = db
    .prepare(
      'SELECT * FROM matches WHERE lost_report_id = ? OR found_report_id = ? ORDER BY overall_score DESC',
    )
    .all(id, id) as unknown as MatchRow[]

  res.status(201).json({
    report: toPublicReportDto(createdRow),
    matches: savedMatches.map((m) => formatMatchWithCounterpart(m, id)),
  })
})

apiRouter.get('/matches/:reportId', (req: Request, res: Response) => {
  const reportId = String(req.params.reportId || '')
  const rows = db
    .prepare(
      'SELECT * FROM matches WHERE lost_report_id = ? OR found_report_id = ? ORDER BY overall_score DESC',
    )
    .all(reportId, reportId) as unknown as MatchRow[]

  res.json({
    matches: rows.map((m) => formatMatchWithCounterpart(m, reportId)),
  })
})

apiRouter.get('/verification/:matchId/challenge', (req: Request, res: Response) => {
  const matchId = String(req.params.matchId || '')
  const match = db
    .prepare('SELECT * FROM matches WHERE id = ?')
    .get(matchId) as unknown as MatchRow | undefined

  if (!match) {
    res.status(404).json({ error: 'Match not found.' })
    return
  }

  const foundReport = db
    .prepare('SELECT * FROM reports WHERE id = ?')
    .get(match.found_report_id) as unknown as ReportRow | undefined

  if (!foundReport) {
    res.status(404).json({ error: 'Counterpart item not found.' })
    return
  }

  const attempt = db
    .prepare('SELECT * FROM verification_attempts WHERE match_id = ?')
    .get(matchId) as unknown as VerificationAttemptRow | undefined

  const options = safeParseStringArray(foundReport.private_clue_options)

  res.json({
    matchId: match.id,
    itemTitle: foundReport.title,
    locationLabel: foundReport.location_label,
    prompt: foundReport.private_clue_prompt,
    options,
    attemptsUsed: attempt?.attempts_used ?? 0,
    maxAttempts: 3,
    passed: attempt?.passed === 1,
    handoffCode: attempt?.passed === 1 ? attempt.handoff_code : null,
    handoffDesk: attempt?.passed === 1 ? attempt.handoff_desk : null,
    protectedContact:
      attempt?.passed === 1 ? foundReport.reporter_contact : null,
  })
})

apiRouter.post(
  '/verification/:matchId/verify',
  verifyLimiter,
  (req: Request, res: Response) => {
    const matchId = String(req.params.matchId || '')
    const parsed = verifyClaimSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Verification answer is required.' })
      return
    }

    const match = db
      .prepare('SELECT * FROM matches WHERE id = ?')
      .get(matchId) as unknown as MatchRow | undefined

    if (!match) {
      res.status(404).json({ error: 'Match not found.' })
      return
    }

    const foundReport = db
      .prepare('SELECT * FROM reports WHERE id = ?')
      .get(match.found_report_id) as unknown as ReportRow | undefined

    if (!foundReport) {
      res.status(404).json({ error: 'Found report record not found.' })
      return
    }

    const existingAttempt = db
      .prepare('SELECT * FROM verification_attempts WHERE match_id = ?')
      .get(matchId) as unknown as VerificationAttemptRow | undefined

    if (existingAttempt?.passed === 1) {
      res.json({
        passed: true,
        handoffCode: existingAttempt.handoff_code,
        handoffDesk: existingAttempt.handoff_desk,
        protectedContact: foundReport.reporter_contact,
        reporterAlias: foundReport.reporter_alias,
        message: 'Ownership already verified. Handoff pass active.',
      })
      return
    }

    const attemptsUsed = existingAttempt?.attempts_used ?? 0
    if (attemptsUsed >= 3) {
      res.status(429).json({
        passed: false,
        attemptsRemaining: 0,
        message: 'Verification locked after 3 failed attempts to protect item privacy.',
      })
      return
    }

    const candidateHash = hashAnswer(parsed.data.answer)
    const candidateBuf = Buffer.from(candidateHash, 'hex')
    const storedBuf = Buffer.from(foundReport.private_clue_answer_hash, 'hex')
    const isMatch =
      candidateBuf.length === storedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, storedBuf)
    const now = new Date().toISOString()

    if (isMatch) {
      const handoffCode = `FB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
      const handoffDesk = `${foundReport.location_label} · Verified Desk`

      if (existingAttempt) {
        db.prepare(
          'UPDATE verification_attempts SET attempts_used = ?, passed = 1, handoff_code = ?, handoff_desk = ?, updated_at = ? WHERE match_id = ?',
        ).run(attemptsUsed + 1, handoffCode, handoffDesk, now, matchId)
      } else {
        db.prepare(
          'INSERT INTO verification_attempts (id, match_id, attempts_used, passed, handoff_code, handoff_desk, updated_at) VALUES (?, ?, 1, 1, ?, ?, ?)',
        ).run(crypto.randomUUID(), matchId, handoffCode, handoffDesk, now)
      }

      db.prepare("UPDATE matches SET status = 'verified' WHERE id = ?").run(matchId)

      res.json({
        passed: true,
        handoffCode,
        handoffDesk,
        protectedContact: foundReport.reporter_contact,
        reporterAlias: foundReport.reporter_alias,
        message: 'Ownership verified! Safe handoff unlocked.',
      })
      return
    }

    const nextAttempts = attemptsUsed + 1
    if (existingAttempt) {
      db.prepare(
        'UPDATE verification_attempts SET attempts_used = ?, updated_at = ? WHERE match_id = ?',
      ).run(nextAttempts, now, matchId)
    } else {
      db.prepare(
        'INSERT INTO verification_attempts (id, match_id, attempts_used, passed, handoff_code, handoff_desk, updated_at) VALUES (?, ?, 1, 0, NULL, NULL, ?)',
      ).run(crypto.randomUUID(), matchId, now)
    }

    res.status(403).json({
      passed: false,
      attemptsRemaining: Math.max(0, 3 - nextAttempts),
      message: 'Submitted detail does not match the secured record. Finder privacy stays locked.',
    })
  },
)
