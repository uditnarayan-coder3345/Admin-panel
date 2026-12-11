import type {
  ActivityEntry,
  AdminProfile,
  ContentItem,
  Inquiry,
  InquiryStatus,
  MediaAsset,
  SiteSettings,
  SiteUser,
  TrafficPoint,
} from './types'

const iso = (daysAgo: number, hoursAgo = 0) =>
  new Date(Date.now() - daysAgo * 86_400_000 - hoursAgo * 3_600_000).toISOString()

export const ADMIN_ACCOUNTS: Array<{ email: string; phone: string; password: string; profile: AdminProfile }> = [
  {
    email: 'admin@sudershan.app',
    phone: '+916370610910',
    password: 'sudershan',
    profile: {
      id: 'adm_01',
      name: 'Aarav Mehta',
      email: 'admin@sudershan.app',
      role: 'super_admin',
      initials: 'AM',
    },
  },
  {
    email: 'editor@sudershan.app',
    phone: '+919000000002',
    password: 'sudershan',
    profile: {
      id: 'adm_02',
      name: 'Ishita Rao',
      email: 'editor@sudershan.app',
      role: 'editor',
      initials: 'IR',
    },
  },
  {
    email: 'moderator@sudershan.app',
    phone: '+919000000003',
    password: 'sudershan',
    profile: {
      id: 'adm_03',
      name: 'Kabir Nair',
      email: 'moderator@sudershan.app',
      role: 'moderator',
      initials: 'KN',
    },
  },
]

const seedContent = (): ContentItem[] => [
  {
    id: 'cnt_01',
    title: 'Sudershan — Guardians of the Inner Sky',
    section: 'hero',
    slug: 'home-hero',
    status: 'published',
    summary:
      'Primary hero banner introducing the Sudershan platform: a sanctuary for contemplative practice, ritual craft and modern scholarship.',
    body:
      'The wheel turns, and with it the disciplines it guards. Sudershan gathers teachers, practitioners and students of the contemplative arts into one curated platform — essays, courses, live sessions and a living archive.',
    featured: true,
    publishAt: null,
    updatedAt: iso(0, 3),
    updatedBy: 'Aarav Mehta',
    views: 48_210,
  },
  {
    id: 'cnt_02',
    title: 'Winter Solstice Retreat — Registration Open',
    section: 'announcement',
    slug: 'winter-solstice-2026',
    status: 'scheduled',
    summary: 'Announcement bar promoting the December residential retreat in Rishikesh.',
    body:
      'Five days of silence, study and practice on the banks of the Ganga. Limited to forty participants. Registration opens on the solstice.',
    featured: false,
    publishAt: iso(-12),
    updatedAt: iso(1),
    updatedBy: 'Ishita Rao',
    views: 9_402,
  },
  {
    id: 'cnt_03',
    title: 'Chakra Series — Foundational Course',
    section: 'featured',
    slug: 'chakra-series',
    status: 'published',
    summary: 'Featured card for the seven-part foundational course on the chakra system.',
    body:
      'A structured twelve-week study of the chakra system drawing on Tantric sources, comparative religion and embodied practice.',
    featured: true,
    publishAt: null,
    updatedAt: iso(2, 4),
    updatedBy: 'Ishita Rao',
    views: 21_877,
  },
  {
    id: 'cnt_04',
    title: 'New Essay: On the Discipline of Attention',
    section: 'banner',
    slug: 'discipline-of-attention',
    status: 'draft',
    summary: 'Editorial banner for the long-form essay from the founder.',
    body:
      'Attention is the first offering. Before technique, before lineage, there is the simple, difficult act of arriving.',
    featured: false,
    publishAt: null,
    updatedAt: iso(3, 1),
    updatedBy: 'Aarav Mehta',
    views: 0,
  },
  {
    id: 'cnt_05',
    title: 'Teacher Directory — Spring Intake',
    section: 'featured',
    slug: 'teacher-directory',
    status: 'published',
    summary: 'Promotes the verified teacher directory and its spring intake window.',
    body:
      'Verified teachers can now apply for the spring cohort. Applications are reviewed by the editorial board within ten working days.',
    featured: false,
    publishAt: null,
    updatedAt: iso(5),
    updatedBy: 'Kabir Nair',
    views: 12_644,
  },
  {
    id: 'cnt_06',
    title: 'Diwali Archive Release',
    section: 'banner',
    slug: 'diwali-archive',
    status: 'draft',
    summary: 'Seasonal banner for the archive release of the 1998 Diwali lecture series.',
    body:
      'Six hours of restored audio from the 1998 Diwali lectures, newly transcribed and annotated.',
    featured: false,
    publishAt: iso(-20),
    updatedAt: iso(6),
    updatedBy: 'Ishita Rao',
    views: 0,
  },
  {
    id: 'cnt_07',
    title: 'Scholarship Fund — 2026 Goal',
    section: 'announcement',
    slug: 'scholarship-fund',
    status: 'published',
    summary: 'Announcement of the annual scholarship fund and its progress toward the goal.',
    body:
      'One hundred and twenty students supported last year. This year we aim for two hundred, with full board included.',
    featured: false,
    publishAt: null,
    updatedAt: iso(8),
    updatedBy: 'Aarav Mehta',
    views: 6_318,
  },
  {
    id: 'cnt_08',
    title: 'Homepage Hero — Mobile Variant',
    section: 'hero',
    slug: 'home-hero-mobile',
    status: 'draft',
    summary: 'Compact hero copy tuned for narrow viewports.',
    body: 'A shorter hero statement with the same tonal register for phone-sized screens.',
    featured: false,
    publishAt: null,
    updatedAt: iso(9),
    updatedBy: 'Ishita Rao',
    views: 0,
  },
]

