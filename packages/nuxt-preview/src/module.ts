import { addPlugin, createResolver, defineNuxtModule } from '@nuxt/kit'
import type { NuxtModule } from '@nuxt/schema'

export interface PreviewModuleOptions {
  origin?: string
}

export const DEFAULT_PREVIEW_ORIGIN = 'http://127.0.0.1:4317'

export function shouldRegister(dev: boolean): boolean {
  return dev
}

export function resolveOrigin(options: PreviewModuleOptions = {}): string {
  return options.origin ?? process.env.SP_DESIGN_PREVIEW_ORIGIN ?? DEFAULT_PREVIEW_ORIGIN
}

const previewModule: NuxtModule<PreviewModuleOptions> = defineNuxtModule<PreviewModuleOptions>({
  meta: {
    name: '@sp-labs/design-nuxt-preview',
    configKey: 'spDesignPreview'
  },
  defaults: {
    origin: DEFAULT_PREVIEW_ORIGIN
  },
  setup(options, nuxt) {
    if (!shouldRegister(nuxt.options.dev)) {
      return
    }

    const { resolve } = createResolver(import.meta.url)
    const publicConfig = nuxt.options.runtimeConfig.public as Record<string, unknown>
    publicConfig.spDesignPreviewOrigin = resolveOrigin(options)

    addPlugin({
      src: resolve('./runtime/plugin.client'),
      mode: 'client'
    })
  }
})

export default previewModule
