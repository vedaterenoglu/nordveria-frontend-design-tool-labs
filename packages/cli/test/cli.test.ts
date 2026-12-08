import { promises as fs } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { contractPath } from '../src/config.js'
import { recordPreviewUrl } from '../src/commands/design.js'
import { removeProject, run, tempProject } from './helpers.js'

const projects: string[] = []

async function project(): Promise<string> {
  const dir = await tempProject()
  projects.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(projects.splice(0).map((dir) => removeProject(dir)))
})

async function init(dir: string): Promise<void> {
  const result = await run(['init', '--dir', dir, '--name', 'test-project'])
  expect(result.code).toBe(0)
}

describe('sp-design init', () => {
  it('creates a default contract', async () => {
    const dir = await project()
    const result = await run(['init', '--dir', dir])
    expect(result.code).toBe(0)
    const contract = JSON.parse(await fs.readFile(contractPath(dir), 'utf8')) as {
      project: { name: string }
      lock?: unknown
    }
    expect(contract.project.name).toBe(path.basename(dir))
    expect(contract.lock).toBeUndefined()
  })

  it('refuses to overwrite without --force', async () => {
    const dir = await project()
    await init(dir)
    const result = await run(['init', '--dir', dir])
    expect(result.code).toBe(1)
    expect(result.err).toContain('already exists')
  })

  it('overwrites with --force', async () => {
    const dir = await project()
    await init(dir)
    const result = await run(['init', '--dir', dir, '--force', '--json'])
    expect(result.code).toBe(0)
    const payload = JSON.parse(result.out) as { ok: boolean }
    expect(payload.ok).toBe(true)
  })
})

describe('sp-design lock', () => {
  it('refuses non-interactive locking without --yes', async () => {
    const dir = await project()
    await init(dir)
    const result = await run(['lock', '--dir', dir], { stdinIsTty: false })
    expect(result.code).toBe(2)
    expect(result.err).toContain('--yes')
  })

  it('locks the contract and writes the lock manifest', async () => {
    const dir = await project()
    await init(dir)
    const result = await run(['lock', '--dir', dir, '--yes'])
    expect(result.code).toBe(0)
    expect(result.out).toContain('Locked contract sha256:')

    const contract = JSON.parse(await fs.readFile(contractPath(dir), 'utf8')) as {
      lock: { hash: string }
      paths: { lockFile: string }
    }
    expect(contract.lock.hash).toMatch(/^sha256:[0-9a-f]{64}$/)

    const manifest = JSON.parse(
      await fs.readFile(path.join(dir, contract.paths.lockFile), 'utf8')
    ) as { contractHash: string }
    expect(manifest.contractHash).toBe(contract.lock.hash)
  })
})

describe('sp-design build', () => {
  it('refuses to build an unlocked contract', async () => {
    const dir = await project()
    await init(dir)
    const result = await run(['build', '--dir', dir])
    expect(result.code).toBe(1)
    expect(result.err).toContain('CONTRACT_NOT_LOCKED')
  })

  it('writes the generated artifacts', async () => {
    const dir = await project()
    await init(dir)
    await run(['lock', '--dir', dir, '--yes'])
    const result = await run(['build', '--dir', dir, '--json'])
    expect(result.code).toBe(0)

    const payload = JSON.parse(result.out) as { files: string[] }
    expect(payload.files).toEqual(
      expect.arrayContaining([
        'design/generated.css',
        'design/generated.app-config.ts',
        'design/DESIGN.md'
      ])
    )
    for (const file of payload.files) {
      await expect(fs.access(path.join(dir, file))).resolves.toBeUndefined()
    }
  })

  it('keeps artifact hashes when re-locking unchanged choices', async () => {
    const dir = await project()
    await init(dir)
    await run(['lock', '--dir', dir, '--yes'])
    await run(['build', '--dir', dir])

    const contract = JSON.parse(await fs.readFile(contractPath(dir), 'utf8')) as {
      paths: { lockFile: string }
    }
    const manifestFile = path.join(dir, contract.paths.lockFile)
    const before = JSON.parse(await fs.readFile(manifestFile, 'utf8')) as {
      artifacts: Record<string, string>
    }
    expect(Object.keys(before.artifacts).length).toBeGreaterThan(0)

    await run(['lock', '--dir', dir, '--yes'])
    const after = JSON.parse(await fs.readFile(manifestFile, 'utf8')) as {
      artifacts: Record<string, string>
    }
    expect(after.artifacts).toEqual(before.artifacts)
  })

  it('verifies artifacts with --check', async () => {
    const dir = await project()
    await init(dir)
    await run(['lock', '--dir', dir, '--yes'])
    await run(['build', '--dir', dir])

    expect((await run(['build', '--dir', dir, '--check'])).code).toBe(0)

    await fs.appendFile(path.join(dir, 'design/generated.css'), '/* drift */\n')
    const drift = await run(['build', '--dir', dir, '--check'])
    expect(drift.code).toBe(1)
    expect(drift.err).toContain('ARTIFACT_DRIFT')
  })
})

