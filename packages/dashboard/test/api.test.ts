import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchContract, saveContract } from '../src/api'
import { makeContract } from './fixtures'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('contract API revisions', () => {
  it('reads the contract and its ETag', async () => {
    const contract = makeContract()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(contract), {
        status: 200,
        headers: { etag: '"etag-1"' }
      }))
    )
    const result = await fetchContract()
    expect(result.etag).toBe('"etag-1"')
    expect(result.contract?.project.name).toBe('dashboard-test')
  })

  it('returns a null contract on 404', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    expect(await fetchContract()).toEqual({ contract: null, etag: null })
  })

  it('sends If-Match and returns the new ETag', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void input
      void init
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { etag: '"etag-2"' }
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await saveContract(makeContract(), '"etag-1"')
    expect(result.etag).toBe('"etag-2"')
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(init.headers).toMatchObject({ 'if-match': '"etag-1"' })
  })
})
