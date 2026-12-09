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

beforeEach(() => {
  saveMock.mockReset()
  fetchMock.mockReset()
  lockMock.mockReset()
})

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

describe('merge failure paths', () => {
  it('reports a deleted contract and keeps local changes', async () => {
    saveMock.mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
    fetchMock.mockResolvedValue({ contract: null, etag: null })
    const { store } = createTestStore(makeContract(), '"etag-1"')
    store.choose('density', 'compact')

    await expect(store.flush()).resolves.toBeUndefined()
    expect(store.saveError).toContain('removed on disk')
    expect(store.contract?.choices.density.id).toBe('compact')
  })

  it('reports a failed merge re-fetch without rejecting', async () => {
    saveMock.mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
    fetchMock.mockRejectedValue(new Error('server offline'))
    const { store } = createTestStore(makeContract(), '"etag-1"')
    store.choose('density', 'compact')

    await expect(store.flush()).resolves.toBeUndefined()
    expect(store.saveError).toContain('Could not reload')
    expect(store.contract?.choices.density.id).toBe('compact')
  })

  it('clears the merge error after a later successful save', async () => {
    saveMock
      .mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
      .mockResolvedValue({ etag: '"etag-2"' })
    fetchMock.mockResolvedValue({ contract: null, etag: null })
    const { store } = createTestStore(makeContract(), '"etag-1"')
    store.choose('density', 'compact')
    await store.flush()
    expect(store.saveError).toContain('removed on disk')

    await store.flush()
    expect(store.saveError).toBeNull()
  })
})

describe('late edits during the merged save', () => {
  it('keeps a control changed while the merged save is in flight', async () => {
    const serverContract = makeContract({ project: { name: 'server-copy' } })
    fetchMock.mockResolvedValue({ contract: serverContract, etag: '"server-etag"' })

    let resolveMerged: (() => void) | undefined
    saveMock
      .mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveMerged = () => resolve({ etag: '"merged-etag"' })
          })
      )
      .mockResolvedValue({ etag: '"follow-up-etag"' })

    const { store } = createTestStore(makeContract(), '"stale-etag"')
    store.choose('typography', 'grotesk-pair')
    const pending = store.flush()
    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(2))

    store.choose('density', 'compact')
    resolveMerged?.()
    await pending

    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(3))
    const followUp = saveMock.mock.calls[2]?.[0]
    expect(followUp?.choices.typography.id).toBe('grotesk-pair')
    expect(followUp?.choices.density.id).toBe('compact')
    expect(store.contract?.choices.density.id).toBe('compact')
  })
})


describe('re-edited control during the merged save', () => {
  it('keeps the newer value of an already changed category', async () => {
    const serverContract = makeContract({ project: { name: 'server-copy' } })
    fetchMock.mockResolvedValue({ contract: serverContract, etag: '"server-etag"' })

    let resolveMerged: (() => void) | undefined
    saveMock
      .mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveMerged = () => resolve({ etag: '"merged-etag"' })
          })
      )
      .mockResolvedValue({ etag: '"follow-up-etag"' })

    const { store } = createTestStore(makeContract(), '"stale-etag"')
    store.choose('typography', 'grotesk-pair')
    const pending = store.flush()
    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(2))

    store.choose('typography', 'editorial-pair')
    resolveMerged?.()
    await pending

    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(3))
    expect(store.contract?.choices.typography.id).toBe('editorial-pair')
    expect(saveMock.mock.calls[2]?.[0].choices.typography.id).toBe('editorial-pair')
  })
})


describe('revert during the merged save', () => {
  it('keeps a control reverted to its baseline value', async () => {
    const serverContract = makeContract({ project: { name: 'server-copy' } })
    fetchMock.mockResolvedValue({ contract: serverContract, etag: '"server-etag"' })

    let resolveMerged: (() => void) | undefined
    saveMock
      .mockRejectedValueOnce(new ApiError(412, 'Contract changed on disk'))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveMerged = () => resolve({ etag: '"merged-etag"' })
          })
      )
      .mockResolvedValue({ etag: '"follow-up-etag"' })

    const { store } = createTestStore(makeContract(), '"stale-etag"')
    store.choose('typography', 'grotesk-pair')
    const pending = store.flush()
    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(2))

    store.choose('typography', 'public-sans')
    resolveMerged?.()
    await pending

    await vi.waitFor(() => expect(saveMock).toHaveBeenCalledTimes(3))
    expect(store.contract?.choices.typography.id).toBe('public-sans')
    expect(saveMock.mock.calls[2]?.[0].choices.typography.id).toBe('public-sans')
  })
})
