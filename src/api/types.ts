export type Role = 'super_admin' | 'editor' | 'moderator'

export type Permission =
  | 'content:write'
  | 'content:delete'
  | 'media:write'
  | 'users:write'
  | 'inquiries:write'
  | 'settings:write'

export interface AdminProfile {
  id: string
  name: string
  email: string
  role: Role
  initials: string
}

export interface AuthSession {
  token: string
  expiresAt: number
  user: AdminProfile
}

/** Returned after a correct password: a code has been sent to the account email. */
export interface AuthChallenge {
  challengeId: string
  email: string
  expiresAt: number
  resendAt: number
  attemptsLeft: number
  /** Where the code was sent, e.g. "SMS to +91•••••01" (live backend). */
  destinationHint?: string
  /** Only present when the console runs without any transport (bundled demo). */
  demoCode?: string
}

export type ContentStatus = 'published' | 'draft' | 'scheduled'
export type ContentSection = 'hero' | 'banner' | 'announcement' | 'featured'

export interface ContentItem {
  id: string
  title: string
  section: ContentSection
  slug: string
  status: ContentStatus
  summary: string
  body: string
  featured: boolean
  publishAt: string | null
  updatedAt: string
  updatedBy: string
  views: number
}

export type MediaKind = 'image' | 'document' | 'video'

export interface MediaAsset {
  id: string
  name: string
  url: string
  kind: MediaKind
  mime: string
  size: number
  alt: string
  dimensions: string | null
  uploadedAt: string
  uploadedBy: string
}

export type SiteUserStatus = 'active' | 'pending' | 'suspended'

export interface SiteUser {
  id: string
  name: string
  email: string
  tier: 'member' | 'contributor' | 'subscriber'
  status: SiteUserStatus
  joinedAt: string
  lastSeen: string
  country: string
}

export type InquiryType = 'contact' | 'booking' | 'partnership'
export type InquiryStatus = 'pending' | 'approved' | 'resolved'

export interface Inquiry {
  id: string
  name: string
  email: string
  phone: string
  type: InquiryType
  subject: string
  message: string
  status: InquiryStatus
  createdAt: string
}

export type IntroAnimationMode = 'enabled' | 'disabled' | 'once'

export interface IntroAnimationSettings {
  mode: IntroAnimationMode
  durationMs: number
  chakraSpin: boolean
  respectReducedMotion: boolean
}

export interface SiteSettings {
  siteTitle: string
  tagline: string
  metaDescription: string
  keywords: string
  contactEmail: string
  maintenanceMode: boolean
  introAnimation: IntroAnimationSettings
  social: {
    instagram: string
    x: string
    youtube: string
    linkedin: string
  }
  updatedAt: string
  updatedBy: string
}

export interface ActivityEntry {
  id: string
  actor: string
  action: string
  target: string
  targetType: 'content' | 'media' | 'user' | 'inquiry' | 'settings' | 'auth' | 'system'
  at: string
  synced: boolean
}

export interface TrafficPoint {
  label: string
  visits: number
  conversions: number
}

export interface DashboardMetrics {
  totalUsers: number
  usersDelta: number
  activeContent: number
  contentDelta: number
  openInquiries: number
  inquiriesDelta: number
  uptimePct: number
  avgResponseMs: number
  traffic: TrafficPoint[]
  engagement: { label: string; desktop: number; mobile: number }[]
  sectionSplit: { name: string; value: number }[]
  recentActivity: ActivityEntry[]
  inquiriesByStatus: Record<InquiryStatus, number>
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface ListQuery {
  page?: number
  pageSize?: number
  search?: string
  status?: string
  sort?: string
}

export interface SyncResult {
  ok: boolean
  at: string
  message: string
}
