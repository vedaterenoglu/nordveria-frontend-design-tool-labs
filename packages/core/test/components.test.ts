import { describe, expect, it } from 'vitest'
import { DEFAULT_COMPONENTS } from '../src/schema.js'
import type { Components, Contract } from '../src/schema.js'
import { COMPONENT_CATEGORIES, findPreset, resolveComponents } from '../src/presets.js'
import { hashChoices, hashContract } from '../src/hash.js'
import { validateContract } from '../src/validate.js'
import { applyLock, createLock, verifyLock } from '../src/lock.js'
import { makeChoices, makeContract } from './helpers.js'

const components: Components = { navigation: { id: 'glass-gradient' } }

function withComponents(overrides: Partial<Contract> = {}): Contract {
  return makeContract({ components, ...overrides })
}

describe('component defaults', () => {
  it('resolves a none default for a contract without components', () => {
    expect(resolveComponents(makeContract())).toEqual(DEFAULT_COMPONENTS)
  })

  it('returns the contract components when present', () => {
    expect(resolveComponents(withComponents())).toEqual(components)
  })

  it('offers the navigation presets', () => {
    for (const category of COMPONENT_CATEGORIES) {
      expect(findPreset(category, 'none')).toBeDefined()
      expect(findPreset(category, 'glass-gradient')).toBeDefined()
      expect(findPreset(category, 'not-a-component')).toBeUndefined()
    }
  })
})

describe('component validation', () => {
  it('accepts a valid components block', () => {
    expect(validateContract(withComponents()).ok).toBe(true)
  })

  it('rejects an unknown navigation component', () => {
    const result = validateContract(
      withComponents({ components: { navigation: { id: 'floating' } } })
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({ code: 'PRESET_UNKNOWN', path: 'components.navigation.id' })
      )
    }
  })

  it('rejects a step on the navigation component', () => {
    const result = validateContract(
      withComponents({ components: { navigation: { id: 'glass-gradient', step: 0 } } })
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          code: 'PRESET_STEP_UNSUPPORTED',
          path: 'components.navigation.step'
        })
      )
    }
  })
})

describe('component hashing', () => {
  it('keeps the historical hash for contracts without components', () => {
    expect(hashContract(makeContract())).toBe(hashChoices(makeChoices()))
  })

  it('changes the hash when components are added or changed', () => {
    const base = hashContract(withComponents())
    expect(base).not.toBe(hashContract(makeContract()))
    const changed = withComponents({ components: { navigation: { id: 'none' } } })
    expect(hashContract(changed)).not.toBe(base)
  })

  it('locks over components and detects a later change', () => {
    const contract = applyLock(withComponents(), { lockedAt: '2026-01-01T00:00:00.000Z' })
    expect(() => verifyLock(contract)).not.toThrow()

    const changed: Contract = {
      ...contract,
      components: { navigation: { id: 'none' } }
    }
    expect(() => verifyLock(changed)).toThrow(/LOCK_HASH_MISMATCH|re-lock/)
  })

  it('keeps createLock compatible with a bare choices object', () => {
    expect(createLock(makeChoices()).hash).toBe(hashChoices(makeChoices()))
  })
})
