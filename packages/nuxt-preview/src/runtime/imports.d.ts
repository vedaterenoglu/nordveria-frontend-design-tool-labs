declare module '#imports' {
  export function defineNuxtPlugin<T>(plugin: T): T
  export function useRuntimeConfig(): { public: Record<string, unknown> }
}

interface ImportMeta {
  readonly dev: boolean
}
