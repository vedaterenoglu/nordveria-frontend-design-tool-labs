import type { Contract, Choices } from '../src/schema.js'
import { createLock } from '../src/lock.js'

export function makeChoices(overrides: Partial<Choices> = {}): Choices {
  return {
    palette: { id: 'forest-slate' },
    typography: { id: 'public-sans' },
    spacing: { id: 'four-point-comfortable', step: 1 },
    density: { id: 'regular' },
    radius: { id: 'soft', step: 1 },
    motion: { id: 'subtle' },
    shell: { id: 'centered' },
    ...overrides
  }
}

export function makeContract(overrides: Partial<Contract> = {}): Contract {
  return {
    schemaVersion: 1,
    project: { name: 'example-project' },
    choices: makeChoices(),
    paths: {
      generatedCss: 'design/generated.css',
      generatedAppConfig: 'design/generated.app-config.ts',
      designDoc: 'design/DESIGN.md',
      lockFile: 'design/lock.json'
    },
    checks: {
      scanHardcodedColors: false,
      scanRawControls: false,
      include: ['app/**/*.vue'],
      allow: []
    },
    ...overrides
  }
}

export function lockedContract(lockedAt = '2026-01-01T00:00:00.000Z'): Contract {
  const contract = makeContract()
  return {
    ...contract,
    lock: createLock(contract.choices, { lockedAt, lockedBy: 'test' })
  }
}