const seedUsers = (): SiteUser[] => {
  const names = [
    'Ananya Iyer',
    'Rohan Kapoor',
    'Meera Krishnan',
    'Devansh Patel',
    'Sara Qureshi',
    'Vikram Sethi',
    'Nadia Fernandes',
    'Arjun Deshmukh',
    'Leela Menon',
    'Omkar Joshi',
    'Priya Chatterjee',
    'Rahul Bhatt',
    'Tara Sinha',
    'Yash Kulkarni',
    'Zoya Ahmed',
    'Nikhil Varma',
  ]
  const tiers: SiteUser['tier'][] = ['member', 'contributor', 'subscriber']
  const statuses: SiteUser['status'][] = ['active', 'active', 'active', 'pending', 'suspended']
  const countries = ['India', 'United Kingdom', 'United States', 'Singapore', 'Germany', 'Canada']
  return names.map((name, i) => ({
    id: `usr_${String(i + 1).padStart(3, '0')}`,
    name,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@mail.com`,
    tier: tiers[i % tiers.length],
    status: statuses[i % statuses.length],
    joinedAt: iso(6 + i * 3),
    lastSeen: iso(i % 5, (i * 7) % 24),
    country: countries[i % countries.length],
  }))
}

const seedInquiries = (): Inquiry[] => {
  const rows: Array<[string, Inquiry['type'], InquiryStatus, string]> = [
    ['Ananya Iyer', 'booking', 'pending', 'Retreat booking — Winter Solstice'],
    ['Rohan Kapoor', 'contact', 'pending', 'Accessibility of the archive recordings'],
    ['Meera Krishnan', 'partnership', 'approved', 'University collaboration proposal'],
    ['Devansh Patel', 'contact', 'resolved', 'Duplicate billing on course purchase'],
    ['Sara Qureshi', 'booking', 'pending', 'Group booking for eight students'],
    ['Vikram Sethi', 'contact', 'resolved', 'Request for transcript of lecture 4'],
    ['Nadia Fernandes', 'partnership', 'pending', 'Translation rights for the essay series'],
    ['Arjun Deshmukh', 'booking', 'approved', 'Teacher directory application'],
    ['Leela Menon', 'contact', 'resolved', 'Password reset on legacy account'],
    ['Priya Chatterjee', 'contact', 'pending', 'Scholarship application follow-up'],
    ['Tara Sinha', 'booking', 'approved', 'Accessible seating request'],
    ['Yash Kulkarni', 'partnership', 'resolved', 'Podcast syndication enquiry'],
  ]
  return rows.map(([name, type, status, subject], i) => ({
    id: `inq_${String(i + 1).padStart(3, '0')}`,
    name,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@mail.com`,
    phone: `+91 9${String(80000 + i * 137).slice(0, 5)} ${String(10000 + i * 231).slice(0, 5)}`,
    type,
    subject,
    message:
      'Thank you for the work you publish. I would like to know more about availability, pricing and the recommended preparation before the next cohort begins.',
    status,
    createdAt: iso(i * 2 + 1, (i * 5) % 24),
  }))
}

