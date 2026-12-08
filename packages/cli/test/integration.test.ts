import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'
import { removeProject, tempProject } from './helpers.js'

const execFileAsync = promisify(execFile)
const bin = fileURLToPath(new URL('../dist/bin.js', import.meta.url))
const projects: string[] = []

afterEach(async () => {
  await Promise.all(projects.splice(0).map((dir) => removeProject(dir)))
})

async function execute(args: readonly string[], cwd: string): Promise<{ stdout: string; stderr: string }> {
  const result = await execFileAsync(process.execPath, [bin, ...args], { cwd })
  return { stdout: result.stdout, stderr: result.stderr }
}

describe('built CLI entry point', () => {
  it('prints the version', async () => {
    const dir = await tempProject()
    projects.push(dir)
    const { stdout } = await execute(['--version'], dir)
    expect(stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('initializes a project through the binary', async () => {
    const dir = await tempProject()
    projects.push(dir)
    await execute(['init', '--dir', dir, '--name', 'binary-project'], dir)
    const contract = JSON.parse(
      await fs.readFile(path.join(dir, 'design/contract.json'), 'utf8')
    ) as { project: { name: string } }
    expect(contract.project.name).toBe('binary-project')
  })
})
