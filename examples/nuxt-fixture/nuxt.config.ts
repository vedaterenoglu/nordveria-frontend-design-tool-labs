export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@sp-labs/design-nuxt-preview'],
  css: ['~/assets/css/main.css'],
  devtools: { enabled: false },
  compatibilityDate: '2026-01-01',
  devServer: { host: '127.0.0.1', port: 4170 },
  spDesignPreview: { origin: 'http://127.0.0.1:4317' }
})
