import { describe, expect, it } from 'vitest'
import {
  PRESET_CATEGORIES,
  presets,
  presetIds,
  stepCount
} from '../src/presets.js'

describe('preset catalogs', () => {
  it('provides at least three presets in every category', () => {
    for (const category of PRESET_CATEGORIES) {
      expect(presets[category].length).toBeGreaterThanOrEqual(3)
    }
  })

  it('uses unique ids per category', () => {
    for (const category of PRESET_CATEGORIES) {
      const ids = presetIds(category)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('gives every preset a label and a summary', () => {
    for (const category of PRESET_CATEGORIES) {
      for (const preset of presets[category]) {
        expect(preset.label.length).toBeGreaterThan(0)
        expect(preset.summary.length).toBeGreaterThan(0)
      }
    }
  })

  it('gives spacing and radius presets slider steps', () => {
    for (const preset of presets.spacing) {
      expect(preset.scales.length).toBeGreaterThanOrEqual(2)
      expect(preset.steps.length).toBeGreaterThanOrEqual(6)
    }
    for (const preset of presets.radius) {
      expect(preset.variants.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('reports the step count per category', () => {
    expect(stepCount('spacing', 'four-point-comfortable')).toBe(4)
    expect(stepCount('radius', 'soft')).toBe(3)
    expect(stepCount('palette', 'forest-slate')).toBe(1)
  })
})
