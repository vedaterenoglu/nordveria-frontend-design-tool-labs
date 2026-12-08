import { promises as fs } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { startServer, type RunningServer } from '../src/server.js'
import { defaultContract } from '../src/config.js'
import { removeProject, run, tempProject } from './helpers.js'

const servers: RunningServer[] = []
const projects: string[] = []

async function setup(): Promise<{ dir: string; server: RunningServer }> {
  const dir = await tempProject()
  projects.push(dir)
  const server = await startServer({
    projectDir: dir,
    port: 0,
    dashboardDir: path.join(dir, 'missing-dashboard')
  })
  servers.push(server)
  return { dir, server }
}

function rawRequest(
  port: number,
  options: { method?: string; path: string; headers?: Record<string, string>; body?: string }
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        host: '127.0.0.1',
        port,
        method: options.method ?? 'GET',
        path: options.path,
        headers: options.headers
      },
      (response) => {
        const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => chunks.push(chunk))
        response.on('end', () =>
          resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') })
        )
      }
    )
    request.on('error', reject)
    if (options.body !== undefined) {
      request.write(options.body)
    }
    request.end()
  })
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
  await Promise.all(projects.splice(0).map((dir) => removeProject(dir)))
})

describe('dashboard server', () => {
  it('reports health', async () => {
    const { server } = await setup()
    const response = await fetch(`${server.url}/api/health`)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })

  it('serves a placeholder page when the dashboard is not built', async () => {
    const { server } = await setup()
    const response = await fetch(`${server.url}/`)
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('Design contract dashboard')
  })

  it('returns 404 for a missing contract', async () => {
    const { server } = await setup()
    const response = await fetch(`${server.url}/api/contract`)
    expect(response.status).toBe(404)
  })

  it('stores a valid draft and strips the lock', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])
    const draft = defaultContract('from-dashboard')
    draft.lock = {
      hash: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
      lockedAt: '2026-01-01T00:00:00.000Z',
      lockedBy: 'caller'
    }

    const response = await fetch(`${server.url}/api/contract`, {
      method: 'POST',
      body: JSON.stringify(draft)
    })
    expect(response.status).toBe(200)

    const stored = JSON.parse(await fs.readFile(path.join(dir, 'design/contract.json'), 'utf8')) as {
      project: { name: string }
      lock?: unknown
    }
    expect(stored.project.name).toBe('from-dashboard')
    expect(stored.lock).toBeUndefined()
  })

  it('exposes a contract ETag and accepts a matching If-Match', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])

    const loaded = await fetch(`${server.url}/api/contract`)
    const etag = loaded.headers.get('etag')
    expect(etag).toMatch(/^"[0-9a-f]{64}"$/)

    const draft = defaultContract('with-etag')
    const saved = await fetch(`${server.url}/api/contract`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': etag ?? '' },
      body: JSON.stringify(draft)
    })
    expect(saved.status).toBe(200)
    expect(saved.headers.get('etag')).toMatch(/^"[0-9a-f]{64}"$/)
    expect(saved.headers.get('etag')).not.toBe(etag)

    const stored = JSON.parse(await fs.readFile(path.join(dir, 'design/contract.json'), 'utf8')) as {
      project: { name: string }
    }
    expect(stored.project.name).toBe('with-etag')
  })

  it('rejects a stale If-Match and leaves the contract unchanged', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])

    const loaded = await fetch(`${server.url}/api/contract`)
    const staleEtag = loaded.headers.get('etag')
    expect(staleEtag).not.toBeNull()

    await fs.writeFile(
      path.join(dir, 'design/contract.json'),
      `${JSON.stringify({ ...defaultContract('external-writer') }, null, 2)}\n`,
      'utf8'
    )
    const before = await fs.readFile(path.join(dir, 'design/contract.json'), 'utf8')

    const stale = await fetch(`${server.url}/api/contract`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': staleEtag ?? '' },
      body: JSON.stringify(defaultContract('stale-save'))
    })
    expect(stale.status).toBe(412)
    const after = await fs.readFile(path.join(dir, 'design/contract.json'), 'utf8')
    expect(after).toBe(before)
  })

  it('rejects an invalid draft', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])
    const draft = defaultContract('bad')
    draft.choices.palette = { id: 'missing-preset' }

    const response = await fetch(`${server.url}/api/contract`, {
      method: 'POST',
      body: JSON.stringify(draft)
    })
    expect(response.status).toBe(400)
    const payload = (await response.json()) as { issues: { code: string }[] }
    expect(payload.issues.map((issue) => issue.code)).toContain('PRESET_UNKNOWN')
  })

  it('locks and generates artifacts', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])

    const response = await fetch(`${server.url}/api/lock`, { method: 'POST' })
    expect(response.status).toBe(200)
    const payload = (await response.json()) as { hash: string; artifacts: string[] }
    expect(payload.hash).toMatch(/^sha256:[0-9a-f]{64}$/)
    expect(payload.artifacts).toContain('design/generated.css')
    await expect(fs.access(path.join(dir, 'design/generated.css'))).resolves.toBeUndefined()
  })

  it('round-trips the preview URL', async () => {
    const { server } = await setup()
    expect((await fetch(`${server.url}/api/preview-url`)).status).toBe(404)

    const saved = await fetch(`${server.url}/api/preview-url`, {
      method: 'POST',
      body: JSON.stringify({ url: 'http://localhost:4170' })
    })
    expect(saved.status).toBe(200)

    const loaded = await fetch(`${server.url}/api/preview-url`)
    expect(await loaded.json()).toEqual({ url: 'http://localhost:4170/' })
  })

  it('rejects an invalid preview URL', async () => {
    const { server } = await setup()
    const response = await fetch(`${server.url}/api/preview-url`, {
      method: 'POST',
      body: JSON.stringify({ url: 'not-a-url' })
    })
    expect(response.status).toBe(400)
  })

  it('rejects a cross-origin API request', async () => {
    const { server } = await setup()
    const response = await fetch(`${server.url}/api/health`, {
      headers: { origin: 'https://evil.example' }
    })
    expect(response.status).toBe(403)
  })

  it('rejects a non-loopback host header', async () => {
    const { server } = await setup()
    const response = await rawRequest(server.port, {
      path: '/api/health',
      headers: { host: 'evil.example' }
    })
    expect(response.status).toBe(403)
  })

  it('rejects a non-loopback host header on static routes', async () => {
    const { server } = await setup()
    const response = await rawRequest(server.port, {
      path: '/',
      headers: { host: 'evil.example' }
    })
    expect(response.status).toBe(403)
  })

  it('returns lockedAt and the artifact list from the lock API', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])

    const response = await fetch(`${server.url}/api/lock`, { method: 'POST' })
    const payload = (await response.json()) as {
      hash: string
      lockedAt: string
      artifacts: string[]
    }
    expect(payload.lockedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(payload.artifacts).toContain('design/generated.css')
  })

  it('rejects a body above 1 MB', async () => {
    const { dir, server } = await setup()
    await run(['init', '--dir', dir])
    const big = JSON.stringify({ value: 'x'.repeat(1_048_600) })
    const response = await fetch(`${server.url}/api/contract`, { method: 'POST', body: big })
    expect(response.status).toBe(413)
  })

  it('blocks path traversal in static requests', async () => {
    const { server } = await setup()
    const response = await rawRequest(server.port, { path: '/%2e%2e/package.json' })
    expect([403, 404]).toContain(response.status)
  })
})
