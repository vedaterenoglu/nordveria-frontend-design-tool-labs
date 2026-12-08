import { describe, expect, it } from 'vitest'
import type { Effects } from '@sp-labs/design-core'
import { generateAll } from '@sp-labs/design-core'
import {
  generateEffectsCss,
  generateEffectsJs,
  nuxtUiAdapter
} from '../src/index.js'
import { makeContract } from './contract.js'

const effects: Effects = {
  surface: { id: 'diagonal-bold' },
  hover: { id: 'lift' },
  pointer: { id: 'spotlight' },
  entrance: { id: 'fade-up' }
}

const active = makeContract({ effects })

describe('generateEffectsCss', () => {
  it('emits an inert stylesheet for default effects', () => {
    const file = generateEffectsCss(makeContract())
    expect(file.path).toBe('design/effects.css')
    expect(file.content).toContain('No effects are enabled')
    expect(file.content).toContain(makeContract().lock?.hash ?? 'unlocked')
  })

  it('emits smooth diagonal gradients, never repeating lines', () => {
    const file = generateEffectsCss(active)
    expect(file.content).toContain('[data-sp-surface] {')
    expect(file.content).toContain('linear-gradient(135deg')
    expect(file.content).toContain('radial-gradient(120% 90% at 0% 0%')
    expect(file.content).toContain('.dark [data-sp-surface] {')
    expect(file.content).not.toContain('repeating-linear-gradient')
  })

  it('emits hover rules guarded by a hover-capable pointer', () => {
    const file = generateEffectsCss(active)
    expect(file.content).toContain('@media (hover: hover)')
    expect(file.content).toContain('[data-sp-hover]:hover')
    expect(file.content).toContain('translateY(-3px)')
    expect(file.content).not.toContain('outline: none')
  })

  it('emits the pointer spotlight with custom properties', () => {
    const file = generateEffectsCss(active)
    expect(file.content).toContain('[data-sp-pointer]::after')
    expect(file.content).toContain('--sp-pointer-x, 50%')
    expect(file.content).toContain('--sp-pointer-y, 50%')
  })

  it('emits entrance keyframes and reduced-motion guards', () => {
    const file = generateEffectsCss(active)
    expect(file.content).toContain('@keyframes sp-fade-up')
    expect(file.content).toContain('[data-sp-motion]')
    expect(file.content).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('honours path overrides and is deterministic', () => {
    const contract = makeContract({
      effects,
      paths: { ...makeContract().paths, effectsCss: 'design/custom-effects.css' }
    })
    const first = generateEffectsCss(contract)
    const second = generateEffectsCss(contract)
    expect(first.path).toBe('design/custom-effects.css')
    expect(first.content).toBe(second.content)
  })
})

describe('generateEffectsJs', () => {
  it('emits nothing without the spotlight', () => {
    expect(generateEffectsJs(makeContract())).toBeUndefined()
    const noPointer = makeContract({ effects: { ...effects, pointer: { id: 'none' } } })
    expect(generateEffectsJs(noPointer)).toBeUndefined()
  })

  it('emits the dependency-free tracker for the spotlight', () => {
    const file = generateEffectsJs(active)
    expect(file?.path).toBe('design/effects.js')
    expect(file?.content).toContain('[data-sp-pointer]')
    expect(file?.content).toContain('prefers-reduced-motion')
    expect(file?.content).toContain('requestAnimationFrame')
    expect(file?.content).not.toContain('import ')
  })
})

describe('generation integration', () => {
  it('includes both effects artifacts in the generated set', () => {
    const result = generateAll(active, [nuxtUiAdapter])
    const paths = result.files.map((file) => file.path)
    expect(paths).toContain('design/effects.css')
    expect(paths).toContain('design/effects.js')
    expect(Object.keys(result.artifactHashes)).toContain('design/effects.js')
  })

  it('omits the script when the pointer is disabled', () => {
    const contract = makeContract({ effects: { ...effects, pointer: { id: 'none' } } })
    const paths = generateAll(contract, [nuxtUiAdapter]).files.map((file) => file.path)
    expect(paths).toContain('design/effects.css')
    expect(paths).not.toContain('design/effects.js')
  })
})
