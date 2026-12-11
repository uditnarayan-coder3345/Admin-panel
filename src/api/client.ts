import type { SyncResult } from './types'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
export const MAIN_SITE_WEBHOOK_URL = (import.meta.env.VITE_MAIN_SITE_WEBHOOK_URL ?? '').replace(
  /\/$/,
  '',
)
export const MAIN_SITE_URL = (import.meta.env.VITE_SITE_URL ?? 'https://sudershan.app').replace(
  /\/$/,
  '',
)

/**
 * When VITE_API_BASE_URL is absent the console runs against the in-memory
 * service in src/api/mockDb.ts, so every flow works before the backend exists.
 */
export const isLiveBackend = API_BASE_URL.length > 0

const TOKEN_KEY = 'sudershan.admin.token'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const tokenStore = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)
  },
  set(token: string, persistent: boolean) {
    const target = persistent ? localStorage : sessionStorage
    const other = persistent ? sessionStorage : localStorage
    target.setItem(TOKEN_KEY, token)
    other.removeItem(TOKEN_KEY)
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
  },
}

const DEFAULT_HEADERS: Record<string, string> = { 'Content-Type': 'application/json' }

export async function request<T>(
  path: string,
  init: RequestInit & { query?: Record<string, string | number | undefined> } = {},
): Promise<T> {
  if (!isLiveBackend) {
    throw new ApiError('Live backend not configured', 501)
  }

  const { query, ...rest } = init
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
    }
  }

  const token = tokenStore.get()
  const headers = new Headers({ ...DEFAULT_HEADERS, ...(rest.headers as Record<string, string>) })
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(url.toString(), { ...rest, headers })
  } catch {
    throw new ApiError('Network request failed', 0)
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const data = await response.json() as { error?: string; message?: string }
      message = data.message || data.error || message
    } catch {
      // Keep the status-based fallback when the server has no JSON body.
    }
    if (response.status === 401) tokenStore.clear()
    throw new ApiError(
      response.status === 401 && message === `Request failed (${response.status})`
        ? 'Session expired'
        : message,
      response.status,
    )
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export type WebhookEvent =
  | { type: 'content.updated'; id: string; status?: string }
  | { type: 'content.deleted'; id: string }
  | { type: 'media.updated'; id: string }
  | { type: 'settings.updated' }
  | { type: 'users.updated'; id: string }
  | { type: 'inquiries.updated'; id: string }

/**
 * Notifies the public site to revalidate its cache. In demo mode the call is
 * simulated so the UI can show the sync result end to end.
 */
export async function notifyMainSite(event: WebhookEvent): Promise<SyncResult> {
  const at = new Date().toISOString()

  if (!MAIN_SITE_WEBHOOK_URL) {
    return { ok: true, at, message: `Revalidation simulated for ${event.type}` }
  }

  try {
    const response = await fetch(MAIN_SITE_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(import.meta.env.VITE_WEBHOOK_SECRET
          ? { 'x-sudershan-secret': import.meta.env.VITE_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify({ event: event.type, payload: event, at }),
    })
    if (!response.ok) {
      return { ok: false, at, message: `Webhook rejected (${response.status})` }
    }
    return { ok: true, at, message: 'Main site revalidated' }
  } catch {
    return { ok: false, at, message: 'Webhook unreachable — change saved locally' }
  }
}
