import { parseMessage, type ApplyMessage } from '@sp-labs/design-core'

export type PreviewState = 'waiting' | 'connected' | 'error'

export interface PreviewSenderOptions {
  targetOrigin: string
  source: () => unknown
  post: (message: ApplyMessage) => void
  schedule?: (callback: () => void) => void
  timeoutMs?: number
  onStateChange?: (state: PreviewState) => void
}

export interface PreviewSender {
  state(): PreviewState
  start(): void
  retry(): void
  apply(message: ApplyMessage): void
  handleMessage(event: { source: unknown; origin: string; data: unknown }): void
  destroy(): void
}

export function createPreviewSender(options: PreviewSenderOptions): PreviewSender {
  const timeoutMs = options.timeoutMs ?? 8000
  const schedule =
    options.schedule ??
    ((callback: () => void): void => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(callback)
        return
      }
      setTimeout(callback, 0)
    })

  let state: PreviewState = 'waiting'
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: ApplyMessage | undefined
  let scheduled = false
  let destroyed = false

  function clearTimer(): void {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  function setState(next: PreviewState): void {
    if (state === next) {
      return
    }
    state = next
    options.onStateChange?.(next)
  }

  function armTimeout(): void {
    clearTimer()
    timer = setTimeout(() => {
      if (!destroyed && state !== 'connected') {
        setState('error')
      }
    }, timeoutMs)
  }

  function flush(): void {
    scheduled = false
    if (destroyed || pending === undefined) {
      return
    }
    const message = pending
    pending = undefined
    options.post(message)
  }

  function start(): void {
    destroyed = false
    setState('waiting')
    armTimeout()
  }

  function apply(message: ApplyMessage): void {
    if (destroyed) {
      return
    }
    pending = message
    if (!scheduled) {
      scheduled = true
      schedule(flush)
    }
  }

  function handleMessage(event: { source: unknown; origin: string; data: unknown }): void {
    if (destroyed || event.source !== options.source()) {
      return
    }
    if (event.origin !== options.targetOrigin) {
      return
    }
    const message = parseMessage(event.data)
    if (message?.type === 'sp-design:ready') {
      clearTimer()
      setState('connected')
    }
  }

  return {
    state: () => state,
    start,
    retry: start,
    apply,
    handleMessage,
    destroy: () => {
      destroyed = true
      clearTimer()
    }
  }
}
