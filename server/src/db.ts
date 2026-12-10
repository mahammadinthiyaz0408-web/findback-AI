import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const SERVER_ROOT = path.resolve(__dirname, '..')

export interface DatabaseOptions {
  dataDir?: string
  uploadsDir?: string
  secret?: string
  dbPath?: string
  seedDemo?: boolean
}

export interface DatabaseContext {
  db: DatabaseSync
  dataDir: string
  uploadsDir: string
  serverSecret: string
  hashAnswer: (answer: string) => string
  hashToken: (token: string) => string
  close: () => void
}

function resolveDirectories(options?: DatabaseOptions) {
  const customDataDir =
    options?.dataDir?.trim() || process.env.FINDBACK_DATA_DIR?.trim()
  const dataDir = customDataDir
    ? path.resolve(customDataDir)
    : path.join(SERVER_ROOT, 'data')
  const uploadsDir =
    options?.uploadsDir?.trim() ||
    (customDataDir ? path.join(dataDir, 'uploads') : path.join(SERVER_ROOT, 'uploads'))

  fs.mkdirSync(dataDir, { recursive: true })
  fs.mkdirSync(uploadsDir, { recursive: true })

  return { dataDir, uploadsDir }
}

function resolveSecret(dataDir: string, explicitSecret?: string): string {
  const envSecret = explicitSecret?.trim() || process.env.FINDBACK_SECRET?.trim()
  if (envSecret) {
    return envSecret
  }

  const secretFile = path.join(dataDir, '.local-secret')
  if (fs.existsSync(secretFile)) {
    return fs.readFileSync(secretFile, 'utf8').trim()
  }

  const generated = crypto.randomBytes(32).toString('hex')
  fs.writeFileSync(secretFile, generated, { encoding: 'utf8', mode: 0o600 })
  return generated
}

