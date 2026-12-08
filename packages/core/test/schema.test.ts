import { describe, expect, it } from 'vitest'
import { validateContract } from '../src/validate.js'
import { makeChoices, makeContract, lockedContract } from './helpers.js'

function codes(result: ReturnType<typeof validateContract>): string[] {
  return result.ok ? [] : result.issues.map((issue) => issue.code)
}

describe('contract schema', () => {
  it('accepts a valid contract', () => {
    const result = validateContract(makeContract())
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.contract.project.name).toBe('example-project')
    }
  })

  it('rejects an unknown top-level key', () => {
    const result = validateContract({ ...makeContract(), extra: true })
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('SCHEMA_INVALID')
  })

  it('rejects an absolute generated path', () => {
    const contract = makeContract()
    contract.paths.generatedCss = '/tmp/generated.css'
    const result = validateContract(contract)
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('SCHEMA_INVALID')
  })

  it('rejects a path that escapes the project', () => {
    const contract = makeContract()
    contract.paths.designDoc = '../DESIGN.md'
    const result = validateContract(contract)
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('SCHEMA_INVALID')
  })

  it('rejects a malformed lock hash', () => {
    const contract = { ...lockedContract(), lock: { hash: 'sha256:abc', lockedAt: 'x', lockedBy: 'y' } }
    const result = validateContract(contract)
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('SCHEMA_INVALID')
  })

  it('rejects an unknown preset id', () => {
    const result = validateContract(makeContract({ choices: makeChoices({ palette: { id: 'not-a-preset' } }) }))
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('PRESET_UNKNOWN')
  })

  it('rejects a step for a preset without slider steps', () => {
    const result = validateContract(makeContract({ choices: makeChoices({ palette: { id: 'forest-slate', step: 0 } }) }))
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('PRESET_STEP_UNSUPPORTED')
  })

  it('rejects a step outside the radius variants', () => {
    const result = validateContract(makeContract({ choices: makeChoices({ radius: { id: 'soft', step: 5 } }) }))
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('PRESET_STEP_OUT_OF_RANGE')
  })

  it('detects a lock hash mismatch after a choice changes', () => {
    const contract = lockedContract()
    contract.choices.density = { id: 'compact' }
    const result = validateContract(contract)
    expect(result.ok).toBe(false)
    expect(codes(result)).toContain('LOCK_HASH_MISMATCH')
  })

  it('accepts a matching lock', () => {
    const result = validateContract(lockedContract())
    expect(result.ok).toBe(true)
  })
})
