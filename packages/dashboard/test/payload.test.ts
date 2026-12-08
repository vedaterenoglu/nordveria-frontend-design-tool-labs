import { describe, expect, it } from 'vitest'
import { createEditor } from '../src/state/contract'
import { buildApplyMessage } from '../src/preview/payload.js'
import { lockedContract } from './fixtures.js'

describe('buildApplyMessage', () => {
  it('carries the contract hash, tokens, and theme', () => {
    const editor = createEditor(lockedContract())
    const message = buildApplyMessage(editor, 'dark')
    expect(message.type).toBe('sp-design:apply')
    expect(message.contractHash).toBe(editor.hash())
    expect(message.tokens['--ui-color-primary-600']).toBe('#16a34a')
    expect(message.darkTokens['--ui-bg']).toBe('#020617')
    expect(message.theme).toBe('dark')
    expect(message.effectsCss).toContain('No effects are enabled')
    expect(message.componentsCss).toContain('button:not(:disabled)')
  })

  it('reflects the selected theme', () => {
    const editor = createEditor(lockedContract())
    expect(buildApplyMessage(editor, 'system').theme).toBe('system')
    expect(buildApplyMessage(editor, 'light').theme).toBe('light')
  })
})
