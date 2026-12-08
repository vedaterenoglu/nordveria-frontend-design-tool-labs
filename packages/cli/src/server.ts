import { createHash } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  applyLock,
  contractSchema,
  validateContract,
  type Contract
} from '@sp-labs/design-core'
import {
  contractPath,
  readContractSchema,
  writeContract,
  writeJson
} from './config.js'
import {
  createLockManifest,
  generateArtifacts,
  writeArtifacts
} from './artifacts.js'

const BODY_LIMIT_BYTES = 1_048_576
const DEFAULT_PORT = 4317
const DEFAULT_DASHBOARD_DIR = fileURLToPath(new URL('./dashboard/', import.meta.url))

export interface StartServerOptions {
  projectDir: string
  port?: number
  dashboardDir?: string
  open?: boolean
}

export interface RunningServer {
  url: string
  port: number
  close(): Promise<void>
}

class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function sendJson(response: ServerResponse, status: number, value: unknown): void {
  const body = `${JSON.stringify(value, null, 2)}\n`
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  })
  response.end(body)
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > BODY_LIMIT_BYTES) {
      throw new HttpError(413, 'Request body exceeds 1 MB')
    }
    chunks.push(buffer)
  }
  if (chunks.length === 0) {
    return undefined
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Request body is not valid JSON')
  }
}

function assertLoopback(request: IncomingMessage, port: number): void {
  const host = request.headers.host ?? ''
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) {
    throw new HttpError(403, 'Only loopback requests are allowed')
  }
  const origin = request.headers.origin
  if (
    origin !== undefined &&
    origin !== `http://127.0.0.1:${port}` &&
    origin !== `http://localhost:${port}`
  ) {
    throw new HttpError(403, 'Cross-origin request rejected')
  }
}

async function handleContractApi(
  request: IncomingMessage,
  response: ServerResponse,
  projectDir: string
): Promise<void> {
  if (request.method === 'GET') {
    try {
      const raw = await fs.readFile(contractPath(projectDir), 'utf8')
      const etag = `"${createHash('sha256').update(raw).digest('hex')}"`
      response.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        etag
      })
      response.end(raw)
    } catch {
      sendJson(response, 404, { ok: false, error: 'No contract found' })
    }
    return
  }

  if (request.method !== 'POST') {
    throw new HttpError(405, 'Method not allowed')
  }

  const body = await readJsonBody(request)
  const parsed = contractSchema.safeParse(body)
  if (!parsed.success) {
    sendJson(response, 400, {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        code: 'SCHEMA_INVALID',
        path: issue.path.map(String).join('.'),
        message: issue.message
      }))
    })
    return
  }

  let currentEtag: string | null = null
  try {
    const current = await fs.readFile(contractPath(projectDir), 'utf8')
    currentEtag = `"${createHash('sha256').update(current).digest('hex')}"`
  } catch {
    currentEtag = null
  }
  const ifMatch = request.headers['if-match']
  if (typeof ifMatch === 'string' && ifMatch !== currentEtag) {
    sendJson(response, 412, { ok: false, error: 'Contract changed on disk' })
    return
  }

  const draft: Contract = { ...parsed.data }
  delete draft.lock

  const validation = validateContract(draft)
  if (!validation.ok) {
    sendJson(response, 400, { ok: false, issues: validation.issues })
    return
  }

  await writeContract(projectDir, draft)
  const written = await fs.readFile(contractPath(projectDir), 'utf8')
  const nextEtag = `"${createHash('sha256').update(written).digest('hex')}"`
  response.setHeader('etag', nextEtag)
  sendJson(response, 200, { ok: true })
}

async function handleLockApi(
  request: IncomingMessage,
  response: ServerResponse,
  projectDir: string
): Promise<void> {
  if (request.method !== 'POST') {
    throw new HttpError(405, 'Method not allowed')
  }

  const contract = await readContractSchema(projectDir)
  const draft: Contract = { ...contract }
  delete draft.lock

  const validation = validateContract(draft)
  if (!validation.ok) {
    sendJson(response, 400, { ok: false, issues: validation.issues })
    return
  }

  const locked = applyLock(contract)
  await writeContract(projectDir, locked)
  const lock = locked.lock
  if (!lock) {
    throw new HttpError(500, 'Failed to create the lock')
  }

  const result = generateArtifacts(locked)
  const written = await writeArtifacts(projectDir, result.files)
  await writeJson(
    path.join(projectDir, locked.paths.lockFile),
    createLockManifest(lock.hash, result.artifactHashes)
  )

  sendJson(response, 200, {
    ok: true,
    hash: lock.hash,
    lockedAt: lock.lockedAt,
    artifacts: written
  })
}

