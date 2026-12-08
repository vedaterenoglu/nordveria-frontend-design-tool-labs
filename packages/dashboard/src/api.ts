import type { Contract } from '@sp-labs/design-core'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {})
    }
  })
  const text = await response.text()
  const body = text.length > 0 ? (JSON.parse(text) as unknown) : undefined
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Request failed with status ${response.status}`
    throw new ApiError(response.status, message)
  }
  return body as T
}

export interface ContractResponse {
  contract: Contract | null
  etag: string | null
}

export async function fetchContract(): Promise<ContractResponse> {
  const response = await fetch('/api/contract', {
    headers: { accept: 'application/json' }
  })
  if (response.status === 404) {
    return { contract: null, etag: null }
  }
  const text = await response.text()
  const body = text.length > 0 ? (JSON.parse(text) as unknown) : undefined
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Request failed with status ${response.status}`
    throw new ApiError(response.status, message)
  }
  return { contract: body as Contract, etag: response.headers.get('etag') }
}

export async function saveContract(
  contract: Contract,
  etag?: string
): Promise<{ etag: string | null }> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (etag) {
    headers['if-match'] = etag
  }
  const response = await fetch('/api/contract', {
    method: 'POST',
    headers,
    body: JSON.stringify(contract)
  })
  const text = await response.text()
  const body = text.length > 0 ? (JSON.parse(text) as unknown) : undefined
  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'error' in body
        ? String((body as { error: unknown }).error)
        : `Request failed with status ${response.status}`
    throw new ApiError(response.status, message)
  }
  return { etag: response.headers.get('etag') }
}

export interface LockResult {
  hash: string
  lockedAt: string
  artifacts: string[]
}

export async function lockContract(): Promise<LockResult> {
  return request<LockResult>('/api/lock', { method: 'POST' })
}

export async function fetchPreviewUrl(): Promise<string | null> {
  try {
    const response = await request<{ url?: string }>('/api/preview-url')
    return response.url ?? null
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null
    }
    throw error
  }
}
