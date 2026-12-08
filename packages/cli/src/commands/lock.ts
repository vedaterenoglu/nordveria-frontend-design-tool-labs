import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { applyLock, validateContract } from '@sp-labs/design-core'
import {
  ContractFileError,
  readContractSchema,
  writeContract,
  writeJson
} from '../config.js'
import type { Io } from '../io.js'
import { buildReport, printReport } from '../report.js'
import { createLockManifest } from '../artifacts.js'
import { handleContractFileError } from './failure.js'

export interface LockOptions {
  dir: string
  yes: boolean
  by?: string
  json: boolean
  io: Io
  stdinIsTty: boolean
}

export async function runLock(options: LockOptions): Promise<number> {
  let contract
  try {
    contract = await readContractSchema(options.dir)
  } catch (error) {
    if (error instanceof ContractFileError) {
      return handleContractFileError(error, options.io, options.json) ?? 1
    }
    throw error
  }

  const draft = { ...contract }
  delete draft.lock

  const validation = validateContract(draft)
  if (!validation.ok) {
    printReport(buildReport(validation.issues), options.io, options.json)
    return 1
  }

  if (!options.yes) {
    if (!options.stdinIsTty) {
      options.io.err('Refusing to lock non-interactively. Pass --yes to confirm.')
      return 2
    }
    const readline = createInterface({ input: process.stdin, output: process.stdout })
    const answer = await readline.question(
      `Lock the contract for project "${contract.project.name}"? [y/N] `
    )
    readline.close()
    if (!/^y(es)?$/i.test(answer.trim())) {
      options.io.err('Lock cancelled.')
      return 2
    }
  }

  const locked = applyLock(contract, { lockedBy: options.by ?? 'sp-design' })
  await writeContract(options.dir, locked)
  const lockFile = locked.lock
  if (!lockFile) {
    options.io.err('Failed to create the lock.')
    return 1
  }
  const manifestFile = `${options.dir}/${locked.paths.lockFile}`
  let artifacts: Record<string, string> = {}
  try {
    const previous = JSON.parse(await readFile(manifestFile, 'utf8')) as {
      contractHash?: string
      artifacts?: Record<string, string>
    }
    if (previous.contractHash === lockFile.hash && previous.artifacts) {
      artifacts = previous.artifacts
    }
  } catch {
    // No previous manifest, or it is unreadable: start with an empty map.
  }
  await writeJson(manifestFile, createLockManifest(lockFile.hash, artifacts))

  if (options.json) {
    options.io.out(JSON.stringify({ ok: true, hash: lockFile.hash }, null, 2))
  } else {
    options.io.out(`Locked contract ${lockFile.hash}`)
  }
  return 0
}
