import { createHash } from 'node:crypto'
import type { Choices } from './schema.js'

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue)
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entryValue]) => entryValue !== undefined)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    return Object.fromEntries(entries.map(([key, entryValue]) => [key, sortValue(entryValue)]))
  }
  return value
}

export function hashContent(content: string): string {
  return `sha256:${createHash('sha256').update(content, 'utf8').digest('hex')}`
}

export function canonicalizeChoices(choices: Choices): string {
  return JSON.stringify(sortValue(choices))
}

export function hashChoices(choices: Choices): string {
  return hashContent(canonicalizeChoices(choices))
}
