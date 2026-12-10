import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { PNG } from 'pngjs'
import { createApp } from '../src/app.ts'
import { createDatabase, type DatabaseContext } from '../src/db.ts'

function createSamplePngBuffer(): Buffer {
  const png = new PNG({ width: 16, height: 16 })
  for (let i = 0; i < 16 * 16; i++) {
    png.data[i * 4] = 34
    png.data[i * 4 + 1] = 211
    png.data[i * 4 + 2] = 238
    png.data[i * 4 + 3] = 255
  }
  return PNG.sync.write(png)
}

describe('FindBack API Security, Registry, Verification & Notifications Integration', () => {
  const contexts: Array<{ ctx: DatabaseContext; dir: string }> = []

  function setupTestApp(seedDemo = true) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'findback-api-'))
    const ctx = createDatabase({
      dataDir: path.join(dir, 'data'),
      uploadsDir: path.join(dir, 'uploads'),
      secret: 'integration-test-secret-0123456789abcdef',
      seedDemo,
    })
    contexts.push({ ctx, dir })
    return createApp(ctx, { disableRateLimit: true })
  }

  afterEach(() => {
    for (const item of contexts) {
      item.ctx.close()
      fs.rmSync(item.dir, { recursive: true, force: true })
    }
    contexts.length = 0
  })

  it('serves Helmet CSP and health stats cleanly', async () => {
    const app = setupTestApp(true)
    const res = await request(app).get('/api/health').expect(200)

    expect(res.headers['content-security-policy']).toContain("script-src 'self'")
    expect(res.body.ok).toBe(true)
    expect(res.body.database).toBe('sqlite')
    expect(res.body.reportsCount).toBe(3)
  })

  it('rejects dangling upload URLs and enforces zero-leak privacy across endpoints', async () => {
    const app = setupTestApp(false)

    // Attempt referencing non-existent upload
    await request(app)
      .post('/api/reports')
      .send({
        type: 'found',
        title: 'Silver Keyring',
        category: 'Personal Essentials',
        description: 'Found silver car key fob near Library.',
        locationLabel: 'Library Steps',
        occurredAt: new Date().toISOString(),
        imageUrl: '/api/uploads/00000000-0000-0000-0000-000000000000.png',
        privateCluePrompt: 'What charm is attached?',
        privateClueAnswer: 'Tiny brass compass',
        reporterAlias: 'Finder One',
        reporterContact: 'secret-finder@private.example',
      })
      .expect(400)

    // Upload valid PNG cleanly first
    const upRes = await request(app)
      .post('/api/uploads/image')
      .attach('image', createSamplePngBuffer(), 'item.png')
      .expect(201)

    const foundRes = await request(app)
      .post('/api/reports')
      .send({
        type: 'found',
        title: 'Matte Silver Sony Earbuds Case',
        category: 'Audio / Tech',
        description: 'Found Sony wireless earbuds shell at Science Hall Desk.',
        locationLabel: 'Science Hall Desk',
        occurredAt: new Date().toISOString(),
        imageUrl: upRes.body.imageUrl,
        privateCluePrompt: 'What sticker is inside the lid?',
        privateClueAnswer: 'Blue crescent moon sticker',
        reporterAlias: 'Library Volunteer',
        reporterContact: 'private-volunteer@example.org',
      })
      .expect(201)

    expect(typeof foundRes.body.claimantToken).toBe('string')

    // Submit matching Lost item
    const lostRes = await request(app)
      .post('/api/reports')
      .send({
        type: 'lost',
        title: 'Lost Silver Sony Earbuds',
        category: 'Audio / Tech',
        description: 'Lost silver Sony earbuds case near Science Hall.',
        locationLabel: 'Science Hall Hallway',
        occurredAt: new Date().toISOString(),
        imageUrl: upRes.body.imageUrl,
        privateCluePrompt: 'Identify secret mark:',
        privateClueAnswer: 'Blue crescent moon sticker',
        reporterAlias: 'Casey L.',
        reporterContact: 'casey-private@example.org',
      })
      .expect(201)

    expect(lostRes.body.matches.length).toBeGreaterThanOrEqual(1)
    const match = lostRes.body.matches[0]
    expect(match.explanation).toBeTruthy()
    expect(match.explanation.visualMethod).toBe('perceptual_pixel')

    // Public listing NEVER leaks reporterContact or private clues
    const listRes = await request(app)
      .get('/api/reports?q=Earbuds&status=matched')
      .expect(200)
    expect(listRes.body.total).toBe(2)
    expect(JSON.stringify(listRes.body)).not.toContain('private-volunteer@example.org')
    expect(JSON.stringify(listRes.body)).not.toContain('casey-private@example.org')
    expect(JSON.stringify(listRes.body)).not.toContain('Blue crescent moon sticker')

    // Live user challenge MUST expose free_text mode with ZERO leaked options
    const chRes = await request(app)
      .get(`/api/verification/${match.id}/challenge`)
      .expect(200)
    expect(chRes.body.challengeMode).toBe('free_text')
    expect(chRes.body.options).toEqual([])
    expect(chRes.body.protectedContact).toBeNull()

    // Wrong guess -> 403
    const failRes = await request(app)
      .post(`/api/verification/${match.id}/verify`)
      .send({ answer: 'Red star sticker' })
      .expect(403)
    expect(failRes.body.attemptsRemaining).toBe(2)

    // Correct clue -> 200 unlocks contact & creates verification notification
    const passRes = await request(app)
      .post(`/api/verification/${match.id}/verify`)
      .set('x-claimant-token', lostRes.body.claimantToken)
      .send({ answer: 'blue crescent moon sticker' })
      .expect(200)
    expect(passRes.body.passed).toBe(true)
    expect(passRes.body.protectedContact).toBe('private-volunteer@example.org')
    expect(passRes.body.handoffCode).toMatch(/^FB-[A-F0-9]{6}$/)

    // Anonymous stranger calling /challenge after pass still CANNOT scrape protectedContact
    const strangerCh = await request(app)
      .get(`/api/verification/${match.id}/challenge`)
      .expect(200)
    expect(strangerCh.body.protectedContact).toBeNull()

    // Authorized claimant WITH token DOES see protectedContact
    const ownerCh = await request(app)
      .get(`/api/verification/${match.id}/challenge`)
      .set('x-claimant-token', lostRes.body.claimantToken)
      .expect(200)
    expect(ownerCh.body.protectedContact).toBe('private-volunteer@example.org')

    // Verify in-app notifications exist & mark-as-read works
    const notifRes = await request(app).get('/api/notifications').expect(200)
    expect(notifRes.body.unreadCount).toBeGreaterThanOrEqual(2)
    await request(app)
      .patch(`/api/notifications/${notifRes.body.notifications[0].id}/read`)
      .expect(200)
    await request(app).post('/api/notifications/read-all').expect(200)
    const afterClear = await request(app).get('/api/notifications').expect(200)
    expect(afterClear.body.unreadCount).toBe(0)
  })

  it('locks ownership verification after 3 failed attempts to stop brute-force guessing', async () => {
    const app = setupTestApp(false)

    await request(app)
      .post('/api/reports')
      .send({
        type: 'found',
        title: 'Titanium Watch',
        category: 'Personal Essentials',
        description: 'Found wristwatch near East Plaza Bench.',
        locationLabel: 'East Plaza Bench',
        occurredAt: new Date().toISOString(),
        privateCluePrompt: 'What date is engraved on back?',
        privateClueAnswer: '2021-09-14',
        reporterContact: 'east-plaza@example.org',
      })
      .expect(201)

    const lost = await request(app)
      .post('/api/reports')
      .send({
        type: 'lost',
        title: 'Lost Titanium Watch',
        category: 'Personal Essentials',
        description: 'Lost wristwatch around East Plaza.',
        locationLabel: 'East Plaza',
        occurredAt: new Date().toISOString(),
        privateClueAnswer: '2021-09-14',
        reporterContact: 'owner@example.org',
      })
      .expect(201)

    const matchId = lost.body.matches[0].id
    await request(app)
      .post(`/api/verification/${matchId}/verify`)
      .send({ answer: 'wrong1' })
      .expect(403)
    await request(app)
      .post(`/api/verification/${matchId}/verify`)
      .send({ answer: 'wrong2' })
      .expect(403)
    await request(app)
      .post(`/api/verification/${matchId}/verify`)
      .send({ answer: 'wrong3' })
      .expect(403)

    // 4th attempt returns 429 locked even with right answer
    await request(app)
      .post(`/api/verification/${matchId}/verify`)
      .send({ answer: '2021-09-14' })
      .expect(429)
  })
})
