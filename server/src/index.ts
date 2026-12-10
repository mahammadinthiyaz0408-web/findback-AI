import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import multer from 'multer'
import { closeDatabase } from './db.ts'
import { apiRouter } from './routes.ts'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const app = express()

const parsedPort = Number.parseInt(process.env.PORT ?? '', 10)
const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000
const HOST = process.env.HOST?.trim() || '0.0.0.0'

const allowedOrigin = process.env.CORS_ORIGIN?.trim() || '*'

// Trust the first reverse-proxy hop (Render, Fly.io, Railway, Koyeb) for rate-limiter IP accuracy
app.set('trust proxy', 1)

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

app.use(
  cors({
    origin:
      allowedOrigin === '*'
        ? true
        : allowedOrigin
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean),
  }),
)

app.use(express.json({ limit: '1mb' }))

app.use('/api', apiRouter)

// Serve built Vite frontend in production/deployment mode
const DIST_DIR = path.resolve(__dirname, '..', '..', 'dist')
const hasBuiltFrontend = fs.existsSync(path.join(DIST_DIR, 'index.html'))
if (hasBuiltFrontend) {
  app.use(express.static(DIST_DIR))
  app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

// Safe JSON error handler (handles Multer size errors & malformed JSON)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  void _next
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Image exceeds 5 MB maximum size.' })
      return
    }
    res.status(400).json({ error: err.message })
    return
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON request payload.' })
    return
  }

  const message =
    err instanceof Error ? err.message : 'Unexpected server error.'
  res.status(500).json({ error: message })
})

const server = app.listen(PORT, HOST, () => {
  console.log(
    `FindBack AI 2.0 server listening on http://${HOST}:${PORT} (dist=${hasBuiltFrontend ? 'enabled' : 'api-only'})`,
  )
})

function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down cleanly...`)
  server.close(() => {
    closeDatabase()
    process.exit(0)
  })
  setTimeout(() => {
    closeDatabase()
    process.exit(0)
  }, 5000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
