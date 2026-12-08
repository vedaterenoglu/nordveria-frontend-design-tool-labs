import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const fixture = path.join(root, 'examples/nuxt-fixture')
const designDir = path.join(fixture, 'design')
const bin = path.join(root, 'packages/cli/dist/bin.js')
const previewFile = path.join(designDir, 'preview.json')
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
  for (const name of readdirSync(designDir)) {
    const file = path.join(designDir, name)
    if (name !== 'preview.json' && statSync(file).isFile()) {
      saved.set(name, readFileSync(file, 'utf8'))
    }
  }
})

test.afterAll(() => {
  for (const name of readdirSync(designDir)) {
    if (name !== 'preview.json' && !saved.has(name)) {
      rmSync(path.join(designDir, name))
    }
  }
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
  const primaryButton = frame.getByRole('button', { name: 'Primary action' })
  const stack = frame.locator('section.stack')
  const html = frame.locator('html')
  const body = frame.locator('body')
  const themeSwitch = page.locator('.preview-bar .theme-switch')

  await expect(themeSwitch).toBeVisible()
  const isLastControl = await page
    .locator('.preview-bar')
    .evaluate((element) => element.lastElementChild?.classList.contains('theme-switch') ?? false)
  expect(isLastControl).toBe(true)

  await page.locator('label:has(input[name="palette"][value="forest-slate"])').click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(22, 163, 74)')

  await themeSwitch.getByRole('button', { name: 'Dark' }).click()
  await expect.poll(async () => html.evaluate((element) => element.classList.contains('dark'))).toBe(true)
  await expect
    .poll(async () => body.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(2, 6, 23)')

  await page.locator('label:has(input[name="palette"][value="harbor-blue"])').click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(96, 165, 250)')
  await expect.poll(async () => html.evaluate((element) => element.classList.contains('dark'))).toBe(true)

  await themeSwitch.getByRole('button', { name: 'Light' }).click()
  await expect.poll(async () => html.evaluate((element) => element.classList.contains('dark'))).toBe(false)
  await expect
    .poll(async () => body.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(255, 255, 255)')
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(37, 99, 235)')

  await page.locator('label:has(input[name="palette"][value="violet"])').click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(124, 58, 237)')

  await themeSwitch.getByRole('button', { name: 'Dark' }).click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(167, 139, 250)')

  await themeSwitch.getByRole('button', { name: 'Light' }).click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(124, 58, 237)')

  await page.locator('label:has(input[name="palette"][value="classic-navy"])').click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(30, 58, 138)')

  await themeSwitch.getByRole('button', { name: 'Dark' }).click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(147, 197, 253)')

  await themeSwitch.getByRole('button', { name: 'Light' }).click()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(30, 58, 138)')

  const surface = frame.locator('main.fixture-main')
  const pointerCard = frame.locator('[data-sp-pointer]')

  await page.locator('label:has(input[name="surface"][value="diagonal-bold"])').click()
  await expect
    .poll(async () => surface.evaluate((element) => getComputedStyle(element).backgroundImage))
    .toContain('linear-gradient')
  const surfaceImage = await surface.evaluate((element) => getComputedStyle(element).backgroundImage)
  expect(surfaceImage).not.toContain('repeating-linear-gradient')

  await page.locator('label:has(input[name="hover"][value="lift"])').click()
  await primaryButton.hover()
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).transform))
    .not.toBe('none')

  await page.locator('label:has(input[name="entrance"][value="fade-up"])').click()
  await expect
    .poll(async () => stack.evaluate((element) => getComputedStyle(element).animationName))
    .toContain('sp-fade-up')

  await page.locator('label:has(input[name="pointer"][value="spotlight"])').click()
  await pointerCard.hover({ position: { x: 20, y: 20 } })
  await expect
    .poll(async () => pointerCard.evaluate((element) => element.style.getPropertyValue('--sp-pointer-x')))
    .not.toBe('')

  const navbar = frame.locator('[data-sp-nav]')
  const navItem = frame.locator('[data-sp-nav-item]').first()

  await page.locator('label:has(input[name="navigation"][value="glass-gradient"])').click()
  await expect
    .poll(async () => navbar.evaluate((element) => getComputedStyle(element).backgroundImage))
    .toContain('linear-gradient')
  await expect
    .poll(async () => navbar.evaluate((element) => getComputedStyle(element).backdropFilter))
    .toContain('blur')
  await expect
    .poll(async () => primaryButton.evaluate((element) => getComputedStyle(element).cursor))
    .toBe('pointer')

  await navItem.hover()
  await expect
    .poll(async () => navItem.evaluate((element) => getComputedStyle(element).transform))
    .not.toBe('none')
  await expect
    .poll(async () => navItem.evaluate((element) => element.style.getPropertyValue('--sp-pointer-x')))
    .not.toBe('')
  await expect
    .poll(async () =>
      navItem.evaluate((element) => getComputedStyle(element, '::after').backgroundImage)
    )
    .toContain('radial-gradient')

  await page.locator('label:has(input[name="typography"][value="editorial-pair"])').click()
  await page.locator('label:has(input[name="palette"][value="plum"])').click()
  await page.waitForTimeout(1200)
  await page.reload()
  await expect(page.getByText('Live preview connected')).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('input[name="typography"][value="editorial-pair"]')).toBeChecked()
  await expect(page.locator('input[name="palette"][value="plum"]')).toBeChecked()

  const external = JSON.parse(readFileSync(path.join(designDir, 'contract.json'), 'utf8')) as Record<string, unknown>
  ;(external.project as Record<string, unknown>).name = 'externally-edited'
  writeFileSync(path.join(designDir, 'contract.json'), `${JSON.stringify(external, null, 2)}\n`)
  await page.locator('label:has(input[name="density"][value="compact"])').click()
  await expect(page.locator('.banner.warning')).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('input[name="density"][value="compact"]')).toBeChecked()
  await page.waitForTimeout(1200)
  const merged = JSON.parse(readFileSync(path.join(designDir, 'contract.json'), 'utf8')) as {
    project: { name: string }
    choices: { density: { id: string } }
  }
  expect(merged.project.name).toBe('externally-edited')
  expect(merged.choices.density.id).toBe('compact')

  const slider = page.locator('input[aria-label="Spacing scale"]')
  await slider.evaluate((element) => {
    const input = element as HTMLInputElement
    input.value = '3'
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await expect
    .poll(async () => stack.evaluate((element) => getComputedStyle(element).rowGap))
    .toBe('20px')

  await page.locator('.lock-bar button.primary').click()
  const confirm = page.locator('.review input[type="checkbox"]')
  if ((await confirm.count()) > 0) {
    await confirm.check()
  }
  await page.locator('.review button.primary').click()
  await expect(page.locator('.banner')).toContainText('Locked', { timeout: 30_000 })
  await expect(page.locator('.receipt')).toContainText('design/generated.css')
  await expect(page.locator('.receipt')).toContainText('design/effects.css')
  await expect(page.locator('.receipt')).toContainText('design/components.css')
  await expect(page.locator('.receipt')).toContainText('Locked at')

  // The lock must survive the autosave debounce window.
  await page.waitForTimeout(1200)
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
