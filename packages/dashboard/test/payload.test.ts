import { describe, expect, it } from 'vitest'
import { hashContract } from '@sp-labs/design-core'
import { buildApplyMessage } from '../src/preview/payload.js'
import { lockedContract } from './fixtures.js'

describe('buildApplyMessage', () => {
  it('carries the contract hash, tokens, and theme', () => {
    const contract = lockedContract()
    const message = buildApplyMessage(contract, hashContract(contract), 'dark')
    expect(message.type).toBe('sp-design:apply')
    expect(message.contractHash).toBe(hashContract(contract))
    expect(message.tokens['--ui-color-primary-600']).toBe('#16a34a')
    expect(message.darkTokens['--ui-bg']).toBe('#020617')
    expect(message.theme).toBe('dark')
    expect(message.effectsCss).toContain('No effects are enabled')
    expect(message.componentsCss).toContain('button:not(:disabled)')
  })

  it('reflects the selected theme', () => {
    const contract = lockedContract()
    const hash = hashContract(contract)
    expect(buildApplyMessage(contract, hash, 'system').theme).toBe('system')
    expect(buildApplyMessage(contract, hash, 'light').theme).toBe('light')
  })
})
