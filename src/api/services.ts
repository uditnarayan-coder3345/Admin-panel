import { ApiError, isLiveBackend, request, tokenStore } from './client'
import { ADMIN_ACCOUNTS, mockDb } from './mockDb'
import type {
  AdminProfile,
  AuthChallenge,
  AuthSession,
  ContentItem,
  DashboardMetrics,
  Inquiry,
  ListQuery,
  MediaAsset,
  Paginated,
  SiteSettings,
  SiteUser,
} from './types'

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms))

const sleep = <T,>(value: T, ms = 220): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms))

function paginate<T>(rows: T[], query: ListQuery): Paginated<T> {
  const pageSize = query.pageSize ?? 8
  const page = Math.max(1, query.page ?? 1)
  const total = rows.length
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize }
}

const matches = (haystack: string, needle?: string) =>
  !needle || haystack.toLowerCase().includes(needle.trim().toLowerCase())

/* ---------------------------------------------------------------- auth ---- */

const OTP_TTL_MS = 5 * 60_000
const OTP_RESEND_MS = 30_000
const OTP_MAX_ATTEMPTS = 5

const normalizePhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  return digits.length === 10 ? `91${digits}` : digits
}

interface OtpRecord {
  id: string
  email: string
  code: string
  expiresAt: number
  resendAt: number
  attemptsLeft: number
}

/** Demo-mode challenges live here; a live backend keeps them server-side. */
const otpChallenges = new Map<string, OtpRecord>()

const issueChallenge = (email: string): OtpRecord => {
  const record: OtpRecord = {
    id: `otp_${Math.random().toString(36).slice(2, 10)}`,
    email,
    code: String(Math.floor(100_000 + Math.random() * 900_000)),
    expiresAt: Date.now() + OTP_TTL_MS,
    resendAt: Date.now() + OTP_RESEND_MS,
    attemptsLeft: OTP_MAX_ATTEMPTS,
  }
  otpChallenges.set(record.id, record)
  return record
}

const toChallenge = (record: OtpRecord, withDemoCode = false): AuthChallenge => ({
  challengeId: record.id,
  email: record.email,
  destinationHint: 'the address on this account (demo transport)',
  expiresAt: record.expiresAt,
  resendAt: record.resendAt,
  attemptsLeft: record.attemptsLeft,
  ...(withDemoCode ? { demoCode: record.code } : {}),
})

export const authService = {
  /** Step 1 — check the password, then text a one-time code. */
  async startLogin(phone: string, password: string): Promise<AuthChallenge> {
    if (isLiveBackend) {
      return request<AuthChallenge>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ phone, password }),
      })
    }
    await delay(520)
    const account = ADMIN_ACCOUNTS.find(
      (a) => normalizePhone(a.phone) === normalizePhone(phone) && a.password === password,
    )
    if (!account) throw new ApiError('Invalid email or password', 401)
    return toChallenge(issueChallenge(account.profile.email), true)
  },

  /** Step 2 — swap the code for a session. */
  async verifyOtp(challengeId: string, code: string): Promise<AuthSession> {
    if (isLiveBackend) {
      return request<AuthSession>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ challengeId, code }),
      })
    }
    await delay(460)
    const record = otpChallenges.get(challengeId)
    if (!record) throw new ApiError('This code is no longer valid. Sign in again.', 401)
    if (Date.now() > record.expiresAt) {
      otpChallenges.delete(challengeId)
      throw new ApiError('The code expired. Request a new one.', 401)
    }
    if (record.code !== code.trim()) {
      record.attemptsLeft -= 1
      if (record.attemptsLeft <= 0) {
        otpChallenges.delete(challengeId)
        throw new ApiError('Too many incorrect attempts. Sign in again.', 429)
      }
      throw new ApiError(
        `Incorrect code. ${record.attemptsLeft} attempt${record.attemptsLeft === 1 ? '' : 's'} left.`,
        401,
      )
    }
    otpChallenges.delete(challengeId)
    const account = ADMIN_ACCOUNTS.find((a) => a.email === record.email)
    if (!account) throw new ApiError('That account is no longer active.', 401)
    return {
      token: `demo.${btoa(account.profile.email)}.${Date.now().toString(36)}`,
      expiresAt: Date.now() + 8 * 3_600_000,
      user: account.profile,
    }
  },

  async resendOtp(challengeId: string): Promise<AuthChallenge> {
    if (isLiveBackend) {
      return request<AuthChallenge>('/auth/otp/resend', {
        method: 'POST',
        body: JSON.stringify({ challengeId }),
      })
    }
    await delay(380)
    const record = otpChallenges.get(challengeId)
    if (!record) throw new ApiError('This sign-in expired. Start again.', 401)
    if (Date.now() < record.resendAt) throw new ApiError('Wait a moment before requesting another code.', 429)
    otpChallenges.delete(challengeId)
    return toChallenge(issueChallenge(record.email), true)
  },

  async me(): Promise<AdminProfile> {
    if (isLiveBackend) return request<AdminProfile>('/auth/me')
    const raw = tokenStore.get()
    const email = raw ? atob(raw.split('.')[1] ?? '') : ''
    const account = ADMIN_ACCOUNTS.find((a) => a.email === email)
    if (!account) throw new ApiError('Session expired', 401)
    return sleep(account.profile, 80)
  },

  async logout(): Promise<void> {
    tokenStore.clear()
    if (isLiveBackend) await request<void>('/auth/logout', { method: 'POST' }).catch(() => undefined)
  },
}