const seedMedia = (): MediaAsset[] => [
  {
    id: 'med_01',
    name: 'sudershan-hero-desktop.jpg',
    url: '/media/hero.svg',
    kind: 'image',
    mime: 'image/jpeg',
    size: 1_840_000,
    alt: 'Golden chakra emblem on a dark sandstone wall',
    dimensions: '2400 × 1350',
    uploadedAt: iso(0, 5),
    uploadedBy: 'Aarav Mehta',
  },
  {
    id: 'med_02',
    name: 'winter-solstice-banner.jpg',
    url: '/media/retreat.svg',
    kind: 'image',
    mime: 'image/jpeg',
    size: 2_120_000,
    alt: 'Snow-covered Himalayan ridgeline at dawn',
    dimensions: '2400 × 1200',
    uploadedAt: iso(1, 2),
    uploadedBy: 'Ishita Rao',
  },
  {
    id: 'med_03',
    name: 'founder-portrait.jpg',
    url: '/media/portrait.svg',
    kind: 'image',
    mime: 'image/jpeg',
    size: 860_000,
    alt: 'Portrait of the founder, seated in soft window light',
    dimensions: '1600 × 1600',
    uploadedAt: iso(4),
    uploadedBy: 'Ishita Rao',
  },
  {
    id: 'med_04',
    name: 'chakra-series-cover.jpg',
    url: '/media/chakra-series.svg',
    kind: 'image',
    mime: 'image/jpeg',
    size: 1_120_000,
    alt: 'Night sky over a mountain temple',
    dimensions: '1920 × 1080',
    uploadedAt: iso(7),
    uploadedBy: 'Kabir Nair',
  },
  {
    id: 'med_05',
    name: 'retreat-brochure-2026.pdf',
    url: 'https://example.com/assets/retreat-brochure-2026.pdf',
    kind: 'document',
    mime: 'application/pdf',
    size: 3_450_000,
    alt: 'Winter retreat brochure',
    dimensions: null,
    uploadedAt: iso(9),
    uploadedBy: 'Aarav Mehta',
  },
  {
    id: 'med_06',
    name: 'archive-session-teaser.mp4',
    url: 'https://example.com/assets/archive-session-teaser.mp4',
    kind: 'video',
    mime: 'video/mp4',
    size: 18_900_000,
    alt: 'Teaser clip from the 1998 archive restoration',
    dimensions: '1920 × 1080',
    uploadedAt: iso(12),
    uploadedBy: 'Kabir Nair',
  },
]

const seedSettings = (): SiteSettings => ({
  siteTitle: 'SUDERSHAN — School of Contemplative Arts',
  tagline: 'A sanctuary for practice, scholarship and ritual craft.',
  metaDescription:
    'SUDERSHAN is a curated platform for contemplative study: essays, courses, retreats and a living archive of practice traditions.',
  keywords: 'contemplative practice, chakra system, tantra, meditation, retreats, scholarship',
  contactEmail: 'hello@sudershan.app',
  maintenanceMode: false,
  introAnimation: {
    mode: 'once',
    durationMs: 2400,
    chakraSpin: true,
    respectReducedMotion: true,
  },
  social: {
    instagram: 'https://instagram.com/sudershan',
    x: 'https://x.com/sudershan',
    youtube: 'https://youtube.com/@sudershan',
    linkedin: 'https://linkedin.com/company/sudershan',
  },
  updatedAt: iso(1, 6),
  updatedBy: 'Aarav Mehta',
})

