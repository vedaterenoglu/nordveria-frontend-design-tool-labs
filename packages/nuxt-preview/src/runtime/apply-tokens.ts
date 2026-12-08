import { parseMessage, type PreviewTheme } from '@sp-labs/design-core'

const DARK_STYLE_ATTRIBUTE = 'data-sp-design-dark'

export interface MediaQueryLike {
  matches: boolean
  addEventListener(type: 'change', listener: () => void): void
  removeEventListener(type: 'change', listener: () => void): void
}

export interface PreviewHandlerOptions {
  origin: string
  root: HTMLElement
  document: Document
  matchMedia?: (query: string) => MediaQueryLike
}

export type HandlerResult = 'applied' | 'ignored'

export interface PreviewHandler {
  handle(event: { origin: string; data: unknown }): HandlerResult
  destroy(): void
}

export function resolveTheme(theme: PreviewTheme, prefersDark: boolean): 'light' | 'dark' {
  if (theme === 'system') {
    return prefersDark ? 'dark' : 'light'
  }
  return theme
}

function applyResolvedTheme(root: HTMLElement, resolved: 'light' | 'dark'): void {
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
}

export function applyTokens(
  root: HTMLElement,
  tokens: Record<string, string>,
  applied: Set<string>
): void {
  for (const [name, value] of Object.entries(tokens)) {
    root.style.setProperty(name, value)
    applied.add(name)
  }
  for (const name of [...applied]) {
    if (!(name in tokens)) {
      root.style.removeProperty(name)
      applied.delete(name)
    }
  }
}

const EFFECTS_STYLE_ATTRIBUTE = 'data-sp-design-effects'
const COMPONENTS_STYLE_ATTRIBUTE = 'data-sp-design-components'

export function applyEffectsCss(document: Document, css: string): void {
  let style = document.querySelector<HTMLStyleElement>(`style[${EFFECTS_STYLE_ATTRIBUTE}]`)
  if (css.length === 0) {
    style?.remove()
    return
  }
  if (!style) {
    style = document.createElement('style')
    style.setAttribute(EFFECTS_STYLE_ATTRIBUTE, '')
    document.head.appendChild(style)
  }
  style.textContent = css
}

export function applyComponentsCss(document: Document, css: string): void {
  let style = document.querySelector<HTMLStyleElement>(`style[${COMPONENTS_STYLE_ATTRIBUTE}]`)
  if (css.length === 0) {
    style?.remove()
    return
  }
  if (!style) {
    style = document.createElement('style')
    style.setAttribute(COMPONENTS_STYLE_ATTRIBUTE, '')
    document.head.appendChild(style)
  }
  style.textContent = css
}

export function createPointerTracker(document: Document): () => void {
  const schedule =
    typeof requestAnimationFrame === 'function'
      ? (callback: FrameRequestCallback) => requestAnimationFrame(callback)
      : (callback: FrameRequestCallback) => setTimeout(() => callback(0), 0)
  let frame: number | ReturnType<typeof setTimeout> | undefined
  let target: HTMLElement | null = null
  let x = 0
  let y = 0

  function prefersReducedMotion(): boolean {
    return (
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  }

  function onPointerMove(event: Event): void {
    if (prefersReducedMotion()) {
      return
    }
    const pointer = event as MouseEvent
    const source = pointer.target instanceof Element ? pointer.target : null
    const element = source?.closest<HTMLElement>('[data-sp-pointer], [data-sp-nav]') ?? null
    if (!element) {
      return
    }
    // The navbar spotlight paints inside each item, so track relative to the item.
    target =
      element.matches('[data-sp-nav]')
        ? (source?.closest<HTMLElement>('[data-sp-nav-item]') ?? element)
        : element
    x = pointer.clientX
    y = pointer.clientY
    if (frame !== undefined) {
      return
    }
    frame = schedule(() => {
      frame = undefined
      if (!target) {
        return
      }
      const rect = target.getBoundingClientRect()
      target.style.setProperty('--sp-pointer-x', `${x - rect.left}px`)
      target.style.setProperty('--sp-pointer-y', `${y - rect.top}px`)
    })
  }

  document.addEventListener('pointermove', onPointerMove, { passive: true })

  return () => {
    document.removeEventListener('pointermove', onPointerMove)
    if (frame !== undefined) {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frame as number)
      } else {
        clearTimeout(frame as ReturnType<typeof setTimeout>)
      }
      frame = undefined
    }
  }
}

