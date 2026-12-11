import { useSyncExternalStore } from 'react'
import { notifyMainSite, type WebhookEvent } from '../api/client'
import type { SyncResult } from '../api/types'

export interface SyncState {
  status: 'idle' | 'syncing' | 'ok' | 'error'
  at: string | null
  message: string
}

let state: SyncState = {
  status: 'idle',
  at: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
  message: 'Main site cache is current',
}

const listeners = new Set<() => void>()

const emit = () => {
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const snapshot = () => state

export function useSyncState(): SyncState {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export async function triggerSync(event: WebhookEvent): Promise<SyncResult> {
  state = { ...state, status: 'syncing', message: 'Revalidating main site…' }
  emit()
  const result = await notifyMainSite(event)
  state = {
    status: result.ok ? 'ok' : 'error',
    at: result.at,
    message: result.message,
  }
  emit()
  return result
}
