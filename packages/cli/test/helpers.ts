import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { runCli, type RunContext } from '../src/cli.js'
import { createCapture } from '../src/io.js'

export interface CliRun {
  code: number
  out: string
  err: string
}

export async function tempProject(prefix = 'sp-design-'): Promise<string> {
  return mkdtemp(path.join(tmpdir(), prefix))
}

export async function removeProject(dir: string): Promise<void> {
  await rm(dir, { recursive: true, force: true })
}

export async function run(argv: readonly string[], context: RunContext = {}): Promise<CliRun> {
  const capture = createCapture()
  const code = await runCli(argv, capture.io, context)
  return {
    code,
    out: capture.stdout.join('\n'),
    err: capture.stderr.join('\n')
  }
}
