import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { generateAppConfig, generateComponentsCss, generateCss, generateDesignDoc, generateEffectsCss } from '../src/index.js'
import { makeContract } from './contract.js'

function expected(name: string): string {
  return readFileSync(
    fileURLToPath(new URL(`./fixtures/expected/${name}`, import.meta.url)),
    'utf8'
  )
}

describe('expected fixture artifacts', () => {
  it('matches the expected CSS byte for byte', () => {
    expect(generateCss(makeContract()).content).toBe(expected('generated.css'))
  })

  it('matches the expected app config byte for byte', () => {
    expect(generateAppConfig(makeContract()).content).toBe(expected('generated.app-config.ts'))
  })

  it('matches the expected design document byte for byte', () => {
    expect(generateDesignDoc(makeContract()).content).toBe(expected('DESIGN.md'))
  })

  it('matches the expected effects stylesheet byte for byte', () => {
    expect(generateEffectsCss(makeContract()).content).toBe(expected('effects.css'))
  })

  it('matches the expected components stylesheet byte for byte', () => {
    expect(generateComponentsCss(makeContract()).content).toBe(expected('components.css'))
  })
})
