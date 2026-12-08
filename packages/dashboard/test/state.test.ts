import { describe, expect, it } from 'vitest'
import { hashChoices } from '@sp-labs/design-core'
import { makeContract } from './fixtures'
import { createTestStore } from './store.js'

describe('contract store', () => {
  it('hydrates and resolves defaults for a legacy contract', () => {
    const { store } = createTestStore(makeContract())
    expect(store.effect('surface').id).toBe('flat')
    expect(store.effect('hover').id).toBe('none')
    expect(store.component('navigation').id).toBe('none')
    expect(store.hash()).toBe(hashChoices(makeContract().choices))
  })

  it('tracks choices and effects through actions', () => {
    const { store } = createTestStore(makeContract())
    store.choose('palette', 'violet')
    store.chooseEffect('pointer', 'spotlight')
    store.chooseComponent('navigation', 'glass-gradient')
    expect(store.contract?.choices.palette.id).toBe('violet')
    expect(store.contract?.effects?.pointer.id).toBe('spotlight')
    expect(store.contract?.components?.navigation.id).toBe('glass-gradient')
    expect(store.changedCategories()).toEqual(['palette', 'pointer', 'navigation'])
    expect(store.summary()).toContain('Violet palette')
    expect(store.dirty).toBe(true)
  })

  it('keeps every choice when the palette changes last', () => {
    const { store } = createTestStore(makeContract())
    store.choose('typography', 'grotesk-pair')
    store.choose('density', 'compact')
    store.choose('motion', 'expressive')
    store.choose('palette', 'classic-navy')
    expect(store.contract?.choices.typography.id).toBe('grotesk-pair')
    expect(store.contract?.choices.density.id).toBe('compact')
    expect(store.contract?.choices.motion.id).toBe('expressive')
    expect(store.contract?.choices.palette.id).toBe('classic-navy')
  })
})
