import { promises as fs } from 'node:fs'
import path from 'node:path'
import { contractPath, defaultContract, writeContract } from '../config.js'
import type { Io } from '../io.js'

export interface InitOptions {
  dir: string
  name?: string
  force: boolean
  json: boolean
  io: Io
}

export async function runInit(options: InitOptions): Promise<number> {
  const file = contractPath(options.dir)

  if (!options.force) {
    try {
      await fs.access(file)
      options.io.err(`A contract already exists at ${file}. Use --force to overwrite it.`)
      return 1
    } catch {
      // File does not exist; continue.
    }
  }

  const projectName = options.name ?? path.basename(options.dir)
  const contract = defaultContract(projectName)
  await writeContract(options.dir, contract)

  if (options.json) {
    options.io.out(JSON.stringify({ ok: true, contract: file, project: projectName }, null, 2))
  } else {
    options.io.out(`Created ${file} for project "${projectName}".`)
    options.io.out('Next: sp-design design, then sp-design lock --yes, then sp-design build.')
  }
  return 0
}
