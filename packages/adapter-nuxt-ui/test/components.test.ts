import { describe, expect, it } from 'vitest'
import { generateAll } from '@sp-labs/design-core'
import {
  generateComponentsCss,
  generateEffectsJs,
  nuxtUiAdapter
} from '../src/index.js'
import { makeContract } from './contract.js'

const navigation = makeContract({
  components: { navigation: { id: 'glass-gradient' } }
})

describe('generateComponentsCss', () => {
  it('always emits the universal cursor rule', () => {
    const file = generateComponentsCss(makeContract())
    expect(file.path).toBe('design/components.css')
    expect(file.content).toContain('button:not(:disabled)')
    expect(file.content).toContain('[data-sp-hover]')
    expect(file.content).toContain('cursor: pointer;')
    expect(file.content).toContain('[aria-disabled="true"]')
    expect(file.content).toContain('cursor: default;')
  })

  it('omits navigation rules for the none preset', () => {
    const file = generateComponentsCss(makeContract())
    expect(file.content).not.toContain('[data-sp-nav]')
  })

  it('emits the glass navigation bar with gradient and blur', () => {
    const file = generateComponentsCss(navigation)
    expect(file.content).toContain('[data-sp-nav] {')
    expect(file.content).toContain('linear-gradient(90deg')
    expect(file.content).toContain('backdrop-filter: blur(14px)')
    expect(file.content).toContain('-webkit-backdrop-filter')
    expect(file.content).toContain('.dark [data-sp-nav]')
    expect(file.content).toContain('@supports not')
  })

  it('emits hover lift, spotlight, focus, and reduced-motion rules for items', () => {
    const file = generateComponentsCss(navigation)
    expect(file.content).toContain('[data-sp-nav-item]')
    expect(file.content).toContain('@media (hover: hover)')
    expect(file.content).toContain('translateY(-2px)')
    expect(file.content).toContain('--sp-pointer-x, 50%')
    expect(file.content).toContain('focus-visible')
    expect(file.content).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('honours path overrides and is deterministic', () => {
    const contract = makeContract({
      components: { navigation: { id: 'glass-gradient' } },
      paths: { ...makeContract().paths, componentsCss: 'design/custom-components.css' }
    })
    const first = generateComponentsCss(contract)
    const second = generateComponentsCss(contract)
    expect(first.path).toBe('design/custom-components.css')
    expect(first.content).toBe(second.content)
  })
})

describe('component generation integration', () => {
  it('includes components.css in the generated set', () => {
    const result = generateAll(navigation, [nuxtUiAdapter])
    expect(result.files.map((file) => file.path)).toContain('design/components.css')
    expect(result.artifactHashes['design/components.css']).toBeDefined()
  })

  it('emits the interaction tracker for navigation even without the pointer spotlight', () => {
    const file = generateEffectsJs(navigation)
    expect(file?.path).toBe('design/effects.js')
    expect(file?.content).toContain('[data-sp-pointer], [data-sp-nav]')
  })
})
