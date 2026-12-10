import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.ts'
import { createDatabase } from './db.ts'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const parsedPort = Number.parseInt(process.env.PORT ?? '', 10)
const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 4000
const HOST = process.env.HOST?.trim() || '0.0.0.0'

const ctx = createDatabase()
const distDir = path.resolve(__dirname, '..', '..', 'dist')
const hasBuiltFrontend = fs.existsSync(path.join(distDir, 'index.html'))
const app = createApp(ctx, { distDir })

const server = app.listen(PORT, HOST, () => {
  console.log(
    `FindBack AI 2.0 server listening on http://${HOST}:${PORT} (dist=${hasBuiltFrontend ? 'enabled' : 'api-only'})`,
  )
})

function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down cleanly...`)
  server.close(() => {
    ctx.close()
    process.exit(0)
  })
  setTimeout(() => {
    ctx.close()
    process.exit(0)
  }, 5000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
