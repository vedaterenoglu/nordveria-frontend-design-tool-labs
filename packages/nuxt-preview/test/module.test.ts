import { describe, expect, it } from 'vitest'
import { DEFAULT_PREVIEW_ORIGIN, resolveOrigin, shouldRegister } from '../src/module.js'

describe('preview module', () => {
  it('registers only in development', () => {
    expect(shouldRegister(true)).toBe(true)
    expect(shouldRegister(false)).toBe(false)
  })

  it('resolves the dashboard origin', () => {
    expect(resolveOrigin({})).toBe(DEFAULT_PREVIEW_ORIGIN)
    expect(resolveOrigin({ origin: 'http://127.0.0.1:5000' })).toBe('http://127.0.0.1:5000')
  })
})