export function applyDarkTokens(document: Document, darkTokens: Record<string, string>): void {
  let style = document.querySelector<HTMLStyleElement>(`style[${DARK_STYLE_ATTRIBUTE}]`)
  if (!style) {
    style = document.createElement('style')
    style.setAttribute(DARK_STYLE_ATTRIBUTE, '')
    document.head.appendChild(style)
  }
  const body = Object.entries(darkTokens)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n')
  style.textContent = `.dark {\n${body}\n}`
}

export function createPreviewHandler(options: PreviewHandlerOptions): PreviewHandler {
  const applied = new Set<string>()
  let media: MediaQueryLike | undefined
  let listener: (() => void) | undefined
  let currentTheme: PreviewTheme | undefined
  let currentTokens: Record<string, string> | undefined
  let currentDarkTokens: Record<string, string> | undefined
  const stopPointer = createPointerTracker(options.document)

  function clearSystemListener(): void {
    if (media && listener) {
      media.removeEventListener('change', listener)
    }
    media = undefined
    listener = undefined
  }

  function applyCurrentTheme(): void {
    if (currentTheme === undefined || currentTokens === undefined || currentDarkTokens === undefined) {
      return
    }
    const query = '(prefers-color-scheme: dark)'
    const matchMedia =
      options.matchMedia ??
      (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? (value: string) => window.matchMedia(value)
        : undefined)
    const system = matchMedia?.(query)
    const resolved = resolveTheme(currentTheme, system?.matches ?? false)

    applyResolvedTheme(options.root, resolved)

    // Light tokens are written inline, so the dark sheet alone cannot win. Apply the
    // resolved set inline and let the dark values override the light ones.
    const tokens =
      resolved === 'dark'
        ? { ...currentTokens, ...currentDarkTokens }
        : currentTokens
    applyTokens(options.root, tokens, applied)
  }

  function applyTheme(theme: PreviewTheme): void {
    clearSystemListener()
    currentTheme = theme

    applyCurrentTheme()

    if (theme === 'system') {
      const query = '(prefers-color-scheme: dark)'
      const matchMedia =
        options.matchMedia ??
        (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? (value: string) => window.matchMedia(value)
          : undefined)
      const system = matchMedia?.(query)
      if (system) {
        media = system
        listener = applyCurrentTheme
        system.addEventListener('change', applyCurrentTheme)
      }
    }
  }

  return {
    handle(event) {
      if (event.origin !== options.origin) {
        return 'ignored'
      }
      const message = parseMessage(event.data)
      if (message?.type !== 'sp-design:apply') {
        return 'ignored'
      }

      currentTokens = message.tokens
      currentDarkTokens = message.darkTokens
      applyDarkTokens(options.document, message.darkTokens)
      if (message.effectsCss !== undefined) {
        applyEffectsCss(options.document, message.effectsCss)
      }
      if (message.componentsCss !== undefined) {
        applyComponentsCss(options.document, message.componentsCss)
      }

      if (message.theme === undefined) {
        applyTokens(options.root, message.tokens, applied)
      } else {
        applyTheme(message.theme)
      }
      return 'applied'
    },
    destroy() {
      clearSystemListener()
      stopPointer()
      applyEffectsCss(options.document, '')
      applyComponentsCss(options.document, '')
    }
  }
}

export function createPreviewPoster(
  target: { postMessage: (message: unknown, origin: string) => void },
  origin: string
): (type: 'sp-design:ready' | 'sp-design:hello') => void {
  return (type) => {
    target.postMessage({ v: 1, type }, origin)
  }
}
