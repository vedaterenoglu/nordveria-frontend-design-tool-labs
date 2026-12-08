import { describe, expect, it } from 'vitest'
import { palettePresets } from '../src/presets.js'
import { contrastRatio } from './contrast.js'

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

describe('purple palette presets', () => {
  it('keeps the existing palettes and adds the four purple ones', () => {
    const ids = palettePresets.map((preset) => preset.id)
    expect(ids.slice(0, 3)).toEqual(['forest-slate', 'harbor-blue', 'studio-amber'])
    for (const id of NEW_PALETTES) {
      expect(ids).toContain(id)
    }
    expect(new Set(ids).size).toBe(ids.length)
    expect(palettePresets).toHaveLength(11)
  })

  it('gives each new palette a complete primary, neutral, and surface set', () => {
    for (const id of NEW_PALETTES) {
      const preset = palettePresets.find((candidate) => candidate.id === id)
      expect(preset, id).toBeDefined()
      if (!preset) {
        continue
      }
      expect(preset.label.length).toBeGreaterThan(0)
      expect(preset.summary.length).toBeGreaterThan(0)
      expect(preset.family.length).toBeGreaterThan(0)
      expect(preset.neutralFamily.length).toBeGreaterThan(0)
      for (const shade of SHADES) {
        expect(preset.primary[shade], `${id} primary ${shade}`).toMatch(/^#[0-9a-f]{6}$/)
        expect(preset.neutral[shade], `${id} neutral ${shade}`).toMatch(/^#[0-9a-f]{6}$/)
      }
      for (const mode of [preset.light, preset.dark]) {
        for (const key of ['bg', 'bgMuted', 'text', 'textMuted', 'border'] as const) {
          expect(mode[key], `${id} ${key}`).toMatch(/^#[0-9a-f]{6}$/)
        }
      }
    }
  })

  it('keeps the new palettes accessible', () => {
    for (const id of NEW_PALETTES) {
      const preset = palettePresets.find((candidate) => candidate.id === id)
      if (!preset) {
        continue
      }
      const whiteOnPrimary = contrastRatio('#ffffff', preset.primary['600'])
      const primaryOnDark = contrastRatio(preset.primary['400'], preset.dark.bg)
      const lightBody = contrastRatio(preset.light.text, preset.light.bg)
      const darkBody = contrastRatio(preset.dark.text, preset.dark.bg)

      expect(whiteOnPrimary, `${id} white on 600`).toBeGreaterThanOrEqual(4.5)
      expect(primaryOnDark, `${id} 400 on dark bg`).toBeGreaterThanOrEqual(4.5)
      expect(lightBody, `${id} light body text`).toBeGreaterThanOrEqual(4.5)
      expect(darkBody, `${id} dark body text`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