async function handlePreviewUrlApi(
  request: IncomingMessage,
  response: ServerResponse,
  projectDir: string
): Promise<void> {
  const file = path.join(projectDir, 'design', 'preview.json')

  if (request.method === 'GET') {
    try {
      const raw = await fs.readFile(file, 'utf8')
      response.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store'
      })
      response.end(raw)
    } catch {
      sendJson(response, 404, { ok: false, error: 'No preview URL recorded' })
    }
    return
  }

  if (request.method !== 'POST') {
    throw new HttpError(405, 'Method not allowed')
  }

  const body = (await readJsonBody(request)) as { url?: unknown } | undefined
  if (!body || typeof body.url !== 'string') {
    throw new HttpError(400, 'Expected { "url": "http://…" }')
  }
  let parsed: URL
  try {
    parsed = new URL(body.url)
  } catch {
    throw new HttpError(400, 'The preview URL is not a valid absolute URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new HttpError(400, 'The preview URL must use http or https')
  }

  await writeJson(file, { url: parsed.toString() })
  sendJson(response, 200, { ok: true, url: parsed.toString() })
}

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8'
}

function placeholderPage(): string {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Design contract dashboard</title></head>
  <body style="font-family: system-ui, sans-serif; margin: 3rem;">
    <h1>Design contract dashboard</h1>
    <p>The dashboard bundle is not built yet. Step 3 adds the two-panel editor.</p>
    <p>The local API is running: <code>/api/health</code>, <code>/api/contract</code>, <code>/api/lock</code>.</p>
  </body>
</html>`
}

async function serveStatic(
  dashboardDir: string,
  pathname: string,
  response: ServerResponse
): Promise<void> {
  const requested = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '')
  const root = path.resolve(dashboardDir)
  const absolute = path.resolve(root, requested)

  if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
    throw new HttpError(403, 'Path outside the dashboard directory')
  }

  try {
    const data = await fs.readFile(absolute)
    response.writeHead(200, {
      'content-type': CONTENT_TYPES[path.extname(absolute)] ?? 'application/octet-stream',
      'cache-control': 'no-store'
    })
    response.end(data)
  } catch {
    if (requested === 'index.html') {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end(placeholderPage())
      return
    }
    throw new HttpError(404, 'Not found')
  }
}

export async function startServer(options: StartServerOptions): Promise<RunningServer> {
  const dashboardDir = options.dashboardDir ?? DEFAULT_DASHBOARD_DIR
  let port = options.port ?? DEFAULT_PORT

  const server = createServer((request, response) => {
    void (async () => {
      try {
        const requestUrl = new URL(
          request.url ?? '/',
          `http://${request.headers.host ?? '127.0.0.1'}`
        )
        const pathname = requestUrl.pathname

        assertLoopback(request, port)

        if (pathname.startsWith('/api/')) {
          if (pathname === '/api/health') {
            sendJson(response, 200, { ok: true })
            return
          }
          if (pathname === '/api/contract') {
            await handleContractApi(request, response, options.projectDir)
            return
          }
          if (pathname === '/api/lock') {
            await handleLockApi(request, response, options.projectDir)
            return
          }
          if (pathname === '/api/preview-url') {
            await handlePreviewUrlApi(request, response, options.projectDir)
            return
          }
          throw new HttpError(404, 'Unknown API route')
        }

        await serveStatic(dashboardDir, pathname, response)
      } catch (error) {
        if (error instanceof HttpError) {
          sendJson(response, error.status, { ok: false, error: error.message })
          return
        }
        sendJson(response, 500, { ok: false, error: 'Internal server error' })
      }
    })()
  })

  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error): void => {
      server.off('listening', onListening)
      reject(error)
    }
    const onListening = (): void => {
      server.off('error', onError)
      resolve()
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(options.port ?? DEFAULT_PORT, '127.0.0.1')
  })

  const address = server.address()
  if (address && typeof address === 'object') {
    port = address.port
  }
  const url = `http://127.0.0.1:${port}`

  if (options.open) {
    openBrowser(url)
  }

  return {
    url,
    port,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error)
            return
          }
          resolve()
        })
      })
  }
}

function openBrowser(url: string): void {
  const platform = process.platform
  const command = platform === 'darwin' ? 'open' : platform === 'win32' ? 'cmd' : 'xdg-open'
  const args = platform === 'win32' ? ['/c', 'start', '', url] : [url]
  try {
    const child = spawn(command, args, { detached: true, stdio: 'ignore' })
    child.on('error', () => undefined)
    child.unref()
  } catch {
    // Opening the browser is a convenience; the URL is printed regardless.
  }
}
