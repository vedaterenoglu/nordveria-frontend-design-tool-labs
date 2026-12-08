import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { Contract, GeneratedFile, GenerationResult } from '@sp-labs/design-core'
import { generateAll } from '@sp-labs/design-core'
import { nuxtUiAdapter } from '@sp-labs/design-adapter-nuxt-ui'
import { VERSION } from './version.js'

export const GENERATOR_ID = `@sp-labs/design-cli@${VERSION}`

export function generateArtifacts(contract: Contract): GenerationResult {
  return generateAll(contract, [nuxtUiAdapter])
}

export async function writeArtifacts(
  projectDir: string,
  files: readonly GeneratedFile[]
): Promise<string[]> {
  const written: string[] = []
  for (const file of files) {
    const absolute = path.join(projectDir, file.path)
    await fs.mkdir(path.dirname(absolute), { recursive: true })
    await fs.writeFile(absolute, file.content, 'utf8')
    written.push(file.path)
  }
  return written
}

export async function readArtifacts(
  projectDir: string,
  files: readonly GeneratedFile[]
): Promise<Record<string, string | undefined>> {
  const contents: Record<string, string | undefined> = {}
  for (const file of files) {
    try {
      contents[file.path] = await fs.readFile(path.join(projectDir, file.path), 'utf8')
    } catch {
      contents[file.path] = undefined
    }
  }
  return contents
}

export interface LockManifest {
  contractHash: string
  generator: string
  builtAt: string
  artifacts: Record<string, string>
}

export function createLockManifest(
  contractHash: string,
  artifacts: Record<string, string>,
  builtAt = new Date().toISOString()
): LockManifest {
  return {
    contractHash,
    generator: GENERATOR_ID,
    builtAt,
    artifacts
  }
}
