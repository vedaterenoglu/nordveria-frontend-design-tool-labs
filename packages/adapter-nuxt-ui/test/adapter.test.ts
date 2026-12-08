import { describe, expect, it } from 'vitest'
import {
  generateAppConfig,
  generateCss,
  generateDesignDoc,
  isVerifiedUiVariable,
  resolveDesign,
  toCssVariables
} from '../src/index.js'
import { makeContract } from './contract.js'

const contract = makeContract()

describe('resolveDesign', () => {
  it('resolves the selected presets', () => {
    const design = resolveDesign(contract)
    expect(design.palette.id).toBe('forest-slate')
    expect(design.typography.id).toBe('public-sans')
    expect(design.radius.md).toBe('6px')
    expect(design.shell.containerMaxPx).toBe(896)
    expect(design.contractHash).toBe(contract.lock?.hash)
  })

  it('applies the spacing slider step as a multiplier', () => {
    const design = resolveDesign(contract)
    expect(design.spacing.values[0]).toBe(4)
    const wider = makeContract({
      choices: {
        ...contract.choices,
        spacing: { id: 'four-point-comfortable', step: 3 }
      }
    })
    expect(resolveDesign(wider).spacing.values[0]).toBe(5)
    expect(resolveDesign(wider).spacing.sectionSpacePx).toBe(90)
  })

  it('applies the radius slider step to the variant', () => {
    const rounded = makeContract({
      choices: { ...contract.choices, radius: { id: 'soft', step: 2 } }
    })
    expect(resolveDesign(rounded).radius.md).toBe('8px')
  })

  it('rejects an unknown preset id', () => {
    const bad = makeContract({
      choices: { ...contract.choices, palette: { id: 'missing' } }
    })
    expect(() => resolveDesign(bad)).toThrow(/unknown palette preset/)
  })
})

describe('generateCss', () => {
  const file = generateCss(contract)

  it('writes to the configured path', () => {
    expect(file.path).toBe('design/generated.css')
  })

  it('records the contract hash in the header', () => {
    expect(file.content).toContain(contract.lock?.hash ?? 'unlocked')
    expect(file.content).toContain('Do not edit')
  })

  it('emits the palette shades, surfaces, radius, container, and header', () => {
    expect(file.content).toContain('--ui-color-primary-600: #16a34a;')
    expect(file.content).toContain('--ui-color-neutral-900: #0f172a;')
    expect(file.content).toContain('--ui-primary: var(--ui-color-primary-600);')
    expect(file.content).toContain('--ui-radius: 6px;')
    expect(file.content).toContain('--ui-container: 896px;')
    expect(file.content).toContain('--ui-header-height: 64px;')
  })

  it('emits density, spacing, typography, and motion tokens', () => {
    expect(file.content).toContain('--sp-control-height: 40px;')
    expect(file.content).toContain('--sp-space-1: 4px;')
    expect(file.content).toContain('--sp-section-space: 72px;')
    expect(file.content).toContain('--sp-type-base: 16px;')
    expect(file.content).toContain('--font-sans: "Public Sans", ui-sans-serif, system-ui, sans-serif;')
    expect(file.content).toContain('--sp-motion-fast: 120ms;')
    expect(file.content).toContain('--sp-motion-ease: cubic-bezier(0.2, 0, 0, 1);')
  })

  it('defines a dark block and a reduced-motion override', () => {
    expect(file.content).toContain('.dark {')
    expect(file.content).toContain('--ui-primary: var(--ui-color-primary-400);')
    expect(file.content).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('references only verified Nuxt UI variables', () => {
    const names = file.content.match(/--ui-[a-z0-9-]+/g) ?? []
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) {
      expect(isVerifiedUiVariable(name), `unverified variable ${name}`).toBe(true)
    }
  })

  it('is deterministic', () => {
    expect(generateCss(contract).content).toBe(file.content)
  })
})

describe('generateAppConfig', () => {
  it('emits the Nuxt UI colors for the palette family', () => {
    const file = generateAppConfig(contract)
    expect(file.path).toBe('design/generated.app-config.ts')
    expect(file.content).toContain("primary: 'green'")
    expect(file.content).toContain("neutral: 'slate'")
    expect(file.content).toContain(contract.lock?.hash ?? 'unlocked')
  })

  it('changes with the palette', () => {
    const blue = makeContract({
      choices: { ...contract.choices, palette: { id: 'harbor-blue' } }
    })
    expect(generateAppConfig(blue).content).toContain("primary: 'blue'")
    expect(generateCss(blue).content).toContain('--ui-color-primary-600: #2563eb;')
  })
})

describe('generateDesignDoc', () => {
  const file = generateDesignDoc(contract)

  it('documents the project, lock, and hash', () => {
    expect(file.path).toBe('design/DESIGN.md')
    expect(file.content).toContain('# Design contract')
    expect(file.content).toContain('Project: nordveria-example')
    expect(file.content).toContain(contract.lock?.hash ?? 'unlocked')
  })

  it('lists every choice with its summary', () => {
    expect(file.content).toContain('| Palette | Forest Slate |')
    expect(file.content).toContain('| Typography | Public Sans |')
    expect(file.content).toContain('| Shell | Centered column |')
  })

  it('states the agent rules and commands', () => {
    expect(file.content).toContain('## Rules for every agent')
    expect(file.content).toContain('sp-design design')
    expect(file.content).toContain('sp-design check')
  })

  it('is deterministic', () => {
    expect(generateDesignDoc(contract).content).toBe(file.content)
  })
})

describe('toCssVariables', () => {
  it('returns the same light and dark variables used by the CSS', () => {
    const variables = toCssVariables(contract)
    expect(variables.tokens['--ui-color-primary-600']).toBe('#16a34a')
    expect(variables.tokens['--sp-control-height']).toBe('40px')
    expect(variables.tokens['--font-sans']).toBe(
      '"Public Sans", ui-sans-serif, system-ui, sans-serif'
    )
    expect(variables.darkTokens['--ui-primary']).toBe('var(--ui-color-primary-400)')
    expect(variables.darkTokens['--ui-bg']).toBe('#020617')
  })

  it('uses only verified variable names', () => {
    const variables = toCssVariables(contract)
    for (const name of [...Object.keys(variables.tokens), ...Object.keys(variables.darkTokens)]) {
      if (name.startsWith('--ui-')) {
        expect(isVerifiedUiVariable(name), `unverified variable ${name}`).toBe(true)
      }
    }
  })
})
