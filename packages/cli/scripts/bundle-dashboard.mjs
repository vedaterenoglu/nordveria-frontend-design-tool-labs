import { access, cp, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const source = new URL('../../dashboard/dist/', import.meta.url)
const target = new URL('../dist/dashboard/', import.meta.url)

try {
  await access(source)
} catch {
  console.error(
    `Dashboard build not found at ${fileURLToPath(source)}. Build @sp-labs/design-dashboard first.`
  )
  process.exit(1)
}

await rm(target, { recursive: true, force: true })
await cp(source, target, { recursive: true })
console.log(`Bundled dashboard into ${fileURLToPath(target)}`)
