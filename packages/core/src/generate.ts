import type { Contract } from './schema.js'
import { DesignContractError } from './errors.js'
import { hashContent } from './hash.js'
import { validateContract } from './validate.js'

export interface GeneratedFile {
  path: string
  content: string
}

export interface Adapter {
  readonly id: string
  generateCss(contract: Contract): GeneratedFile
  generateAppConfig(contract: Contract): GeneratedFile
  generateDesignDoc(contract: Contract): GeneratedFile
  generateEffectsCss?(contract: Contract): GeneratedFile | undefined
  generateEffectsJs?(contract: Contract): GeneratedFile | undefined
  generateComponentsCss?(contract: Contract): GeneratedFile | undefined
}

export interface GenerationResult {
  files: GeneratedFile[]
  artifactHashes: Record<string, string>
  contractHash: string
}

export function normalizeContent(content: string): string {
  const withoutCarriageReturns = content.replace(/\r\n/g, '\n')
  const withoutTrailingWhitespace = withoutCarriageReturns
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
  return `${withoutTrailingWhitespace.replace(/\n+$/, '')}\n`
}

function assertRelativePath(path: string): void {
  if (path.startsWith('/') || path.split('/').includes('..')) {
    throw new Error(`adapter produced an unsafe path: ${path}`)
  }
}

export function generateAll(
  contract: Contract,
  adapters: readonly Adapter[]
): GenerationResult {
  const validation = validateContract(contract)
  if (!validation.ok) {
    const summary = validation.issues
      .map((issue) => `${issue.code} at ${issue.path}: ${issue.message}`)
      .join('; ')
    throw new Error(`contract is invalid: ${summary}`)
  }

  if (!contract.lock) {
    throw new DesignContractError(
      'CONTRACT_NOT_LOCKED',
      'lock',
      'the contract must be locked before generation'
    )
  }

  const files: GeneratedFile[] = []
  for (const adapter of adapters) {
    files.push(
      adapter.generateCss(contract),
      adapter.generateAppConfig(contract),
      adapter.generateDesignDoc(contract)
    )
    const effectsCss = adapter.generateEffectsCss?.(contract)
    if (effectsCss) {
      files.push(effectsCss)
    }
    const effectsJs = adapter.generateEffectsJs?.(contract)
    if (effectsJs) {
      files.push(effectsJs)
    }
    const componentsCss = adapter.generateComponentsCss?.(contract)
    if (componentsCss) {
      files.push(componentsCss)
    }
  }

  const normalized = files
    .map((file) => {
      assertRelativePath(file.path)
      return { path: file.path, content: normalizeContent(file.content) }
    })
    .sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0))

  const seen = new Set<string>()
  for (const file of normalized) {
    if (seen.has(file.path)) {
      throw new Error(`duplicate generated path: ${file.path}`)
    }
    seen.add(file.path)
  }

  const artifactHashes: Record<string, string> = {}
  for (const file of normalized) {
    artifactHashes[file.path] = hashContent(file.content)
  }

  return {
    files: normalized,
    artifactHashes,
    contractHash: contract.lock.hash
  }
}
