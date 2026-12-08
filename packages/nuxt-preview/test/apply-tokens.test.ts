import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyDarkTokens,
  applyTokens,
  createPreviewHandler,
  createPreviewPoster
} from '../src/runtime/apply-tokens.js'

const origin = 'http://127.0.0.1:4317'
const hash = 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3'

function message(tokens: Record<string, string>, darkTokens: Record<string, string> = {}) {
  return { v: 1, type: 'sp-design:apply', contractHash: hash, tokens, darkTokens }
}

beforeEach(() => {
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('style')
})

describe('applyTokens', () => {
  it('sets every token as a custom property', () => {
    const applied = new Set<string>()
    applyTokens(document.documentElement, { '--ui-primary': '#16a34a' }, applied)
    expect(document.documentElement.style.getPropertyValue('--ui-primary')).toBe('#16a34a')
    expect([...applied]).toEqual(['--ui-primary'])
  })

  it('removes properties that disappear from the next apply', () => {
    const applied = new Set<string>()
    applyTokens(
      document.documentElement,
      { '--ui-primary': '#16a34a', '--ui-radius': '0.5rem' },
      applied
    )
    applyTokens(document.documentElement, { '--ui-primary': '#2563eb' }, applied)
    expect(document.documentElement.style.getPropertyValue('--ui-primary')).toBe('#2563eb')
    expect(document.documentElement.style.getPropertyValue('--ui-radius')).toBe('')
  })
})

describe('applyDarkTokens', () => {
  it('creates one dark style element and updates it in place', () => {
    applyDarkTokens(document, { '--ui-bg': '#020617' })
    applyDarkTokens(document, { '--ui-bg': '#0b1220' })

    const styles = document.querySelectorAll('style[data-sp-design-dark]')
    expect(styles).toHaveLength(1)
    expect(styles[0]?.textContent).toContain('.dark {')
    expect(styles[0]?.textContent).toContain('--ui-bg: #0b1220;')
    expect(styles[0]?.textContent).not.toContain('#020617')
  })
})

describe('createPreviewHandler', () => {
  function setup(): {
    handle: ReturnType<typeof createPreviewHandler>
  } {
    const handle = createPreviewHandler({
      origin,
      root: document.documentElement,
      document
    })
    return { handle }
  }

  it('applies a valid apply message', () => {
    const { handle } = setup()
    expect(handle({ origin, data: message({ '--ui-primary': '#16a34a' }) })).toBe('applied')
    expect(document.documentElement.style.getPropertyValue('--ui-primary')).toBe('#16a34a')
    expect(document.querySelector('style[data-sp-design-dark]')?.textContent).toContain('.dark')
  })

  it('ignores another origin', () => {
    const { handle } = setup()
    expect(handle({ origin: 'http://evil.example', data: message({ '--ui-primary': 'red' }) })).toBe(
      'ignored'
    )
    expect(document.documentElement.style.getPropertyValue('--ui-primary')).toBe('')
  })

  it('ignores malformed and non-apply messages', () => {
    const { handle } = setup()
    expect(handle({ origin, data: { v: 1, type: 'sp-design:ready' } })).toBe('ignored')
    expect(handle({ origin, data: { v: 1, type: 'sp-design:apply' } })).toBe('ignored')
  })
})

describe('createPreviewPoster', () => {
  it('posts to the configured origin only', () => {
    const sent: { message: unknown; origin: string }[] = []
    const post = createPreviewPoster(
      {
        postMessage: (message, target) => sent.push({ message, origin: target })
      },
      origin
    )
    post('sp-design:ready')
    expect(sent).toEqual([{ message: { v: 1, type: 'sp-design:ready' }, origin }])
  })
})