/* ------------------------------------------------------------- content ---- */

export type ContentDraft = Omit<
  ContentItem,
  'id' | 'updatedAt' | 'updatedBy' | 'views' | 'publishAt'
> & { publishAt?: string | null; views?: number }

export const contentService = {
  async list(query: ListQuery & { section?: string } = {}): Promise<Paginated<ContentItem>> {
    if (isLiveBackend) return request('/content', { query: query as Record<string, string> })
    let rows = [...mockDb.store.content]
    if (query.search) rows = rows.filter((c) => matches(`${c.title} ${c.slug} ${c.summary}`, query.search))
    if (query.status) rows = rows.filter((c) => c.status === query.status)
    if (query.section) rows = rows.filter((c) => c.section === query.section)
    rows.sort((a, b) => (query.sort === 'views' ? b.views - a.views : +new Date(b.updatedAt) - +new Date(a.updatedAt)))
    return sleep(paginate(rows, query))
  },

  async create(draft: ContentDraft, actor: string): Promise<ContentItem> {
    if (isLiveBackend) return request('/content', { method: 'POST', body: JSON.stringify(draft) })
    const item: ContentItem = {
      ...draft,
      id: mockDb.nextId('cnt'),
      publishAt: draft.publishAt ?? null,
      views: draft.views ?? 0,
      updatedAt: new Date().toISOString(),
      updatedBy: actor,
    }
    mockDb.store.content = [item, ...mockDb.store.content]
    mockDb.logActivity({
      actor,
      action: 'Created content block',
      target: item.title,
      targetType: 'content',
      synced: true,
    })
    return sleep(item)
  },

  async update(id: string, patch: Partial<ContentItem>, actor: string): Promise<ContentItem> {
    if (isLiveBackend)
      return request(`/content/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    const current = mockDb.store.content.find((c) => c.id === id)
    if (!current) throw new ApiError('Content not found', 404)
    const next: ContentItem = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
      updatedBy: actor,
    }
    mockDb.store.content = mockDb.store.content.map((c) => (c.id === id ? next : c))
    mockDb.logActivity({
      actor,
      action: patch.status === 'published' ? 'Published content block' : 'Updated content block',
      target: next.title,
      targetType: 'content',
      synced: true,
    })
    return sleep(next)
  },

  async remove(id: string, actor: string): Promise<void> {
    if (isLiveBackend) return request(`/content/${id}`, { method: 'DELETE' })
    const target = mockDb.store.content.find((c) => c.id === id)
    mockDb.store.content = mockDb.store.content.filter((c) => c.id !== id)
    if (target)
      mockDb.logActivity({
        actor,
        action: 'Deleted content block',
        target: target.title,
        targetType: 'content',
        synced: true,
      })
    await delay(180)
  },
}

/* --------------------------------------------------------------- media ---- */

export type MediaDraft = Omit<MediaAsset, 'id' | 'uploadedAt' | 'uploadedBy'>

export const mediaService = {
  async list(query: ListQuery & { kind?: string } = {}): Promise<Paginated<MediaAsset>> {
    if (isLiveBackend) return request('/media', { query: query as Record<string, string> })
    let rows = [...mockDb.store.media]
    if (query.search) rows = rows.filter((m) => matches(`${m.name} ${m.alt}`, query.search))
    if (query.kind) rows = rows.filter((m) => m.kind === query.kind)
    rows.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))
    return sleep(paginate(rows, { ...query, pageSize: query.pageSize ?? 12 }))
  },

  async create(draft: MediaDraft, actor: string): Promise<MediaAsset> {
    if (isLiveBackend) return request('/media', { method: 'POST', body: JSON.stringify(draft) })
    const asset: MediaAsset = {
      ...draft,
      id: mockDb.nextId('med'),
      uploadedAt: new Date().toISOString(),
      uploadedBy: actor,
    }
    mockDb.store.media = [asset, ...mockDb.store.media]
    mockDb.logActivity({
      actor,
      action: 'Uploaded asset',
      target: asset.name,
      targetType: 'media',
      synced: true,
    })
    return sleep(asset)
  },

  async update(id: string, patch: Partial<MediaAsset>, actor: string): Promise<MediaAsset> {
    if (isLiveBackend) return request(`/media/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    const current = mockDb.store.media.find((m) => m.id === id)
    if (!current) throw new ApiError('Asset not found', 404)
    const next = { ...current, ...patch }
    mockDb.store.media = mockDb.store.media.map((m) => (m.id === id ? next : m))
    mockDb.logActivity({
      actor,
      action: 'Edited asset metadata',
      target: next.name,
      targetType: 'media',
      synced: true,
    })
    return sleep(next)
  },

  async remove(id: string, actor: string): Promise<void> {
    if (isLiveBackend) return request(`/media/${id}`, { method: 'DELETE' })
    const target = mockDb.store.media.find((m) => m.id === id)
    mockDb.store.media = mockDb.store.media.filter((m) => m.id !== id)
    if (target)
      mockDb.logActivity({
        actor,
        action: 'Deleted asset',
        target: target.name,
        targetType: 'media',
        synced: true,
      })
    await delay(180)
  },
}

/* --------------------------------------------------------------- users ---- */

export const usersService = {
  async list(query: ListQuery = {}): Promise<Paginated<SiteUser>> {
    if (isLiveBackend) return request('/users', { query: query as Record<string, string> })
    let rows = [...mockDb.store.users]
    if (query.search) rows = rows.filter((u) => matches(`${u.name} ${u.email} ${u.country}`, query.search))
    if (query.status) rows = rows.filter((u) => u.status === query.status)
    rows.sort((a, b) => +new Date(b.joinedAt) - +new Date(a.joinedAt))
    return sleep(paginate(rows, query))
  },

  async update(id: string, patch: Partial<SiteUser>, actor: string): Promise<SiteUser> {
    if (isLiveBackend) return request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    const current = mockDb.store.users.find((u) => u.id === id)
    if (!current) throw new ApiError('User not found', 404)
    const next = { ...current, ...patch }
    mockDb.store.users = mockDb.store.users.map((u) => (u.id === id ? next : u))
    mockDb.logActivity({
      actor,
      action: patch.status ? `Set account ${patch.status}` : 'Updated account',
      target: next.name,
      targetType: 'user',
      synced: true,
    })
    return sleep(next)
  },

  async remove(id: string, actor: string): Promise<void> {
    if (isLiveBackend) return request(`/users/${id}`, { method: 'DELETE' })
    const target = mockDb.store.users.find((u) => u.id === id)
    mockDb.store.users = mockDb.store.users.filter((u) => u.id !== id)
    if (target)
      mockDb.logActivity({
        actor,
        action: 'Removed account',
        target: target.name,
        targetType: 'user',
        synced: true,
      })
    await delay(180)
  },
}

/* ----------------------------------------------------------- inquiries ---- */

export const inquiriesService = {
  async list(query: ListQuery & { type?: string } = {}): Promise<Paginated<Inquiry>> {
    if (isLiveBackend) return request('/inquiries', { query: query as Record<string, string> })
    let rows = [...mockDb.store.inquiries]
    if (query.search) rows = rows.filter((i) => matches(`${i.name} ${i.email} ${i.subject}`, query.search))
    if (query.status) rows = rows.filter((i) => i.status === query.status)
    if (query.type) rows = rows.filter((i) => i.type === query.type)
    rows.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    return sleep(paginate(rows, query))
  },

  async update(id: string, patch: Partial<Inquiry>, actor: string): Promise<Inquiry> {
    if (isLiveBackend)
      return request(`/inquiries/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
    const current = mockDb.store.inquiries.find((i) => i.id === id)
    if (!current) throw new ApiError('Inquiry not found', 404)
    const next = { ...current, ...patch }
    mockDb.store.inquiries = mockDb.store.inquiries.map((i) => (i.id === id ? next : i))
    mockDb.logActivity({
      actor,
      action: patch.status ? `Marked inquiry ${patch.status}` : 'Updated inquiry',
      target: `${next.name} — ${next.subject}`,
      targetType: 'inquiry',
      synced: true,
    })
    return sleep(next)
  },

  async remove(id: string, actor: string): Promise<void> {
    if (isLiveBackend) return request(`/inquiries/${id}`, { method: 'DELETE' })
    const target = mockDb.store.inquiries.find((i) => i.id === id)
    mockDb.store.inquiries = mockDb.store.inquiries.filter((i) => i.id !== id)
    if (target)
      mockDb.logActivity({
        actor,
        action: 'Deleted inquiry',
        target: `${target.name} — ${target.subject}`,
        targetType: 'inquiry',
        synced: true,
      })
    await delay(180)
  },
}

/* ------------------------------------------------------------ settings ---- */

export const settingsService = {
  async get(): Promise<SiteSettings> {
    if (isLiveBackend) return request('/settings')
    return sleep(mockDb.store.settings, 120)
  },

  async save(patch: Partial<SiteSettings>, actor: string): Promise<SiteSettings> {
    if (isLiveBackend) return request('/settings', { method: 'PUT', body: JSON.stringify(patch) })
    const next: SiteSettings = {
      ...mockDb.store.settings,
      ...patch,
      updatedAt: new Date().toISOString(),
      updatedBy: actor,
    }
    mockDb.store.settings = next
    mockDb.logActivity({
      actor,
      action: 'Saved site settings',
      target: 'Global configuration',
      targetType: 'settings',
      synced: true,
    })
    return sleep(next)
  },
}

/* ----------------------------------------------------------- dashboard ---- */

export const dashboardService = {
  async metrics(): Promise<DashboardMetrics> {
    if (isLiveBackend) return request('/dashboard/metrics')
    return sleep(mockDb.stats(), 180)
  },
}
