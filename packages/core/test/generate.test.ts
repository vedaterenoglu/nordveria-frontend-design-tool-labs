import { describe, expect, it } from 'vitest'
import type { Adapter } from '../src/generate.js'
import { generateAll } from '../src/generate.js'
import { lockedContract, makeChoices } from './helpers.js'

const adapter: Adapter = {
  id: 'fake',
  generateCss: () => ({ path: 'design/generated.css', content: ':root {}\r\n\r\n' }),
  generateAppConfig: () => ({ path: 'design/generated.app-config.ts', content: 'export const x = 1' }),
  generateDesignDoc: () => ({ path: 'design/DESIGN.md', content: '# Doc\n\n' })
}

describe('generateAll', () => {
  it('requires a locked contract', () => {
    const contract = lockedContract()
    delete contract.lock
    expect(() => generateAll(contract, [adapter])).toThrow(/locked/)
  })

  it('is deterministic across runs', () => {
    const first = generateAll(lockedContract(), [adapter])
    const second = generateAll(lockedContract(), [adapter])
    expect(first).toEqual(second)
  })

  it('sorts outputs by path', () => {
    const result = generateAll(lockedContract(), [adapter])
    const paths = result.files.map((file) => file.path)
    expect(paths).toEqual([...paths].sort())
  })

  it('normalizes line endings and trailing newlines', () => {
    const result = generateAll(lockedContract(), [adapter])
    for (const file of result.files) {
      expect(file.content.endsWith('\n')).toBe(true)
      expect(file.content).not.toContain('\r')
      expect(file.content.endsWith('\n\n')).toBe(false)
    }
  })

  it('hashes every artifact', () => {
    const result = generateAll(lockedContract(), [adapter])
    expect(Object.keys(result.artifactHashes)).toEqual(result.files.map((file) => file.path))
    for (const hash of Object.values(result.artifactHashes)) {
      expect(hash).toMatch(/^sha256:[0-9a-f]{64}$/)
    }
  })

  it('rejects duplicate generated paths', () => {
    const duplicate: Adapter = {
      id: 'duplicate',
      generateCss: () => ({ path: 'design/generated.css', content: 'a' }),
      generateAppConfig: () => ({ path: 'design/generated.css', content: 'b' }),
      generateDesignDoc: () => ({ path: 'design/DESIGN.md', content: 'c' })
    }
    expect(() => generateAll(lockedContract(), [duplicate])).toThrow(/duplicate/)
  })

  it('rejects unsafe paths', () => {
    const unsafe: Adapter = {
      id: 'unsafe',
      generateCss: () => ({ path: '../escape.css', content: 'a' }),
      generateAppConfig: () => ({ path: 'design/app.ts', content: 'b' }),
      generateDesignDoc: () => ({ path: 'design/DESIGN.md', content: 'c' })
    }
    expect(() => generateAll(lockedContract(), [unsafe])).toThrow(/unsafe/)
  })

  it('rejects an invalid contract before generation', () => {
    const contract = lockedContract()
    contract.choices = makeChoices({ palette: { id: 'missing' } })
    expect(() => generateAll(contract, [adapter])).toThrow(/invalid/)
  })
})
