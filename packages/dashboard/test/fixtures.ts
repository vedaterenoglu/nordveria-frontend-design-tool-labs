import type { Contract } from '@sp-labs/design-core'
import { createLock } from '@sp-labs/design-core'

export function makeContract(overrides: Partial<Contract> = {}): Contract {
  return {
    schemaVersion: 1,
    project: { name: 'dashboard-test' },
    choices: {
      palette: { id: 'forest-slate' },
      typography: { id: 'public-sans' },
      spacing: { id: 'four-point-comfortable', step: 1 },
      density: { id: 'regular' },
      radius: { id: 'soft', step: 1 },
      motion: { id: 'subtle' },
      shell: { id: 'centered' }
    },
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

export function lockedContract(overrides: Partial<Contract> = {}): Contract {
  const contract = makeContract(overrides)
  return {
    ...contract,
    lock: createLock(contract.choices, {
      lockedAt: '2026-01-01T00:00:00.000Z',
      lockedBy: 'test'
    })
  }
}
