import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Router, type Request, type Response } from 'express'
import rateLimit from 'express-rate-limit'
import type { DatabaseContext } from './db.ts'
import { computeMatchesForReport, extractSemanticTokens } from './matching.ts'
import type {
  ImageFingerprint,
  MatchRow,
  NotificationRow,
  ReportRow,
  UploadRow,
  VerificationAttemptRow,
} from './types.ts'
import { saveValidatedImage, uploadMiddleware } from './upload.ts'
import {
  createReportSchema,
  reportsQuerySchema,
  safeParseExplanation,
  safeParseStringArray,
  toNotificationDto,
  toPublicReportDto,
  UPLOAD_URL_REGEX,
  verifyClaimSchema,
} from './validation.ts'

export interface RouterOptions {
  disableRateLimit?: boolean
}

function timingSafeHexEqual(hexA: string, hexB: string): boolean {
  if (!/^[a-f0-9]+$/i.test(hexA) || !/^[a-f0-9]+$/i.test(hexB)) {
    return false
  }
  const bufA = Buffer.from(hexA, 'hex')
  const bufB = Buffer.from(hexB, 'hex')
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)
}

function escapeSqlLike(term: string): string {
  return term.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

export function createApiRouter(
  ctx: DatabaseContext,
  options?: RouterOptions,
): Router {
  const { db, uploadsDir, hashAnswer, hashToken } = ctx
  const apiRouter = Router()

  const noopLimiter = (_req: Request, _res: Response, next: () => void) => next()

  const globalLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({
        windowMs: 60 * 1000,
        max: 120,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'API rate limit reached. Try again in a moment.' },
      })

  const uploadLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 25,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many image uploads. Try again shortly.' },
      })

  const submitLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 60,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests. Please slow down briefly.' },
      })

  const verifyLimiter = options?.disableRateLimit
    ? noopLimiter
    : rateLimit({
        windowMs: 10 * 60 * 1000,
        max: 25,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many verification attempts. Try again later.' },
      })

  apiRouter.use(globalLimiter)

  function formatMatchWithCounterpart(match: MatchRow, sourceReportId: string) {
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
      explanation: safeParseExplanation(match.explanation),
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
    const unreadNotificationsCount = (
      db
        .prepare('SELECT COUNT(*) as total FROM notifications WHERE is_read = 0')
        .get() as { total: number }
    ).total

    res.json({
      ok: true,
      database: 'sqlite',
      reportsCount,
      matchesCount,
      unreadNotificationsCount,
      timestamp: new Date().toISOString(),
    })
  })

  apiRouter.post(
    '/uploads/image',
    uploadLimiter,
    uploadMiddleware.single('image'),
    (req: Request, res: Response) => {
      if (!req.file || !req.file.buffer) {
        res.status(400).json({ error: 'No image file provided under field "image".' })
        return
      }

      try {
        const saved = saveValidatedImage(req.file.buffer, uploadsDir)
        const now = new Date().toISOString()

        db.prepare(`
          INSERT INTO uploads (
            filename, mime_type, byte_size, width, height,
            dhash, color_histogram, visual_method, quick_hash, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          saved.filename,
          saved.fingerprint.mimeType,
          saved.fingerprint.byteSize,
          saved.fingerprint.width,
          saved.fingerprint.height,
          saved.fingerprint.dhash,
          JSON.stringify(saved.fingerprint.colorHistogram),
          saved.fingerprint.visualMethod,
          saved.fingerprint.quickHash,
          now,
        )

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

    const baseDir = path.resolve(uploadsDir)
    const filePath = path.resolve(baseDir, rawName)
    if (
      !filePath.startsWith(`${baseDir}${path.sep}`) ||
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
    const parsedQuery = reportsQuerySchema.safeParse(req.query)
    if (!parsedQuery.success) {
      res.status(400).json({ error: 'Invalid query parameters.' })
      return
    }

    const { type, category, status, q, limit, offset } = parsedQuery.data
    const whereClauses: string[] = []
    const params: Array<string | number> = []

    if (type) {
      whereClauses.push('r.type = ?')
      params.push(type)
    }
    if (category && category !== 'all') {
      whereClauses.push('LOWER(r.category) = LOWER(?)')
      params.push(category)
    }
    if (status) {
      whereClauses.push('r.status = ?')
      params.push(status)
    }
    if (q) {
      const pattern = `%${escapeSqlLike(q.toLowerCase())}%`
      whereClauses.push(
        "(LOWER(r.title) LIKE ? ESCAPE '\\' OR LOWER(r.description) LIKE ? ESCAPE '\\' OR LOWER(r.location_label) LIKE ? ESCAPE '\\' OR LOWER(r.category) LIKE ? ESCAPE '\\' OR LOWER(r.extracted_tokens) LIKE ? ESCAPE '\\')",
      )
      params.push(pattern, pattern, pattern, pattern, pattern)
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''

    const totalRow = db
      .prepare(`SELECT COUNT(*) as total FROM reports r ${whereSql}`)
      .get(...params) as { total: number }

    const rows = db
      .prepare(`
        SELECT r.*,
          (
            SELECT COUNT(*) FROM matches m
            WHERE m.lost_report_id = r.id OR m.found_report_id = r.id
          ) as match_count
        FROM reports r
        ${whereSql}
        ORDER BY r.created_at DESC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limit, offset) as unknown as Array<
      ReportRow & { match_count: number }
    >

    res.json({
      reports: rows.map((row) => toPublicReportDto(row, row.match_count)),
      total: totalRow.total,
      limit,
      offset,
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

    // Resolve trusted server-computed image fingerprint strictly from DB uploads table
    let verifiedImageUrl: string | null = null
    let verifiedFingerprintJson: string | null = null

    if (data.imageUrl) {
      const match = UPLOAD_URL_REGEX.exec(data.imageUrl)
      const filename = match?.[1]
      if (!filename) {
        res.status(400).json({ error: 'Invalid uploaded image reference.' })
        return
      }

      const uploadRow = db
        .prepare('SELECT * FROM uploads WHERE filename = ?')
        .get(filename) as unknown as UploadRow | undefined

      if (!uploadRow) {
        res.status(400).json({
          error: 'Referenced image upload does not exist on server storage.',
        })
        return
      }

      const fp: ImageFingerprint = {
        mimeType: uploadRow.mime_type,
        byteSize: uploadRow.byte_size,
        width: uploadRow.width,
        height: uploadRow.height,
        dhash: uploadRow.dhash,
        colorHistogram: (() => {
          try {
            return JSON.parse(uploadRow.color_histogram) as number[]
          } catch {
            return []
          }
        })(),
        visualMethod: uploadRow.visual_method,
        quickHash: uploadRow.quick_hash,
      }

      verifiedImageUrl = `/api/uploads/${uploadRow.filename}`
      verifiedFingerprintJson = JSON.stringify(fp)
    }

    const combinedText = `${data.title} ${data.description}`
    const tokens = extractSemanticTokens(combinedText)

    const id = `rep-${crypto.randomUUID().slice(0, 10)}`
    const now = new Date().toISOString()
    const prompt =
      data.privateCluePrompt ||
      'Identify the hidden distinguishing mark or detail for this item:'
    const answerHash = hashAnswer(data.privateClueAnswer)
    const claimantToken = crypto.randomBytes(24).toString('hex')
    const claimantTokenHash = hashToken(claimantToken)

    // Never expose live user clues as multiple-choice options
    const privateOptionsJson = JSON.stringify([])

    db.prepare(`
      INSERT INTO reports (
        id, type, status, title, category, description, location_label, occurred_at,
        image_url, image_fingerprint, extracted_tokens, private_clue_prompt,
        private_clue_answer_hash, private_clue_options, reporter_alias,
        reporter_contact, claimant_token_hash, is_demo_seed, created_at
      ) VALUES (?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      id,
      data.type,
      data.title,
      data.category,
      data.description,
      data.locationLabel,
      data.occurredAt,
      verifiedImageUrl,
      verifiedFingerprintJson,
      JSON.stringify(tokens),
      prompt,
      answerHash,
      privateOptionsJson,
      data.reporterAlias || 'Anonymous User',
      data.reporterContact,
      claimantTokenHash,
      now,
    )

    const createdRow = db
      .prepare('SELECT * FROM reports WHERE id = ?')
      .get(id) as unknown as ReportRow

    const oppositeType = data.type === 'lost' ? 'found' : 'lost'
    const oppositeRows = db
      .prepare(
        "SELECT * FROM reports WHERE type = ? AND status != 'recovered' ORDER BY created_at DESC LIMIT 120",
      )
      .all(oppositeType) as unknown as ReportRow[]

    const computedMatches = computeMatchesForReport(createdRow, oppositeRows)

    const insertMatchStmt = db.prepare(`
      INSERT INTO matches (
        id, lost_report_id, found_report_id, overall_score,
        visual_score, semantic_score, geo_score, temporal_score,
        agent_traces, explanation, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification', ?)
      ON CONFLICT(lost_report_id, found_report_id) DO UPDATE SET
        overall_score = excluded.overall_score,
        visual_score = excluded.visual_score,
        semantic_score = excluded.semantic_score,
        geo_score = excluded.geo_score,
        temporal_score = excluded.temporal_score,
        agent_traces = excluded.agent_traces,
        explanation = excluded.explanation
    `)

    const insertNotificationStmt = db.prepare(`
      INSERT INTO notifications (
        id, report_id, match_id, kind, title, message, score, is_read, created_at
      ) VALUES (?, ?, ?, 'match_found', ?, ?, ?, 0, ?)
    `)

    const updateOpenToMatchedStmt = db.prepare(
      "UPDATE reports SET status = 'matched' WHERE id = ? AND status = 'open'",
    )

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
        JSON.stringify(m.explanation),
        now,
      )

      const counterpartId =
        m.lostReportId === id ? m.foundReportId : m.lostReportId
      updateOpenToMatchedStmt.run(counterpartId)

      if (m.overallScore >= 65) {
        const counterpart = oppositeRows.find((r) => r.id === counterpartId)
        insertNotificationStmt.run(
          `notif-${crypto.randomUUID().slice(0, 10)}`,
          id,
          m.id,
          `Potential ${oppositeType.toUpperCase()} match (${m.overallScore}%)`,
          `Matched "${data.title}" with "${counterpart?.title ?? 'counterpart record'}" near ${counterpart?.location_label ?? data.locationLabel}. Verification required before contact reveal.`,
          m.overallScore,
          now,
        )
      }
    }

    if (computedMatches.length > 0) {
      updateOpenToMatchedStmt.run(id)
    }

    const updatedRow = db
      .prepare('SELECT * FROM reports WHERE id = ?')
      .get(id) as unknown as ReportRow

    const savedMatches = db
      .prepare(
        'SELECT * FROM matches WHERE lost_report_id = ? OR found_report_id = ? ORDER BY overall_score DESC',
      )
      .all(id, id) as unknown as MatchRow[]

    res.status(201).json({
      report: toPublicReportDto(updatedRow, savedMatches.length),
      claimantToken,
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

    const lostReport = db
      .prepare('SELECT * FROM reports WHERE id = ?')
      .get(match.lost_report_id) as unknown as ReportRow | undefined

    const attempt = db
      .prepare('SELECT * FROM verification_attempts WHERE match_id = ?')
      .get(matchId) as unknown as VerificationAttemptRow | undefined

    const isSeedDemo = foundReport.is_demo_seed === 1
    const rawHeaderToken = req.header('x-claimant-token')?.trim()
    const headerTokenHash = rawHeaderToken ? hashToken(rawHeaderToken) : null

    const isAuthorizedClaimant =
      isSeedDemo ||
      (headerTokenHash !== null &&
        ((lostReport?.claimant_token_hash !== null &&
          lostReport?.claimant_token_hash !== undefined &&
          timingSafeHexEqual(headerTokenHash, lostReport.claimant_token_hash)) ||
          (foundReport.claimant_token_hash !== null &&
            timingSafeHexEqual(headerTokenHash, foundReport.claimant_token_hash))))

    const canRevealProtected = attempt?.passed === 1 && isAuthorizedClaimant
    const options = isSeedDemo
      ? safeParseStringArray(foundReport.private_clue_options)
      : []

    res.json({
      matchId: match.id,
      itemTitle: foundReport.title,
      locationLabel: foundReport.location_label,
      challengeMode: isSeedDemo ? 'demo_choices' : 'free_text',
      prompt: foundReport.private_clue_prompt,
      options,
      attemptsUsed: attempt?.attempts_used ?? 0,
      maxAttempts: 3,
      passed: attempt?.passed === 1,
      handoffCode: canRevealProtected ? attempt?.handoff_code ?? null : null,
      handoffDesk: canRevealProtected ? attempt?.handoff_desk ?? null : null,
      protectedContact: canRevealProtected ? foundReport.reporter_contact : null,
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

      const lostReport = db
        .prepare('SELECT * FROM reports WHERE id = ?')
        .get(match.lost_report_id) as unknown as ReportRow | undefined

      const existingAttempt = db
        .prepare('SELECT * FROM verification_attempts WHERE match_id = ?')
        .get(matchId) as unknown as VerificationAttemptRow | undefined

      const rawHeaderToken = req.header('x-claimant-token')?.trim()
      const headerTokenHash = rawHeaderToken ? hashToken(rawHeaderToken) : null
      const isSeedDemo = foundReport.is_demo_seed === 1

      if (existingAttempt?.passed === 1) {
        const canReissueContact =
          isSeedDemo ||
          (headerTokenHash !== null &&
            ((lostReport?.claimant_token_hash !== null &&
              lostReport?.claimant_token_hash !== undefined &&
              timingSafeHexEqual(headerTokenHash, lostReport.claimant_token_hash)) ||
              (foundReport.claimant_token_hash !== null &&
                timingSafeHexEqual(headerTokenHash, foundReport.claimant_token_hash))))

        if (!canReissueContact) {
          res.status(403).json({
            passed: false,
            message:
              'This match is already verified by its claimant. Provide the originating claimant token to view handoff details.',
          })
          return
        }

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
          message:
            'Verification locked after 3 failed attempts to protect item privacy.',
        })
        return
      }

      const candidateHash = hashAnswer(parsed.data.answer)
      const isMatch = timingSafeHexEqual(
        candidateHash,
        foundReport.private_clue_answer_hash,
      )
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

        db.prepare("UPDATE matches SET status = 'verified' WHERE id = ?").run(
          matchId,
        )
        db.prepare(
          "UPDATE reports SET status = 'verified' WHERE id IN (?, ?) AND status != 'recovered'",
        ).run(match.lost_report_id, match.found_report_id)

        db.prepare(`
          INSERT INTO notifications (
            id, report_id, match_id, kind, title, message, score, is_read, created_at
          ) VALUES (?, ?, ?, 'verification_passed', ?, ?, ?, 0, ?)
        `).run(
          `notif-${crypto.randomUUID().slice(0, 10)}`,
          match.lost_report_id,
          match.id,
          `Ownership Verified · Handoff Unlocked (${handoffCode})`,
          `Safe recovery confirmed for "${foundReport.title}" at ${handoffDesk}.`,
          match.overall_score,
          now,
        )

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
        message:
          'Submitted detail does not match the secured record. Finder privacy stays locked.',
      })
    },
  )

  apiRouter.get('/notifications', (req: Request, res: Response) => {
    const unreadOnly = req.query.unread === 'true'
    const sql = unreadOnly
      ? 'SELECT * FROM notifications WHERE is_read = 0 ORDER BY created_at DESC LIMIT 30'
      : 'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 30'

    const rows = db.prepare(sql).all() as unknown as NotificationRow[]
    const unreadCount = (
      db
        .prepare('SELECT COUNT(*) as total FROM notifications WHERE is_read = 0')
        .get() as { total: number }
    ).total

    res.json({
      notifications: rows.map(toNotificationDto),
      unreadCount,
    })
  })

  apiRouter.patch('/notifications/:id/read', (req: Request, res: Response) => {
    const id = String(req.params.id || '')
    const result = db
      .prepare('UPDATE notifications SET is_read = 1 WHERE id = ?')
      .run(id)

    if (result.changes === 0) {
      res.status(404).json({ error: 'Notification not found.' })
      return
    }

    const unreadCount = (
      db
        .prepare('SELECT COUNT(*) as total FROM notifications WHERE is_read = 0')
        .get() as { total: number }
    ).total

    res.json({ ok: true, unreadCount })
  })

  apiRouter.post('/notifications/read-all', (_req: Request, res: Response) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0').run()
    res.json({ ok: true, unreadCount: 0 })
  })

  return apiRouter
}
