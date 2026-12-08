import { promises as fs } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { scanProject } from '../src/scan.js'
import type { ContractChecks } from '@sp-labs/design-core'
import { removeProject, tempProject } from './helpers.js'

const projects: string[] = []

async function setup(): Promise<string> {
  const dir = await tempProject()
  projects.push(dir)
  await fs.mkdir(path.join(dir, 'app/components'), { recursive: true })
  await fs.mkdir(path.join(dir, 'design'), { recursive: true })
  await fs.writeFile(
    path.join(dir, 'app/components/Card.vue'),
    '<template>\n  <button style="color:#ff0000">Hi</button>\n  <input />\n</template>\n'
  )
  await fs.writeFile(path.join(dir, 'design/generated.css'), ':root { --x: #ff0000; }\n')
  return dir
}

function checks(overrides: Partial<ContractChecks> = {}): ContractChecks {
  return {
    scanHardcodedColors: false,
    scanRawControls: false,
    include: ['app/**/*.vue'],
    allow: [],
    ...overrides
  }
}

afterEach(async () => {
  await Promise.all(projects.splice(0).map((dir) => removeProject(dir)))
})

describe('source scans', () => {
  it('does nothing when both scans are disabled', async () => {
    const dir = await setup()
    expect(await scanProject(dir, checks())).toEqual([])
  })

  it('finds hardcoded colors in included files', async () => {
    const dir = await setup()
    const issues = await scanProject(dir, checks({ scanHardcodedColors: true }))
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({
      code: 'HARDCODED_COLOR',
      path: 'app/components/Card.vue',
      line: 2
    })
  })

  it('ignores colors inside the design directory', async () => {
    const dir = await setup()
    const issues = await scanProject(dir, checks({ scanHardcodedColors: true }))
    expect(issues.every((issue) => !issue.path.startsWith('design/'))).toBe(true)
  })

  it('finds raw button and input elements', async () => {
    const dir = await setup()
    const issues = await scanProject(dir, checks({ scanRawControls: true }))
    expect(issues.map((issue) => issue.code)).toEqual(['RAW_CONTROL', 'RAW_CONTROL'])
    expect(issues.map((issue) => issue.line)).toEqual([2, 3])
  })

  it('honours the allow list for raw controls', async () => {
    const dir = await setup()
    const issues = await scanProject(
      dir,
      checks({ scanRawControls: true, allow: ['app/components/Card.vue'] })
    )
    expect(issues).toEqual([])
  })
})
