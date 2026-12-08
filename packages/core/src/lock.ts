import type { Choices, Contract, Lock } from './schema.js'
import { hashContract, hashChoices } from './hash.js'
import { DesignContractError } from './errors.js'
import type { GeneratedFile } from './generate.js'
import { normalizeContent } from './generate.js'

export interface LockOptions {
  lockedAt?: string
  lockedBy?: string
}

type LockSubject = Choices | Pick<Contract, 'choices' | 'effects' | 'components'>

function hashSubject(subject: LockSubject): string {
  return 'choices' in subject ? hashContract(subject) : hashChoices(subject)
}

export function createLock(subject: LockSubject, options: LockOptions = {}): Lock {
  return {
    hash: hashSubject(subject),
    lockedAt: options.lockedAt ?? new Date().toISOString(),
    lockedBy: options.lockedBy ?? 'sp-design'
  }
}

export function applyLock(contract: Contract, options: LockOptions = {}): Contract {
  return { ...contract, lock: createLock(contract, options) }
}

export function verifyLock(contract: Contract): Lock {
  if (!contract.lock) {
    throw new DesignContractError(
      'CONTRACT_NOT_LOCKED',
      'lock',
      'the contract has no lock; lock it before generating or checking'
    )
  }
  if (contract.lock.hash !== hashContract(contract)) {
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
