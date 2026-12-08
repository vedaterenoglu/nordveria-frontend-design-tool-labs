import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@sp-labs/design-core': fileURLToPath(new URL('../core/src/index.ts', import.meta.url)),
      '@sp-labs/design-adapter-nuxt-ui': fileURLToPath(
        new URL('../adapter-nuxt-ui/src/index.ts', import.meta.url)
      )
    }
  },
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'jsdom'
  }
})
