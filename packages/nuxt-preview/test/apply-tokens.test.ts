import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyDarkTokens,
  applyTokens,
  createPreviewHandler,
  createPreviewPoster
} from '../src/runtime/apply-tokens.js'

const origin = 'http://127.0.0.1:4317'
const hash = 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3'

function message(
  tokens: Record<string, string>,
  darkTokens: Record<string, string> = {},
  theme?: 'system' | 'light' | 'dark'
) {
  return {
    v: 1,
    type: 'sp-design:apply',
    contractHash: hash,
    tokens,
    darkTokens,
    ...(theme === undefined ? {} : { theme })
  }
}

function fakeMedia(matches: boolean) {
  const listeners = new Set<() => void>()
  const media = {
    matches,
    addEventListener: (_type: 'change', listener: () => void) => {
      listeners.add(listener)
    },
    removeEventListener: (_type: 'change', listener: () => void) => {
      listeners.delete(listener)
    },
    setMatches(next: boolean): void {
      media.matches = next
      for (const listener of listeners) {
        listener()
      }
    },
    listenerCount: () => listeners.size
  }
  return media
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
  function setup(matchMedia?: (query: string) => ReturnType<typeof fakeMedia>) {
    const preview = createPreviewHandler({
      origin,
      root: document.documentElement,
      document,
      matchMedia
    })
    return { preview }
  }

  it('applies a valid apply message', () => {
    const { preview } = setup()
    expect(preview.handle({ origin, data: message({ '--ui-primary': '#16a34a' }) })).toBe('applied')
    expect(document.documentElement.style.getPropertyValue('--ui-primary')).toBe('#16a34a')
    expect(document.querySelector('style[data-sp-design-dark]')?.textContent).toContain('.dark')
  })

  it('ignores another origin', () => {
    const { preview } = setup()
    expect(
      preview.handle({ origin: 'http://evil.example', data: message({ '--ui-primary': 'red' }) })
    ).toBe('ignored')
    expect(document.documentElement.style.getPropertyValue('--ui-primary')).toBe('')
  })

  it('ignores malformed and non-apply messages', () => {
    const { preview } = setup()
    expect(preview.handle({ origin, data: { v: 1, type: 'sp-design:ready' } })).toBe('ignored')
    expect(preview.handle({ origin, data: { v: 1, type: 'sp-design:apply' } })).toBe('ignored')
  })

  it('applies an explicit dark theme, including the dark token values', () => {
    const { preview } = setup()
    preview.handle({
      origin,
      data: message({ '--ui-bg': '#ffffff' }, { '--ui-bg': '#020617' }, 'dark')
    })
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(document.documentElement.style.getPropertyValue('--ui-bg')).toBe('#020617')
  })

  it('removes the dark class and restores light tokens when switching to light', () => {
    const { preview } = setup()
    preview.handle({
      origin,
      data: message({ '--ui-bg': '#ffffff' }, { '--ui-bg': '#020617' }, 'dark')
    })
    preview.handle({
      origin,
      data: message({ '--ui-bg': '#ffffff' }, { '--ui-bg': '#020617' }, 'light')
    })
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe('light')
    expect(document.documentElement.style.getPropertyValue('--ui-bg')).toBe('#ffffff')
  })

  it('leaves the current theme untouched when a message has no theme', () => {
    const { preview } = setup()
    preview.handle({ origin, data: message({}, {}, 'dark') })
    preview.handle({ origin, data: message({ '--ui-primary': '#2563eb' }) })
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('resolves system from the media query', () => {
    const media = fakeMedia(true)
    const { preview } = setup(() => media)
    preview.handle({ origin, data: message({}, {}, 'system') })
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('follows system changes while active', () => {
    const media = fakeMedia(false)
    const { preview } = setup(() => media)
    preview.handle({
      origin,
      data: message({ '--ui-bg': '#ffffff' }, { '--ui-bg': '#020617' }, 'system')
    })
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(document.documentElement.style.getPropertyValue('--ui-bg')).toBe('#ffffff')

    media.setMatches(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--ui-bg')).toBe('#020617')
  })

  it('removes the system listener when another theme is applied', () => {
    const media = fakeMedia(true)
    const { preview } = setup(() => media)
    preview.handle({ origin, data: message({}, {}, 'system') })
    expect(media.listenerCount()).toBe(1)

    preview.handle({ origin, data: message({}, {}, 'light') })
    expect(media.listenerCount()).toBe(0)
  })

  it('removes the system listener on destroy', () => {
    const media = fakeMedia(true)
    const { preview } = setup(() => media)
    preview.handle({ origin, data: message({}, {}, 'system') })
    preview.destroy()
    expect(media.listenerCount()).toBe(0)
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
