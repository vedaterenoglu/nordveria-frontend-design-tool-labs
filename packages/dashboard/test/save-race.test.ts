import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Contract } from '@sp-labs/design-core'
import { makeContract } from './fixtures'
import { createTestStore } from './store.js'

vi.mock('../src/api', () => {
  class ApiError extends Error {
    readonly status: number
    constructor(status: number, message: string) {
      super(message)
      this.status = status
      this.name = 'ApiError'
    }
  }
  return {
    ApiError,
    saveContract: vi.fn(),
    fetchContract: vi.fn(),
    lockContract: vi.fn(),
    fetchPreviewUrl: vi.fn()
  }
})

import { ApiError, fetchContract, lockContract, saveContract } from '../src/api'

const saveMock = vi.mocked(saveContract)
const fetchMock = vi.mocked(fetchContract)
const lockMock = vi.mocked(lockContract)

interface PendingSave {
  payload: Contract
  resolve: () => void
}

function queueSaves(): PendingSave[] {
  const pending: PendingSave[] = []
  saveMock.mockImplementation(
    (payload: Contract) =>
      new Promise((resolve) => {
        pending.push({
          payload,
          resolve: () => resolve({ etag: '"etag-next"' })
        })
      })
  )
  return pending
}

describe('save queue', () => {
  beforeEach(() => {
    saveMock.mockReset()
    fetchMock.mockReset()
  })

  it('saves a change made while a save is in flight', async () => {
    const pending = queueSaves()
    const { store } = createTestStore(makeContract(), '"etag-1"')

    store.choose('typography', 'grotesk-pair')
    const first = store.flush()
    expect(pending).toHaveLength(1)
    expect(pending[0]?.payload.choices.typography.id).toBe('grotesk-pair')

    store.choose('palette', 'violet')
    await store.flush()

    pending[0]?.resolve()
    await first
    await vi.waitFor(() => expect(pending).toHaveLength(2))

    expect(pending[1]?.payload.choices.typography.id).toBe('grotesk-pair')
    expect(pending[1]?.payload.choices.palette.id).toBe('violet')

    pending[1]?.resolve()
    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(2))
  })

  it('does not drop the palette when it is the change made during a save', async () => {
    const pending = queueSaves()
    const { store } = createTestStore(makeContract(), '"etag-1"')

    store.choose('density', 'compact')
    const first = store.flush()
    store.choose('palette', 'plum')
    await store.flush()
    pending[0]?.resolve()
    await first
    await vi.waitFor(() => expect(pending).toHaveLength(2))
    expect(pending[1]?.payload.choices.palette.id).toBe('plum')
    expect(pending[1]?.payload.choices.density.id).toBe('compact')
    pending[1]?.resolve()
  })
})


describe('conflict handling', () => {
  it('merges local changes when the server returns 412', async () => {
    const serverContract = makeContract({ project: { name: 'server-copy' } })
    fetchMock.mockResolvedValue({ contract: serverContract, etag: '"server-etag"' })
    saveMock
      .mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
      .mockResolvedValue({ etag: '"merged-etag"' })

    const { store } = createTestStore(makeContract({ project: { name: 'local-copy' } }), '"stale-etag"')
    store.choose('density', 'compact')
    await store.flush()

    expect(store.conflict).toContain('changed on disk')
    const mergedPayload = saveMock.mock.calls
      .map((call) => call[0])
      .find((payload) => payload.project.name === 'server-copy')
    expect(mergedPayload?.choices.density.id).toBe('compact')
  })
})


describe('lock safety', () => {
  it('refuses to lock when the pre-lock save failed', async () => {
    saveMock.mockRejectedValueOnce(new ApiError(500, 'save failed'))
    lockMock.mockResolvedValue({ hash: 'sha256:lock', lockedAt: 'now', artifacts: [] })
    const { store } = createTestStore(makeContract(), '"etag-1"')
    store.choose('density', 'compact')

    await expect(store.lock()).rejects.toThrow('save failed')
    expect(lockMock).not.toHaveBeenCalled()
  })
})