describe('sp-design check', () => {
  it('passes on a locked, built project', async () => {
    const dir = await project()
    await init(dir)
    await run(['lock', '--dir', dir, '--yes'])
    await run(['build', '--dir', dir])
    const result = await run(['check', '--dir', dir, '--json'])
    expect(result.code).toBe(0)
    expect(JSON.parse(result.out)).toEqual({ ok: true, issues: [] })
  })

  it('reports a lock hash mismatch after a choice changes', async () => {
    const dir = await project()
    await init(dir)
    await run(['lock', '--dir', dir, '--yes'])
    await run(['build', '--dir', dir])

    const contract = JSON.parse(await fs.readFile(contractPath(dir), 'utf8')) as {
      choices: { density: { id: string } }
    }
    contract.choices.density = { id: 'compact' }
    await fs.writeFile(contractPath(dir), `${JSON.stringify(contract, null, 2)}\n`)

    const result = await run(['check', '--dir', dir, '--json'])
    expect(result.code).toBe(1)
    const payload = JSON.parse(result.out) as { ok: boolean; issues: { code: string }[] }
    expect(payload.ok).toBe(false)
    expect(payload.issues.map((issue) => issue.code)).toContain('LOCK_HASH_MISMATCH')
  })

  it('reports a missing artifact', async () => {
    const dir = await project()
    await init(dir)
    await run(['lock', '--dir', dir, '--yes'])
    await run(['build', '--dir', dir])
    await fs.rm(path.join(dir, 'design/DESIGN.md'))

    const result = await run(['check', '--dir', dir])
    expect(result.code).toBe(1)
    expect(result.err).toContain('ARTIFACT_DRIFT')
    expect(result.err).toContain('design/DESIGN.md')
  })

  it('exits 2 when no contract exists', async () => {
    const dir = await project()
    const result = await run(['check', '--dir', dir])
    expect(result.code).toBe(2)
    expect(result.err).toContain('sp-design init')
  })
})

describe('command line', () => {
  it('prints the version', async () => {
    const result = await run(['--version'])
    expect(result.code).toBe(0)
    expect(result.out).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('prints usage for --help', async () => {
    const result = await run(['--help'])
    expect(result.code).toBe(0)
    expect(result.out).toContain('Usage: sp-design <command>')
  })

  it('rejects an unknown command with exit code 2', async () => {
    const result = await run(['nope'])
    expect(result.code).toBe(2)
    expect(result.err).toContain('Unknown command')
  })

  it('rejects an unknown option with exit code 2', async () => {
    const result = await run(['check', '--nope'])
    expect(result.code).toBe(2)
    expect(result.err).toContain('Unknown option')
  })

  it('rejects an invalid port', async () => {
    const result = await run(['design', '--port', 'abc'])
    expect(result.code).toBe(2)
    expect(result.err).toContain('--port')
  })
})

describe('design preview option', () => {
  it('rejects a non-http preview URL', async () => {
    const result = await run(['design', '--preview', 'ftp://example.com'])
    expect(result.code).toBe(2)
    expect(result.err).toContain('--preview')
  })

  it('records the preview URL for the dashboard', async () => {
    const dir = await project()
    await recordPreviewUrl(dir, 'http://localhost:4170/')
    const stored = JSON.parse(
      await fs.readFile(path.join(dir, 'design/preview.json'), 'utf8')
    ) as { url: string }
    expect(stored.url).toBe('http://localhost:4170/')
  })
})
