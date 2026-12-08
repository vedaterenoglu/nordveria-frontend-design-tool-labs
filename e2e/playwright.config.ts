import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

const root = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig({
  testDir: '.',
  timeout: 180_000,
  expect: { timeout: 25_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    channel: 'chrome',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  webServer: [
    {
      command: 'pnpm --dir examples/nuxt-fixture dev',
      cwd: root,
      url: 'http://127.0.0.1:4170',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000
    },
    {
      command:
        'node packages/cli/dist/bin.js design --dir examples/nuxt-fixture --preview http://127.0.0.1:4170 --no-open --port 4317',
      cwd: root,
      url: 'http://127.0.0.1:4317/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000
    }
  ]
})