function ensureColumn(
  db: DatabaseSync,
  tableName: string,
  columnName: string,
  columnSql: string,
) {
  const columns = db
    .prepare(`PRAGMA table_info(${tableName})`)
    .all() as Array<{ name: string }>
  const exists = columns.some((c) => c.name === columnName)
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnSql}`)
  }
}

function seedInitialRecordsIfEmpty(
  db: DatabaseSync,
  hashAnswer: (answer: string) => string,
) {
  const countRow = db
    .prepare('SELECT COUNT(*) as total FROM reports')
    .get() as { total: number }

  if (countRow.total > 0) return

  const now = new Date().toISOString()
  const insertStmt = db.prepare(`
    INSERT INTO reports (
      id, type, status, title, category, description, location_label, occurred_at,
      image_url, image_fingerprint, extracted_tokens, private_clue_prompt,
      private_clue_answer_hash, private_clue_options, reporter_alias,
      reporter_contact, claimant_token_hash, is_demo_seed, created_at
    ) VALUES (?, ?, 'open', ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, NULL, 1, ?)
  `)

  const seeds = [
    {
      id: 'seed-found-airpods',
      type: 'found',
      title: 'Black Carbon Earbuds Case with Brass Clip',
      category: 'Audio / Tech',
      description:
        'Found dark carbon-fiber protective earbuds shell with small brass carabiner near Science Hall Info Desk.',
      locationLabel: 'Science Hall Info Desk',
      occurredAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      tokens: JSON.stringify([
        'airpods',
        'earbuds',
        'carbon',
        'black',
        'case',
        'brass',
        'carabiner',
        'clip',
        'science',
        'hall',
      ]),
      prompt: 'Identify the hidden sticker or mark placed near the charging port:',
      answer: 'Tiny neon green vinyl dot stuck near the USB-C port',
      options: JSON.stringify([
        'Tiny neon green vinyl dot stuck near the USB-C port',
        'Silver monogrammed initials on the hinge',
        'Red reflective tape strip on the lid top',
      ]),
      alias: 'Science Hall Front Desk',
      contact: 'desk-b@campus-lostfound.demo',
    },
    {
      id: 'seed-lost-camera',
      type: 'lost',
      title: 'Silver & Black Fujifilm Compact Rangefinder Camera',
      category: 'Photography',
      description:
        'Lost Fujifilm X100V silver/black camera with woven dark olive neck strap and metal lens cap by Botanical Courtyard Fountain.',
      locationLabel: 'Botanical Courtyard Fountain',
      occurredAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
      tokens: JSON.stringify([
        'fujifilm',
        'x100v',
        'camera',
        'silver',
        'black',
        'olive',
        'green',
        'woven',
        'strap',
        'botanical',
        'courtyard',
      ]),
      prompt: 'Identify the custom accessory or serial suffix on this camera:',
      answer: 'Custom red shutter soft-release button + serial ending 792',
      options: JSON.stringify([
        'Custom red shutter soft-release button + serial ending 792',
        'Blue leather half-case + serial ending 114',
        'Matte black thumb grip + yellow wrist strap',
      ]),
      alias: 'Maya K.',
      contact: 'maya.demo@findback.local',
    },
    {
      id: 'seed-found-headphones',
      type: 'found',
      title: 'Sony WH-1000XM5 Midnight Blue Headphones',
      category: 'Audio / Tech',
      description:
        'Dark navy over-ear noise cancelling Sony headphones inside fabric zip case with braided USB-C cable.',
      locationLabel: 'Student Union Security Desk',
      occurredAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      tokens: JSON.stringify([
        'sony',
        'wh1000xm5',
        'xm5',
        'headphones',
        'blue',
        'navy',
        'midnight',
        'anc',
        'case',
        'union',
      ]),
      prompt: 'What distinctive item is tucked inside the mesh pocket of the case?',
      answer: 'Cyan velcro cable tie around braided USB-C cord',
      options: JSON.stringify([
        'Cyan velcro cable tie around braided USB-C cord',
        'White airline dual-prong adapter only',
        'Spare silver 3.5mm coiled audio cable',
      ]),
      alias: 'Union Security Desk',
      contact: 'union-security@campus-lostfound.demo',
    },
  ]

  for (const s of seeds) {
    insertStmt.run(
      s.id,
      s.type,
      s.title,
      s.category,
      s.description,
      s.locationLabel,
      s.occurredAt,
      s.tokens,
      s.prompt,
      hashAnswer(s.answer),
      s.options,
      s.alias,
      s.contact,
      now,
    )
  }
}

export function createDatabase(options?: DatabaseOptions): DatabaseContext {
  const { dataDir, uploadsDir } = resolveDirectories(options)
  const serverSecret = resolveSecret(dataDir, options?.secret)
  const dbPath = options?.dbPath ?? path.join(dataDir, 'findback.db')

  const db = new DatabaseSync(dbPath)
  const isMemoryDb = dbPath === ':memory:'

  if (!isMemoryDb) {
    db.exec('PRAGMA journal_mode = WAL;')
  }
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('lost', 'found')),
      status TEXT NOT NULL DEFAULT 'open',
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      location_label TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      image_url TEXT,
      image_fingerprint TEXT,
      extracted_tokens TEXT NOT NULL,
      private_clue_prompt TEXT NOT NULL,
      private_clue_answer_hash TEXT NOT NULL,
      private_clue_options TEXT NOT NULL,
      reporter_alias TEXT NOT NULL,
      reporter_contact TEXT NOT NULL,
      claimant_token_hash TEXT,
      is_demo_seed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_reports_type_status ON reports(type, status);
    CREATE INDEX IF NOT EXISTS idx_reports_category ON reports(category);

    CREATE TABLE IF NOT EXISTS uploads (
      filename TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      byte_size INTEGER NOT NULL,
      width INTEGER NOT NULL,
      height INTEGER NOT NULL,
      dhash TEXT,
      color_histogram TEXT NOT NULL,
      visual_method TEXT NOT NULL,
      quick_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      lost_report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      found_report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      overall_score REAL NOT NULL,
      visual_score REAL NOT NULL,
      semantic_score REAL NOT NULL,
      geo_score REAL NOT NULL,
      temporal_score REAL NOT NULL,
      agent_traces TEXT NOT NULL,
      explanation TEXT,
      status TEXT NOT NULL DEFAULT 'pending_verification',
      created_at TEXT NOT NULL,
      UNIQUE(lost_report_id, found_report_id)
    );

    CREATE INDEX IF NOT EXISTS idx_matches_lost ON matches(lost_report_id);
    CREATE INDEX IF NOT EXISTS idx_matches_found ON matches(found_report_id);

    CREATE TABLE IF NOT EXISTS verification_attempts (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
      attempts_used INTEGER NOT NULL DEFAULT 0,
      passed INTEGER NOT NULL DEFAULT 0,
      handoff_code TEXT,
      handoff_desk TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      match_id TEXT,
      kind TEXT NOT NULL CHECK(kind IN ('match_found', 'verification_passed')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      score REAL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_read_created ON notifications(is_read, created_at DESC);
  `)

  // Safe schema upgrades when booting against an older existing findback.db
  ensureColumn(db, 'reports', 'claimant_token_hash', 'TEXT')
  ensureColumn(db, 'matches', 'explanation', 'TEXT')

  const hashAnswer = (answer: string): string => {
    const normalized = answer.trim().toLowerCase().replace(/\s+/g, ' ')
    return crypto
      .createHmac('sha256', serverSecret)
      .update(normalized)
      .digest('hex')
  }

  const hashToken = (token: string): string => {
    return crypto
      .createHmac('sha256', serverSecret)
      .update(token.trim())
      .digest('hex')
  }

  if (options?.seedDemo !== false) {
    seedInitialRecordsIfEmpty(db, hashAnswer)
  }

  return {
    db,
    dataDir,
    uploadsDir,
    serverSecret,
    hashAnswer,
    hashToken,
    close: () => {
      try {
        db.close()
      } catch {
        // Ignore if already closed during shutdown
      }
    },
  }
}
