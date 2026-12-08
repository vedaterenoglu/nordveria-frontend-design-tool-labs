import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const fixture = path.join(root, 'examples/nuxt-fixture')
const bin = path.join(root, 'packages/cli/dist/bin.js')

function run(args) {
  process.stdout.write(`$ sp-design ${args.join(' ')}\n`)
  execFileSync(process.execPath, [bin, ...args], { cwd: root, stdio: 'inherit' })
}

function verify() {
  try {
    execFileSync(process.execPath, [bin, 'check', '--dir', fixture], {
      cwd: root,
      stdio: 'pipe'
    })
    return true
  } catch {
    return false
  }
}

if (!existsSync(path.join(fixture, 'design/contract.json'))) {
  run(['init', '--dir', fixture, '--name', 'nuxt-fixture'])
}

// Re-locking rewrites lockedAt, so keep the committed lock when it is still valid.
if (verify()) {
  process.stdout.write('$ sp-design check (already valid)\n')
} else {
  run(['lock', '--dir', fixture, '--yes'])
  run(['build', '--dir', fixture])
  run(['check', '--dir', fixture])
}
