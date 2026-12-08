import { describe, expect, it } from 'vitest'
import { palettePresets } from '@sp-labs/design-core'
import {
  generateAppConfig,
  generateCss,
  generateDesignDoc,
  generateEffectsCss
} from '../src/index.js'
import { makeContract } from './contract.js'

const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const
const NEW_PALETTES = [
  'violet',
  'royal-purple',
  'plum',
  'mauve',
  'classic-navy',
  'midnight',
  'steel-navy',
  'sapphire'
] as const

function contractFor(paletteId: string) {
  const base = makeContract()
  return makeContract({
    choices: { ...base.choices, palette: { id: paletteId } },
    effects: {
      surface: { id: 'diagonal-bold' },
      hover: { id: 'none' },
      pointer: { id: 'none' },
      entrance: { id: 'none' }
    }
  })
}

describe('purple palette generation', () => {
  it.each(NEW_PALETTES)('emits every %s token in light and dark', (paletteId) => {
    const preset = palettePresets.find((candidate) => candidate.id === paletteId)
    expect(preset).toBeDefined()
    if (!preset) {
      return
    }

    const css = generateCss(contractFor(paletteId)).content
    for (const shade of SHADES) {
      expect(css).toContain(`--ui-color-primary-${shade}: ${preset.primary[shade]}`)
      expect(css).toContain(`--ui-color-neutral-${shade}: ${preset.neutral[shade]}`)
    }
    expect(css).toContain(`--ui-color-primary-600: ${preset.primary['600']}`)
    expect(css).toContain(`--ui-color-primary-400: ${preset.primary['400']}`)
    expect(css).toContain(preset.dark.bg)
  })

  it.each(NEW_PALETTES)('maps %s to its colour families', (paletteId) => {
    const preset = palettePresets.find((candidate) => candidate.id === paletteId)
    const appConfig = generateAppConfig(contractFor(paletteId)).content
    expect(appConfig).toContain(`primary: '${preset?.family}'`)
    expect(appConfig).toContain(`neutral: '${preset?.neutralFamily}'`)
  })

  it.each(NEW_PALETTES)('names %s in the generated design document', (paletteId) => {
    const preset = palettePresets.find((candidate) => candidate.id === paletteId)
    const doc = generateDesignDoc(contractFor(paletteId)).content
    expect(doc).toContain(`| Palette | ${preset?.label} |`)
  })

  it('tints the diagonal surface with the selected palette', () => {
    const violet = generateEffectsCss(contractFor('violet')).content
    const plum = generateEffectsCss(contractFor('plum')).content
    expect(violet).toContain('rgba(124, 58, 237')
    expect(violet).not.toBe(plum)
    expect(plum).toContain('rgba(126, 34, 206')
  })

  it('keeps the two blue-family navy palettes visibly different', () => {
    const classic = generateEffectsCss(contractFor('classic-navy')).content
    const sapphire = generateEffectsCss(contractFor('sapphire')).content
    expect(classic).toContain('rgba(30, 58, 138')
    expect(sapphire).toContain('rgba(29, 78, 216')
    expect(classic).not.toBe(sapphire)
  })

  it('is deterministic for the same palette', () => {
    const first = generateCss(contractFor('mauve')).content
    const second = generateCss(contractFor('mauve')).content
    expect(first).toBe(second)
  })
})
