import type { Choices, Contract, Lock } from './schema.js'
import { hashChoices } from './hash.js'
import { DesignContractError } from './errors.js'
import type { GeneratedFile } from './generate.js'
import { normalizeContent } from './generate.js'

export interface LockOptions {
  lockedAt?: string
  lockedBy?: string
}

export function createLock(choices: Choices, options: LockOptions = {}): Lock {
  return {
    hash: hashChoices(choices),
    lockedAt: options.lockedAt ?? new Date().toISOString(),
    lockedBy: options.lockedBy ?? 'sp-design'
  }
}

export function applyLock(contract: Contract, options: LockOptions = {}): Contract {
  return { ...contract, lock: createLock(contract.choices, options) }
}

export function verifyLock(contract: Contract): Lock {
  if (!contract.lock) {
    throw new DesignContractError(
      'CONTRACT_NOT_LOCKED',
      'lock',
      'the contract has no lock; lock it before generating or checking'
    )
  }
  if (contract.lock.hash !== hashChoices(contract.choices)) {
    throw new DesignContractError(
      'LOCK_HASH_MISMATCH',
      'lock.hash',
      'the contract choices changed after locking; re-lock the contract'
    )
  }
  return contract.lock
}

export function verifyArtifacts(
  contract: Contract,
  expected: readonly GeneratedFile[],
  actual: Readonly<Record<string, string | undefined>>
): void {
  verifyLock(contract)

  for (const file of expected) {
    const present = actual[file.path]
    if (present === undefined) {
      throw new DesignContractError(
        'ARTIFACT_DRIFT',
        file.path,
        `missing generated file ${file.path}; run the build command`
      )
    }
    if (normalizeContent(present) !== normalizeContent(file.content)) {
      throw new DesignContractError(
        'ARTIFACT_DRIFT',
        file.path,
        `generated file ${file.path} does not match the contract; run the build command`
      )
    }
  }
}
