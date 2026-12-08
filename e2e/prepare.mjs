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

if (!existsSync(path.join(fixture, 'design/contract.json'))) {
  run(['init', '--dir', fixture, '--name', 'nuxt-fixture'])
}
run(['lock', '--dir', fixture, '--yes'])
run(['build', '--dir', fixture])
run(['check', '--dir', fixture])
