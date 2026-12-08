import { defineNuxtPlugin, useRuntimeConfig } from '#imports'
import { createPreviewHandler, createPreviewPoster } from './apply-tokens.js'

export default defineNuxtPlugin(() => {
  if (!import.meta.dev) {
    return
  }
  const config = useRuntimeConfig()
  const origin = typeof config.public.spDesignPreviewOrigin === 'string'
    ? config.public.spDesignPreviewOrigin
    : ''
  if (!origin) {
    return
  }

  const preview = createPreviewHandler({
    origin,
    root: document.documentElement,
    document
  })
  const post = createPreviewPoster(window.parent, origin)

  window.addEventListener('message', (event) => {
    if (preview.handle(event) === 'applied') {
      post('sp-design:ready')
    }
  })

  post('sp-design:ready')
})
