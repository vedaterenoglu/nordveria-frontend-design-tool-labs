import { describe, expect, it } from 'vitest'
import { PROTOCOL_VERSION, parseMessage } from '../src/protocol.js'

const hash = 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3'

describe('preview protocol', () => {
  it('accepts a ready message', () => {
    expect(parseMessage({ v: 1, type: 'sp-design:ready' })).toEqual({
      v: 1,
      type: 'sp-design:ready'
    })
  })

  it('accepts an apply message', () => {
    const message = {
      v: PROTOCOL_VERSION,
      type: 'sp-design:apply',
      contractHash: hash,
      tokens: { '--ui-primary': '#16a34a' },
      darkTokens: { '--ui-primary': '#4ade80' }
    }
    expect(parseMessage(message)).toEqual(message)
  })

  it('rejects another protocol version', () => {
    expect(parseMessage({ v: 2, type: 'sp-design:ready' })).toBeUndefined()
  })

  it('rejects an unknown message type', () => {
    expect(parseMessage({ v: 1, type: 'sp-design:evil' })).toBeUndefined()
  })

  it('rejects an apply message without a valid hash', () => {
    expect(
      parseMessage({
        v: 1,
        type: 'sp-design:apply',
        contractHash: 'sha256:abc',
        tokens: {},
        darkTokens: {}
      })
    ).toBeUndefined()
  })

  it('rejects invalid token names or values', () => {
    const base = {
      v: 1,
      type: 'sp-design:apply',
      contractHash: hash,
      darkTokens: {}
    }
    expect(parseMessage({ ...base, tokens: { 'ui-primary': 'red' } })).toBeUndefined()
    expect(parseMessage({ ...base, tokens: { '--ui-primary': 3 } })).toBeUndefined()
  })

  it('rejects arrays and primitives', () => {
    expect(parseMessage([])).toBeUndefined()
    expect(parseMessage('sp-design:ready')).toBeUndefined()
    expect(parseMessage(undefined)).toBeUndefined()
  })
})

describe('preview theme', () => {
  const base = {
    v: 1,
    type: 'sp-design:apply',
    contractHash: 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3',
    tokens: {},
    darkTokens: {}
  }

  it('accepts each supported theme', () => {
    for (const theme of ['system', 'light', 'dark'] as const) {
      expect(parseMessage({ ...base, theme })).toMatchObject({ theme })
    }
  })

  it('keeps messages without a theme compatible', () => {
    expect(parseMessage(base)).toEqual(base)
  })

  it('rejects an unknown or mistyped theme', () => {
    expect(parseMessage({ ...base, theme: 'blue' })).toBeUndefined()
    expect(parseMessage({ ...base, theme: 1 })).toBeUndefined()
    expect(parseMessage({ ...base, theme: null })).toBeUndefined()
  })
})

describe('effects stylesheet', () => {
  const base = {
    v: 1,
    type: 'sp-design:apply',
    contractHash: 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3',
    tokens: {},
    darkTokens: {}
  }

  it('accepts a bounded CSS string', () => {
    const parsed = parseMessage({ ...base, effectsCss: '[data-sp-hover]{color:red}' })
    expect(parsed).toMatchObject({ effectsCss: '[data-sp-hover]{color:red}' })
  })

  it('rejects a non-string or oversized stylesheet', () => {
    expect(parseMessage({ ...base, effectsCss: 1 })).toBeUndefined()
    expect(parseMessage({ ...base, effectsCss: 'x'.repeat(65_537) })).toBeUndefined()
  })
})


describe('components stylesheet', () => {
  const base = {
    v: 1,
    type: 'sp-design:apply',
    contractHash: 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3',
    tokens: {},
    darkTokens: {}
  }

  it('accepts a bounded CSS string', () => {
    const parsed = parseMessage({ ...base, componentsCss: '[data-sp-nav]{color:red}' })
    expect(parsed).toMatchObject({ componentsCss: '[data-sp-nav]{color:red}' })
  })

  it('rejects a non-string or oversized stylesheet', () => {
    expect(parseMessage({ ...base, componentsCss: 1 })).toBeUndefined()
    expect(parseMessage({ ...base, componentsCss: 'x'.repeat(65_537) })).toBeUndefined()
  })
})
