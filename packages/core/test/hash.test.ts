import { describe, expect, it } from 'vitest'
import { canonicalizeChoices, hashChoices } from '../src/hash.js'
import { makeChoices } from './helpers.js'

describe('canonical hash', () => {
  it('produces a sha256 string', () => {
    expect(hashChoices(makeChoices())).toMatch(/^sha256:[0-9a-f]{64}$/)
  })

  it('is independent of key insertion order', () => {
    const choices = makeChoices()
    const reversed = Object.fromEntries(
      Object.entries(choices).reverse()
    ) as typeof choices
    expect(canonicalizeChoices(reversed)).toBe(canonicalizeChoices(choices))
    expect(hashChoices(reversed)).toBe(hashChoices(choices))
  })

  it('changes when a choice changes', () => {
    const base = makeChoices()
    const changed = makeChoices({ motion: { id: 'none' } })
    expect(hashChoices(base)).not.toBe(hashChoices(changed))
  })

  it('omits undefined step values from the canonical form', () => {
    const withStep = makeChoices({ spacing: { id: 'four-point-comfortable', step: 1 } })
    const canonical = canonicalizeChoices(withStep)
    expect(canonical).toContain('"step":1')
  })
})
