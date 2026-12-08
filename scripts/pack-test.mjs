import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const work = mkdtempSync(path.join(tmpdir(), 'sp-design-pack-'))
const packs = path.join(work, 'packs')
const project = path.join(work, 'project')
const scope = '@sp-labs'

function run(command, args, options = {}) {
  process.stdout.write(`$ ${command} ${args.join(' ')}\n`)
  try {
    const result = execFileSync(command, args, {
      cwd: options.cwd ?? work,
      stdio: options.stdio ?? 'inherit',
      env: process.env
    })
    process.stdout.write(`  exit 0\n`)
    return result
  } catch (error) {
    process.stdout.write(`  exit ${error.status ?? 'unknown'}\n`)
    throw error
  }
}

function capture(command, args, cwd) {
  process.stdout.write(`$ ${command} ${args.join(' ')}\n`)
  try {
    const output = execFileSync(command, args, { cwd, encoding: 'utf8' })
    process.stdout.write(`  exit 0\n`)
    return output
  } catch (error) {
    process.stdout.write(`  exit ${error.status ?? 'unknown'}\n`)
    throw error
  }
}

function version() {
  return readFileSync(path.join(root, 'packages/cli/package.json'), 'utf8')
}

function fail(message) {
  throw new Error(message)
}

try {
  // 1. Every publishable package packs with its workspace dependencies rewritten.
  const tarballs = new Map()
  for (const name of ['design-core', 'design-adapter-nuxt-ui', 'design-cli']) {
    run('pnpm', ['--filter', `${scope}/${name}`, 'pack', '--pack-destination', packs], {
      cwd: root
    })
  }
  for (const file of execFileSync('ls', [packs], { encoding: 'utf8' }).trim().split('\n')) {
    if (file.includes('design-cli')) tarballs.set('cli', path.join(packs, file))
    if (file.includes('design-core')) tarballs.set('core', path.join(packs, file))
    if (file.includes('design-adapter')) tarballs.set('adapter', path.join(packs, file))
  }
  if (tarballs.size !== 3) {
    fail(`expected three tarballs, found ${tarballs.size}`)
  }

  // 2. The CLI tarball must ship the built dashboard.
  const dryRun = JSON.parse(
    capture('npm', ['pack', '--dry-run', '--json'], path.join(root, 'packages/cli'))
  )
  const files = new Set(dryRun[0].files.map((entry) => entry.path))
  for (const required of [
    'LICENSE',
    'dist/bin.js',
    'dist/server.js',
    'dist/dashboard/index.html'
  ]) {
    if (!files.has(required)) {
      fail(`the CLI tarball is missing ${required}`)
    }
  }
  if (![...files].some((file) => file.startsWith('dist/dashboard/assets/'))) {
    fail('the CLI tarball is missing the dashboard assets')
  }

  // 3. Install the packed packages into a clean project.
  run('mkdir', ['-p', project])
  const pkg = {
    name: 'sp-design-pack-test',
    private: true,
    version: '0.0.0',
    dependencies: {
      [`${scope}/design-cli`]: `file:${tarballs.get('cli')}`,
      [`${scope}/design-core`]: `file:${tarballs.get('core')}`,
      [`${scope}/design-adapter-nuxt-ui`]: `file:${tarballs.get('adapter')}`
    }
  }
  writeFileSync(path.join(project, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`)
  run('npm', ['install', '--no-audit', '--no-fund'], { cwd: project })

  const bin = path.join(project, 'node_modules/.bin/sp-design')
  const cliRun = (args) => run(bin, args, { cwd: project })

  // 4. The installed CLI works end to end.
  const printed = capture(bin, ['--version'], project).trim()
  if (!/^\d+\.\d+\.\d+$/.test(printed)) {
    fail(`unexpected version output: ${printed}`)
  }
  cliRun(['init', '--dir', '.', '--name', 'packed-project'])
  cliRun(['lock', '--dir', '.', '--yes'])
  cliRun(['build', '--dir', '.'])
  cliRun(['check', '--dir', '.'])

  // 5. The packed CLI serves the real dashboard, not the placeholder.
  const port = '4321'
  const server = spawn(bin, ['design', '--dir', '.', '--no-open', '--port', port], {
    cwd: project,
    stdio: ['ignore', 'pipe', 'pipe']
  })
  try {
    const base = `http://127.0.0.1:${port}`
    let ready = false
    for (let attempt = 0; attempt < 50; attempt += 1) {
      try {
        const response = await fetch(`${base}/api/health`)
        if (response.ok) {
          ready = true
          break
        }
      } catch {
        // Server not listening yet.
      }
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    if (!ready) {
      fail('the packed dashboard server did not start')
    }

    const index = await (await fetch(`${base}/`)).text()
    if (!index.includes('/assets/')) {
      fail('the packed dashboard served the placeholder instead of the built bundle')
    }
    const asset = index.match(/\/assets\/[^"]+\.js/)?.[0]
    if (!asset) {
      fail('the packed dashboard index has no script asset')
    }
    const assetResponse = await fetch(`${base}${asset}`)
    if (!assetResponse.ok) {
      fail(`the packed dashboard asset returned ${assetResponse.status}`)
    }
  } finally {
    server.kill('SIGTERM')
  }

  process.stdout.write(`pack-test passed (${version().includes('0.0.0') ? '0.0.0' : 'versioned'})\n`)
} finally {
  if (!process.env.KEEP_PACK_TEST) {
    rmSync(work, { recursive: true, force: true })
  } else {
    process.stdout.write(`pack-test workdir kept at ${work}\n`)
  }
}
