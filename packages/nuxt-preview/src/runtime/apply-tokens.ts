import { parseMessage } from '@sp-labs/design-core'

const DARK_STYLE_ATTRIBUTE = 'data-sp-design-dark'

export interface PreviewHandlerOptions {
  origin: string
  root: HTMLElement
  document: Document
}

export type HandlerResult = 'applied' | 'ignored'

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

export function createPreviewHandler(
  options: PreviewHandlerOptions
): (event: { origin: string; data: unknown }) => HandlerResult {
  const applied = new Set<string>()

  return (event) => {
    if (event.origin !== options.origin) {
      return 'ignored'
    }
    const message = parseMessage(event.data)
    if (message?.type !== 'sp-design:apply') {
      return 'ignored'
    }
    applyTokens(options.root, message.tokens, applied)
    applyDarkTokens(options.document, message.darkTokens)
    return 'applied'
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
