export const PROTOCOL_VERSION = 1

export interface HelloMessage {
  v: typeof PROTOCOL_VERSION
  type: 'sp-design:hello'
}

export interface ReadyMessage {
  v: typeof PROTOCOL_VERSION
  type: 'sp-design:ready'
}

export type PreviewTheme = 'system' | 'light' | 'dark'

const PREVIEW_THEMES: readonly PreviewTheme[] = ['system', 'light', 'dark']

export interface ApplyMessage {
  v: typeof PROTOCOL_VERSION
  type: 'sp-design:apply'
  contractHash: string
  tokens: Record<string, string>
  darkTokens: Record<string, string>
  theme?: PreviewTheme
  effectsCss?: string
  componentsCss?: string
}

export type PreviewMessage = HelloMessage | ReadyMessage | ApplyMessage

const CONTRACT_HASH_PATTERN = /^sha256:[0-9a-f]{64}$/
const TOKEN_LIMIT = 512

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTokenMap(value: unknown): value is Record<string, string> {
  if (!isPlainRecord(value)) {
    return false
  }
  const entries = Object.entries(value)
  if (entries.length > TOKEN_LIMIT) {
    return false
  }
  return entries.every(
    ([key, entry]) =>
      /^--[a-z0-9-]+$/.test(key) && typeof entry === 'string' && entry.length <= 200
  )
}

export function parseMessage(data: unknown): PreviewMessage | undefined {
  if (!isPlainRecord(data) || data.v !== PROTOCOL_VERSION) {
    return undefined
  }
  if (data.type === 'sp-design:hello' || data.type === 'sp-design:ready') {
    return { v: PROTOCOL_VERSION, type: data.type }
  }
  if (data.type === 'sp-design:apply') {
    if (typeof data.contractHash !== 'string' || !CONTRACT_HASH_PATTERN.test(data.contractHash)) {
      return undefined
    }
    if (!isTokenMap(data.tokens) || !isTokenMap(data.darkTokens)) {
      return undefined
    }
    if (data.theme !== undefined && !PREVIEW_THEMES.includes(data.theme as PreviewTheme)) {
      return undefined
    }
    if (
      data.effectsCss !== undefined &&
      (typeof data.effectsCss !== 'string' || data.effectsCss.length > 65_536)
    ) {
      return undefined
    }
    if (
      data.componentsCss !== undefined &&
      (typeof data.componentsCss !== 'string' || data.componentsCss.length > 65_536)
    ) {
      return undefined
    }
    return {
      v: PROTOCOL_VERSION,
      type: 'sp-design:apply',
      contractHash: data.contractHash,
      tokens: data.tokens,
      darkTokens: data.darkTokens,
      ...(data.theme === undefined ? {} : { theme: data.theme as PreviewTheme }),
      ...(data.effectsCss === undefined ? {} : { effectsCss: data.effectsCss }),
      ...(data.componentsCss === undefined ? {} : { componentsCss: data.componentsCss })
    }
  }
  return undefined
}
