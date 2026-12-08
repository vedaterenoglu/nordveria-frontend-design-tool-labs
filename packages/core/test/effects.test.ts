import { describe, expect, it } from 'vitest'
import { DEFAULT_EFFECTS } from '../src/schema.js'
import type { Contract, Effects } from '../src/schema.js'
import { EFFECT_CATEGORIES, findPreset, resolveEffects, stepCount } from '../src/presets.js'
import { hashChoices, hashContract } from '../src/hash.js'
import { validateContract } from '../src/validate.js'
import { applyLock, createLock, verifyLock } from '../src/lock.js'
import { lockedContract, makeChoices, makeContract } from './helpers.js'

const effects: Effects = {
  surface: { id: 'diagonal-bold' },
  hover: { id: 'lift' },
  pointer: { id: 'spotlight' },
  entrance: { id: 'fade-up' }
}

function withEffects(overrides: Partial<Contract> = {}): Contract {
  return makeContract({ effects, ...overrides })
}

describe('effects defaults', () => {
  it('resolves defaults for a contract without effects', () => {
    expect(resolveEffects(makeContract())).toEqual(DEFAULT_EFFECTS)
  })

  it('returns the contract effects when present', () => {
    expect(resolveEffects(withEffects())).toEqual(effects)
  })

  it('offers at least two presets per effect category', () => {
    for (const category of EFFECT_CATEGORIES) {
      expect(findPreset(category, 'not-a-preset')).toBeUndefined()
      expect(stepCount(category, 'none')).toBe(1)
    }
    expect(findPreset('surface', 'flat')).toBeDefined()
    expect(findPreset('pointer', 'spotlight')).toBeDefined()
  })
})

describe('effects validation', () => {
  it('accepts a valid effects block', () => {
    expect(validateContract(withEffects()).ok).toBe(true)
  })

  it('rejects an unknown effect preset', () => {
    const contract = withEffects({ effects: { ...effects, hover: { id: 'magnet' } } })
    const result = validateContract(contract)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({ code: 'PRESET_UNKNOWN', path: 'effects.hover.id' })
      )
    }
  })

  it('rejects a step on an effect category', () => {
    const contract = withEffects({ effects: { ...effects, surface: { id: 'flat', step: 0 } } })
    const result = validateContract(contract)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({ code: 'PRESET_STEP_UNSUPPORTED', path: 'effects.surface.step' })
      )
    }
  })
})

describe('effects hashing', () => {
  it('keeps the historical hash for contracts without effects', () => {
    expect(hashContract(makeContract())).toBe(hashChoices(makeChoices()))
  })

  it('changes the hash when effects are added or changed', () => {
    const base = hashContract(withEffects())
    expect(base).not.toBe(hashContract(makeContract()))
    const changed = withEffects({ effects: { ...effects, hover: { id: 'tint' } } })
    expect(hashContract(changed)).not.toBe(base)
  })

  it('locks over effects and detects a later change', () => {
    const contract = applyLock(withEffects(), { lockedAt: '2026-01-01T00:00:00.000Z' })
    expect(() => verifyLock(contract)).not.toThrow()

    const changed = { ...contract, effects: { ...effects, pointer: { id: 'none' } } }
    expect(() => verifyLock(changed)).toThrow(/LOCK_HASH_MISMATCH|re-lock/)
  })

  it('keeps createLock compatible with a bare choices object', () => {
    expect(createLock(makeChoices()).hash).toBe(hashChoices(makeChoices()))
    expect(createLock(lockedContract()).hash).toBe(hashContract(lockedContract()))
  })
})
