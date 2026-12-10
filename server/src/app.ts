import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express, { type Express, type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import multer from 'multer'
import type { DatabaseContext } from './db.ts'
import { createApiRouter, type RouterOptions } from './routes.ts'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export interface AppOptions extends RouterOptions {
  distDir?: string
  corsOrigin?: string
}

export function createApp(ctx: DatabaseContext, options?: AppOptions): Express {
  const app = express()
  const allowedOrigin = options?.corsOrigin ?? process.env.CORS_ORIGIN?.trim() ?? '*'

  // Trust the first reverse-proxy hop (Render, Fly.io, Railway, Koyeb) for rate-limiter accuracy
  app.set('trust proxy', 1)

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'blob:', 'data:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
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

  app.use('/api', createApiRouter(ctx, { disableRateLimit: options?.disableRateLimit }))

  const distDir = options?.distDir ?? path.resolve(__dirname, '..', '..', 'dist')
  const hasBuiltFrontend = fs.existsSync(path.join(distDir, 'index.html'))
  if (hasBuiltFrontend) {
    app.use(express.static(distDir))
    app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        next()
        return
      }
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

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

  return app
}
