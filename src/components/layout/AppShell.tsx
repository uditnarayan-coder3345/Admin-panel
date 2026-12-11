import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  ChevronDown,
  FileText,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { ChakraEmblem } from '../brand/ChakraEmblem'
import { useAuth } from '../../auth/AuthContext'
import { inquiriesService } from '../../api/services'
import { cn, formatRelative } from '../../lib/utils'
import { useSyncState } from '../../lib/syncStore'
import { ROLE_LABEL } from '../../lib/permissions'
import { MAIN_SITE_URL } from '../../api/client'

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/content', label: 'Content', icon: FileText },
  { to: '/media', label: 'Media library', icon: Images },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/inquiries', label: 'Inquiries', icon: Inbox },
  { to: '/settings', label: 'Settings', icon: Settings2 },
]

function SyncBadge() {
  const sync = useSyncState()
  const tone =
    sync.status === 'error'
      ? 'bg-rose-400'
      : sync.status === 'syncing'
        ? 'animate-pulse bg-gold-300'
        : 'bg-emerald-400'
  return (
    <div
      className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 md:flex"
      title={sync.message}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', tone)} />
      <span className="text-[11px] text-white/55">
        {sync.status === 'syncing'
          ? 'Syncing'
          : sync.status === 'error'
            ? 'Sync failed'
            : sync.at
              ? `Synced ${formatRelative(sync.at)}`
              : 'Live'}
      </span>
      {sync.status === 'syncing' && <RefreshCw className="h-3 w-3 animate-spin text-gold-300" />}
    </div>
  )
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-3', compact && 'gap-2.5')}>
      <ChakraEmblem className={cn('h-9 w-9', compact && 'h-8 w-8')} />
      <div className="leading-none">
        <p className="font-display text-[15px] tracking-[0.26em] text-white">SUDERSHAN</p>
        <p className="mt-[5px] text-[10px] font-medium uppercase tracking-[0.34em] text-gold-300/60">
          Admin Console
        </p>
      </div>
    </div>
  )
}

function NavItems({ pending, onNavigate }: { pending: number; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Console navigation">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
              isActive
                ? 'bg-gold-300/[0.09] text-white'
                : 'text-white/50 hover:bg-white/[0.04] hover:text-white/85',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  'absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-gold-300 transition-opacity',
                  isActive ? 'opacity-100' : 'opacity-0',
                )}
              />
              <Icon
                className={cn(
                  'h-4 w-4 transition-colors',
                  isActive ? 'text-gold-300' : 'text-white/35 group-hover:text-white/70',
                )}
              />
              <span className="flex-1">{label}</span>
              {label === 'Inquiries' && pending > 0 && (
                <span className="rounded-full bg-gold-300 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-obsidian-950">
                  {pending}
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export function AppShell() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const { data: pendingData } = useQuery({
    queryKey: ['inquiries', 'pending-count'],
    queryFn: () => inquiriesService.list({ status: 'pending', pageSize: 1 }),
  })
  const pending = pendingData?.total ?? 0

  const active = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))

  useEffect(() => {
    setDrawerOpen(false)
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.title = `${active?.label ?? 'Console'} · SUDERSHAN Admin`
  }, [active?.label])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setDrawerOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const onSignOut = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="relative z-10 min-h-screen">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-white/[0.07] bg-obsidian-950/70 backdrop-blur-xl lg:flex">
        <div className="px-5 pb-5 pt-6">
          <BrandMark />
        </div>
        <div className="hairline mx-5" />
        <NavItems pending={pending} />
        <div className="space-y-3 px-3 pb-4">
          <a
            href={MAIN_SITE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 text-xs text-white/55 transition hover:border-gold-300/30 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <ArrowUpRight className="h-3.5 w-3.5 text-gold-300/70" />
              View main site
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
          </a>
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex w-full items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-300/30 bg-gold-300/10 text-[11px] font-semibold text-gold-200">
                {user?.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-white">{user?.name}</span>
                <span className="block text-[10px] uppercase tracking-[0.14em] text-white/35">
                  {user ? ROLE_LABEL[user.role] : ''}
                </span>
              </span>
              <ChevronDown className={cn('h-3.5 w-3.5 text-white/30 transition', menuOpen && 'rotate-180')} />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute bottom-full left-0 mb-2 w-full overflow-hidden rounded-xl border border-white/10 bg-obsidian-850 shadow-panel"
              >
                <div className="border-b border-white/[0.06] px-3 py-2.5">
                  <p className="truncate text-[11px] text-white/45">{user?.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={onSignOut}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-white/70 transition hover:bg-white/5 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* mobile drawer */}
      <div
        className={cn(
          'fixed inset-0 z-50 overflow-hidden lg:hidden',
          drawerOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!drawerOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-obsidian-950/75 backdrop-blur-sm transition-opacity duration-200',
            drawerOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          className={cn(
            'absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-white/10 bg-obsidian-900 transition-transform duration-300 ease-out',
            drawerOpen ? 'translate-x-0' : '-translate-x-full',
          )}
          aria-label="Console navigation drawer"
        >
          <div className="flex items-center justify-between px-5 pb-5 pt-6">
            <BrandMark compact />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-white/40 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="hairline mx-5" />
          <NavItems pending={pending} onNavigate={() => setDrawerOpen(false)} />
          <div className="space-y-3 px-4 pb-6">
            <a
              href={MAIN_SITE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-xs text-white/50 hover:text-white"
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> View main site
            </a>
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-2 text-xs text-white/50 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </aside>
      </div>

      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-obsidian-950/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-white/10 p-2 text-white/60 transition hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/30 sm:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-300/60" />
              Console
              <span className="text-white/15">/</span>
              <span className="text-white/70">{active?.label ?? 'Not found'}</span>
            </div>
            <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
              <SyncBadge />
              <a
                href={MAIN_SITE_URL}
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-white/50 transition hover:bg-white/5 hover:text-white sm:flex"
              >
                Main site <ArrowUpRight className="h-3 w-3" />
              </a>
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full border border-gold-300/30 bg-gold-300/10 text-[11px] font-semibold text-gold-200"
                title={user ? `${user.name} · ${ROLE_LABEL[user.role]}` : undefined}
              >
                {user?.initials}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <footer className="mx-auto w-full max-w-[1500px] px-4 pb-6 sm:px-6 lg:px-8">
          <div className="hairline mb-4" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/25">
            <p>SUDERSHAN Admin Console · v1.0</p>
            <p>
              {user ? ROLE_LABEL[user.role] : 'Guest'} · © {new Date().getFullYear()} Sudershan
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}