const seedActivity = (): ActivityEntry[] => [
  {
    id: 'act_01',
    actor: 'Ishita Rao',
    action: 'Updated hero banner copy',
    target: 'Sudershan — Guardians of the Inner Sky',
    targetType: 'content',
    at: iso(0, 3),
    synced: true,
  },
  {
    id: 'act_02',
    actor: 'Aarav Mehta',
    action: 'Uploaded asset',
    target: 'sudershan-hero-desktop.jpg',
    targetType: 'media',
    at: iso(0, 5),
    synced: true,
  },
  {
    id: 'act_03',
    actor: 'Kabir Nair',
    action: 'Approved booking inquiry',
    target: 'Arjun Deshmukh — Teacher directory application',
    targetType: 'inquiry',
    at: iso(0, 8),
    synced: true,
  },
  {
    id: 'act_04',
    actor: 'Ishita Rao',
    action: 'Scheduled announcement',
    target: 'Winter Solstice Retreat — Registration Open',
    targetType: 'content',
    at: iso(1),
    synced: true,
  },
  {
    id: 'act_05',
    actor: 'Aarav Mehta',
    action: 'Changed intro animation duration',
    target: '2400 ms · once per session',
    targetType: 'settings',
    at: iso(1, 6),
    synced: true,
  },
  {
    id: 'act_06',
    actor: 'Kabir Nair',
    action: 'Suspended account',
    target: 'Omkar Joshi',
    targetType: 'user',
    at: iso(2, 2),
    synced: false,
  },
]

const seedTraffic = (): TrafficPoint[] => {
  const base = [1820, 2140, 1980, 2460, 3120, 2860, 3410, 3020, 3670, 4120, 3890, 4460, 4210, 4680]
  return base.map((visits, i) => {
    const d = new Date(Date.now() - (base.length - 1 - i) * 86_400_000)
    return {
      label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      visits,
      conversions: Math.round(visits * (0.041 + (i % 4) * 0.004)),
    }
  })
}

export interface MockStore {
  content: ContentItem[]
  users: SiteUser[]
  inquiries: Inquiry[]
  media: MediaAsset[]
  settings: SiteSettings
  activity: ActivityEntry[]
  traffic: TrafficPoint[]
}

const store: MockStore = {
  content: seedContent(),
  users: seedUsers(),
  inquiries: seedInquiries(),
  media: seedMedia(),
  settings: seedSettings(),
  activity: seedActivity(),
  traffic: seedTraffic(),
}

const uid = (prefix: string) =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`

export const mockDb = {
  store,

  nextId: uid,

  logActivity(entry: Omit<ActivityEntry, 'id' | 'at' | 'synced'> & { synced?: boolean }): ActivityEntry {
    const record: ActivityEntry = {
      id: uid('act'),
      at: new Date().toISOString(),
      synced: entry.synced ?? true,
      ...entry,
    }
    store.activity = [record, ...store.activity].slice(0, 40)
    return record
  },

  stats() {
    const users = store.users
    const content = store.content
    const inquiries = store.inquiries
    const openInquiries = inquiries.filter((i) => i.status === 'pending').length
    const byStatus = inquiries.reduce<Record<InquiryStatus, number>>(
      (acc, i) => ({ ...acc, [i.status]: acc[i.status] + 1 }),
      { pending: 0, approved: 0, resolved: 0 },
    )
    const sectionCounts = content.reduce<Record<string, number>>((acc, c) => {
      acc[c.section] = (acc[c.section] ?? 0) + 1
      return acc
    }, {})
    return {
      totalUsers: users.length,
      usersDelta: 12.4,
      activeContent: content.filter((c) => c.status === 'published').length,
      contentDelta: 4.2,
      openInquiries,
      inquiriesDelta: -3.1,
      uptimePct: 99.98,
      avgResponseMs: 184,
      traffic: store.traffic,
      engagement: store.traffic.slice(-10).map((t) => ({
        label: t.label,
        desktop: Math.round(t.visits * 0.58),
        mobile: Math.round(t.visits * 0.42),
      })),
      sectionSplit: Object.entries(sectionCounts).map(([name, value]) => ({ name, value })),
      recentActivity: store.activity.slice(0, 8),
      inquiriesByStatus: byStatus,
    }
  },
}
