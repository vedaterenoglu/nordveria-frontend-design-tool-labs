import { describe, expect, it } from 'vitest'
import {
  applyLock,
  createLock,
  verifyArtifacts,
  verifyLock
} from '../src/lock.js'
import { hashChoices } from '../src/hash.js'
import type { GeneratedFile } from '../src/generate.js'
import { DesignContractError } from '../src/errors.js'
import { makeChoices, lockedContract } from './helpers.js'

function expectCode(callback: () => unknown, code: string): void {
  try {
    callback()
    throw new Error('expected a DesignContractError')
  } catch (error) {
    expect(error).toBeInstanceOf(DesignContractError)
    expect((error as DesignContractError).code).toBe(code)
  }
}

describe('lock', () => {
  it('hashes the choices', () => {
    const lock = createLock(makeChoices(), { lockedAt: '2026-01-01T00:00:00.000Z' })
    expect(lock.hash).toBe(hashChoices(makeChoices()))
    expect(lock.lockedBy).toBe('sp-design')
  })

  it('applies a lock without changing choices', () => {
    const contract = lockedContract()
    delete contract.lock
    const locked = applyLock(contract, { lockedAt: '2026-02-02T00:00:00.000Z' })
    expect(locked.lock?.lockedAt).toBe('2026-02-02T00:00:00.000Z')
    expect(locked.choices).toEqual(contract.choices)
  })

  it('rejects an unlocked contract', () => {
    const contract = lockedContract()
    delete contract.lock
    expectCode(() => verifyLock(contract), 'CONTRACT_NOT_LOCKED')
  })

  it('rejects choices changed after locking', () => {
    const contract = lockedContract()
    contract.choices.radius = { id: 'sharp', step: 0 }
    expectCode(() => verifyLock(contract), 'LOCK_HASH_MISMATCH')
  })

  it('reports a missing artifact as drift', () => {
    const contract = lockedContract()
    const files: GeneratedFile[] = [{ path: 'design/generated.css', content: 'a\n' }]
    expectCode(() => verifyArtifacts(contract, files, {}), 'ARTIFACT_DRIFT')
  })

  it('reports edited content as drift', () => {
    const contract = lockedContract()
    const files: GeneratedFile[] = [{ path: 'design/generated.css', content: 'a\n' }]
    expectCode(
      () => verifyArtifacts(contract, files, { 'design/generated.css': 'b\n' }),
      'ARTIFACT_DRIFT'
    )
  })

  it('accepts equivalent content with different line endings', () => {
    const contract = lockedContract()
    const files: GeneratedFile[] = [{ path: 'design/generated.css', content: 'a\nb\n' }]
    expect(() =>
      verifyArtifacts(contract, files, { 'design/generated.css': 'a\r\nb\r\n\r\n' })
    ).not.toThrow()
  })
})
