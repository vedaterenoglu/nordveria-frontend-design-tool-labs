import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const fixture = path.join(root, 'examples/nuxt-fixture')
const designDir = path.join(fixture, 'design')
const bin = path.join(root, 'packages/cli/dist/bin.js')
const previewFile = path.join(designDir, 'preview.json')
const trackedFiles = [
  'contract.json',
  'DESIGN.md',
  'generated.app-config.ts',
  'generated.css',
  'lock.json'
]

const saved = new Map<string, string>()

function runCheck(): { status: number; stderr: string } {
  try {
    execFileSync(process.execPath, [bin, 'check', '--dir', fixture], { stdio: 'pipe' })
    return { status: 0, stderr: '' }
  } catch (error) {
    const failure = error as { status?: number; stderr?: Buffer | string }
    return {
      status: failure.status ?? 1,
      stderr: String(failure.stderr ?? '')
    }
  }
}

test.beforeAll(() => {
  for (const name of trackedFiles) {
    const file = path.join(designDir, name)
    if (existsSync(file)) {
      saved.set(name, readFileSync(file, 'utf8'))
    }
  }
})

test.afterAll(() => {
  for (const [name, content] of saved) {
    writeFileSync(path.join(designDir, name), content)
  }
  if (existsSync(previewFile)) {
    rmSync(previewFile)
  }
})

test('dashboard choices reach the real Nuxt app and the lock stays enforceable', async ({
  page
}) => {
  await page.goto('http://127.0.0.1:4317/')
  await expect(page.getByText('Live preview connected')).toBeVisible({ timeout: 60_000 })

  const frame = page.frameLocator('iframe')
  const html = frame.locator('html')

  await page.locator('label:has(input[name="palette"][value="forest-slate"])').click()
  await expect
    .poll(async () =>
      html.evaluate((element) => element.style.getPropertyValue('--ui-color-primary-600'))
    )
    .toBe('#16a34a')

  await page.locator('label:has(input[name="palette"][value="harbor-blue"])').click()
  await expect
    .poll(async () =>
      html.evaluate((element) => element.style.getPropertyValue('--ui-color-primary-600'))
    )
    .toBe('#2563eb')

  const slider = page.locator('input[aria-label="Spacing scale"]')
  await slider.evaluate((element) => {
    const input = element as HTMLInputElement
    input.value = '3'
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await expect
    .poll(async () => html.evaluate((element) => element.style.getPropertyValue('--sp-space-1')))
    .toBe('5px')

  await page.getByRole('button', { name: /Review changes and re-lock/ }).click()
  await page.locator('.review input[type="checkbox"]').check()
  await page.getByRole('button', { name: 'Re-lock contract' }).click()
  await expect(page.locator('.banner')).toContainText('Locked', { timeout: 30_000 })

  expect(runCheck()).toMatchObject({ status: 0 })

  const cssFile = path.join(designDir, 'generated.css')
  const original = readFileSync(cssFile, 'utf8')
  writeFileSync(cssFile, `${original}/* drift */\n`)

  const drift = runCheck()
  expect(drift.status).toBe(1)
  expect(drift.stderr).toContain('ARTIFACT_DRIFT')

  writeFileSync(cssFile, original)
  expect(runCheck().status).toBe(0)
})
