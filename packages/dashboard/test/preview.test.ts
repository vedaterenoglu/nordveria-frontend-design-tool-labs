import { describe, expect, it, vi } from 'vitest'
import type { ApplyMessage } from '@sp-labs/design-core'
import { createPreviewSender } from '../src/preview/bridge'

const targetOrigin = 'http://localhost:4170'
const hash = 'sha256:58be5f0441cd81efee24e0071cded343f4a4bc0ccbdbccbb6ac814c62eb06cd3'

function message(primary: string): ApplyMessage {
  return {
    v: 1,
    type: 'sp-design:apply',
    contractHash: hash,
    tokens: { '--ui-primary': primary },
    darkTokens: { '--ui-primary': primary }
  }
}

function makeSender(options: { schedule?: (callback: () => void) => void } = {}): {
  sender: ReturnType<typeof createPreviewSender>
  posted: ApplyMessage[]
  ready: () => void
  fakeWindow: object
  changes: string[]
} {
  const posted: ApplyMessage[] = []
  const changes: string[] = []
  const fakeWindow = {}
  const sender = createPreviewSender({
    targetOrigin,
    source: () => fakeWindow,
    post: (payload) => posted.push(payload),
    schedule: options.schedule,
    timeoutMs: 1000,
    onStateChange: (state) => changes.push(state)
  })
  return {
    sender,
    posted,
    fakeWindow,
    changes,
    ready: () =>
      sender.handleMessage({ source: fakeWindow, origin: targetOrigin, data: { v: 1, type: 'sp-design:ready' } })
  }
}

describe('preview sender', () => {
  it('collapses rapid updates into one post per frame', () => {
    const callbacks: (() => void)[] = []
    const { sender, posted } = makeSender({ schedule: (callback) => callbacks.push(callback) })

    sender.apply(message('#111111'))
    sender.apply(message('#222222'))
    expect(posted).toHaveLength(0)
    expect(callbacks).toHaveLength(1)

    callbacks[0]?.()
    expect(posted).toHaveLength(1)
    expect(posted[0]?.tokens['--ui-primary']).toBe('#222222')
  })

  it('ignores ready messages from another window', () => {
    const { sender, changes } = makeSender()
    sender.start()
    sender.handleMessage({
      source: {},
      origin: targetOrigin,
      data: { v: 1, type: 'sp-design:ready' }
    })
    expect(sender.state()).toBe('waiting')
    expect(changes).toEqual([])
  })

  it('ignores ready messages from another origin', () => {
    const { sender, fakeWindow } = makeSender()
    sender.start()
    sender.handleMessage({
      source: fakeWindow,
      origin: 'http://evil.example',
      data: { v: 1, type: 'sp-design:ready' }
    })
    expect(sender.state()).toBe('waiting')
  })

  it('connects on a valid ready message', () => {
    const { sender, ready } = makeSender()
    sender.start()
    ready()
    expect(sender.state()).toBe('connected')
  })

  it('reports an error when the bridge never answers', () => {
    vi.useFakeTimers()
    try {
      const { sender } = makeSender()
      sender.start()
      vi.advanceTimersByTime(1001)
      expect(sender.state()).toBe('error')
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops sending after destroy', () => {
    const callbacks: (() => void)[] = []
    const { sender, posted } = makeSender({ schedule: (callback) => callbacks.push(callback) })
    sender.apply(message('#111111'))
    sender.destroy()
    callbacks[0]?.()
    expect(posted).toHaveLength(0)
  })
})
