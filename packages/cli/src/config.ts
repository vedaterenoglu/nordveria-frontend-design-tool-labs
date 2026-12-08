import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { Contract } from '@sp-labs/design-core'
import { contractSchema, validateContract } from '@sp-labs/design-core'

export const CONTRACT_RELATIVE_PATH = 'design/contract.json'

export interface ContractReadFailure {
  kind: 'missing' | 'invalid'
  message: string
  issues?: { code: string; path: string; message: string }[]
}

export class ContractFileError extends Error {
  readonly failure: ContractReadFailure

  constructor(failure: ContractReadFailure) {
    super(failure.message)
    this.name = 'ContractFileError'
    this.failure = failure
  }
}

export function resolveProjectDir(dir?: string): string {
  return path.resolve(dir ?? process.cwd())
}

export function contractPath(projectDir: string): string {
  return path.join(projectDir, CONTRACT_RELATIVE_PATH)
}

export async function readContractSchema(projectDir: string): Promise<Contract> {
  const file = contractPath(projectDir)
  let raw: string
  try {
    raw = await fs.readFile(file, 'utf8')
  } catch {
    throw new ContractFileError({
      kind: 'missing',
      message: `No contract found at ${CONTRACT_RELATIVE_PATH}. Run "sp-design init" first.`
    })
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new ContractFileError({
      kind: 'invalid',
      message: `${CONTRACT_RELATIVE_PATH} is not valid JSON`
    })
  }

  const result = contractSchema.safeParse(parsed)
  if (!result.success) {
    throw new ContractFileError({
      kind: 'invalid',
      message: `${CONTRACT_RELATIVE_PATH} does not match the contract schema`,
      issues: result.error.issues.map((issue) => ({
        code: 'SCHEMA_INVALID',
        path: issue.path.map(String).join('.'),
        message: issue.message
      }))
    })
  }
  return result.data
}

export async function readContractValidated(projectDir: string): Promise<Contract> {
  const contract = await readContractSchema(projectDir)
  const validation = validateContract(contract)
  if (!validation.ok) {
    throw new ContractFileError({
      kind: 'invalid',
      message: `${CONTRACT_RELATIVE_PATH} is not a valid contract`,
      issues: validation.issues
    })
  }
  return contract
}

export async function writeContract(projectDir: string, contract: Contract): Promise<void> {
  const file = contractPath(projectDir)
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, `${JSON.stringify(contract, null, 2)}\n`, 'utf8')
}

export async function writeJson(file: string, value: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

export function defaultContract(projectName: string): Contract {
  return {
    schemaVersion: 1,
    project: { name: projectName },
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
    }
  }
}
