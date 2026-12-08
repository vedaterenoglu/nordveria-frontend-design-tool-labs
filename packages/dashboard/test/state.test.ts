import { describe, expect, it } from 'vitest'
import { hashChoices } from '@sp-labs/design-core'
import { createEditor } from '../src/state/contract'
import { makeContract } from './fixtures'

describe('editor effects', () => {
  it('resolves defaults for a legacy contract without effects', () => {
    const editor = createEditor(makeContract())
    expect(editor.effect('surface').id).toBe('flat')
    expect(editor.effect('hover').id).toBe('none')
    expect(editor.hash()).toBe(hashChoices(makeContract().choices))
  })

  it('creates the effects block on the first change', () => {
    const editor = createEditor(makeContract())
    editor.chooseEffect('pointer', 'spotlight')
    expect(editor.state.contract.effects).toEqual({
      surface: { id: 'flat' },
      hover: { id: 'none' },
      pointer: { id: 'spotlight' },
      entrance: { id: 'none' }
    })
    expect(editor.changedCategories()).toContain('pointer')
    expect(editor.hash()).not.toBe(hashChoices(makeContract().choices))
  })

  it('keeps effects in the summary and serialization', () => {
    const editor = createEditor(makeContract())
    editor.chooseEffect('entrance', 'fade-up')
    expect(editor.summary()).toContain('Fade up element motion')
    expect(editor.serialize().effects?.entrance.id).toBe('fade-up')
  })
})


describe('editor components', () => {
  it('resolves a none navigation default for a legacy contract', () => {
    const editor = createEditor(makeContract())
    expect(editor.component('navigation').id).toBe('none')
    expect(editor.hash()).toBe(hashChoices(makeContract().choices))
  })

  it('creates the components block on the first navigation change', () => {
    const editor = createEditor(makeContract())
    editor.chooseComponent('navigation', 'glass-gradient')
    expect(editor.state.contract.components).toEqual({
      navigation: { id: 'glass-gradient' }
    })
    expect(editor.changedCategories()).toContain('navigation')
    expect(editor.summary()).toContain('Glass gradient navigation')
    expect(editor.hash()).not.toBe(hashChoices(makeContract().choices))
  })
})
