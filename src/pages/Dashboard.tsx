import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  FileText,
  Gauge,
  Inbox,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { dashboardService } from '../api/services'
import { Button, PageHeader, Panel, PanelHeader, Pill, Spinner } from '../components/ui'
import { cn, formatNumber, formatRelative } from '../lib/utils'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const SECTION_TONE: Record<string, string> = {
  hero: '#F5C351',
  featured: '#C9A8F5',
  announcement: '#7DD3FC',
  banner: '#34D399',
}

function ChartTooltip({
  active,
  payload,
  label,
  suffix,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number; color?: string }>
  label?: string
  suffix?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-white/10 bg-obsidian-900/95 px-3 py-2 shadow-panel backdrop-blur">
      <p className="mb-1 text-[10px] uppercase tracking-[0.14em] text-white/40">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-2 text-xs text-white/80">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
          <span className="capitalize text-white/50">{entry.name}</span>
          <span className="num ml-auto font-medium">
            {formatNumber(entry.value ?? 0)}
            {suffix}
          </span>
        </p>
      ))}
    </div>
  )
}

function DonutChart({ data }: { data: Array<{ name: string; value: number }> }) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1
  const radius = 70
  const circumference = 2 * Math.PI * radius
  let offset = 0
  const description = data.map((d) => `${d.name} ${d.value}`).join(', ')

  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Content mix by placement: ${description}`}
      className="h-full w-full"
    >
      <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="20" />
      {data.map((entry) => {
        const fraction = entry.value / total
        const dash = Math.max(fraction * circumference - 4, 0)
        const element = (
          <circle
            key={entry.name}
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={SECTION_TONE[entry.name] ?? '#8B8B8B'}
            strokeWidth="20"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 100 100)"
          />
        )
        offset += fraction * circumference
        return element
      })}
    </svg>
  )
}

function KpiCard({
  label,
  value,
  delta,
  icon: Icon,
  hint,
}: {
  label: string
  value: string
  delta: number
  icon: React.ElementType
  hint: string
}) {
  const positive = delta >= 0
  return (
    <Panel className="group relative overflow-hidden p-5 transition-colors hover:border-gold-300/25">
      <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-gold-300/[0.05] blur-2xl transition group-hover:bg-gold-300/[0.1]" />
      <div className="flex items-start justify-between">
        <p className="label-cap">{label}</p>
        <Icon className="h-4 w-4 text-gold-300/50" />
      </div>
      <p className="mt-4 font-display text-[34px] leading-none text-white">{value}</p>
      <div className="mt-3 flex items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium',
            positive ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300',
          )}
        >
          {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(delta).toFixed(1)}%
        </span>
        <span className="text-[11px] text-white/30">{hint}</span>
      </div>
    </Panel>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: () => dashboardService.metrics(),
  })

  const now = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={now}
        title={`Good to see you, ${user?.name.split(' ')[0] ?? 'Admin'}.`}
        description="A live view of the platform: audience, publishing pipeline and the state of the main site."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
              Refresh
            </Button>
            <Link
              to="/content"
              className="hidden h-8 items-center gap-1.5 rounded-lg bg-gold-300 px-3 text-xs font-medium text-obsidian-950 shadow-[0_10px_30px_-14px_rgba(245,195,81,0.8)] transition-colors hover:bg-gold-200 sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" /> New content
            </Link>
          </>
        }
      />

      {isLoading || !data ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Registered users"
              value={formatNumber(data.totalUsers)}
              delta={data.usersDelta}
              icon={Users}
              hint="vs last month"
            />
            <KpiCard
              label="Published blocks"
              value={String(data.activeContent)}
              delta={data.contentDelta}
              icon={FileText}
              hint="vs last month"
            />
            <KpiCard
              label="Open inquiries"
              value={String(data.openInquiries)}
              delta={data.inquiriesDelta}
              icon={Inbox}
              hint="awaiting triage"
            />
            <KpiCard
              label="Avg. response"
              value={`${data.avgResponseMs} ms`}
              delta={-6.8}
              icon={Gauge}
              hint={`${data.uptimePct}% uptime`}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Panel className="xl:col-span-2">
              <PanelHeader
                title="Audience traffic"
                subtitle="Visits and course conversions across the last 14 days"
                action={
                  <div className="flex items-center gap-4 text-[11px] text-white/40">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-300" /> Visits
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-300" /> Conversions
                    </span>
                  </div>
                }
              />
              <div className="h-[280px] px-2 pb-2 pt-5">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.traffic} margin={{ top: 4, right: 16, bottom: 0, left: -18 }}>
                    <defs>
                      <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F5C351" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#F5C351" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="convFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C9A8F5" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#C9A8F5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
                      interval="preserveStartEnd"
                      minTickGap={24}
                    />
                    <YAxis
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(v: number) => formatNumber(v)}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(245,195,81,0.25)' }} />
                    <Area
                      type="monotone"
                      dataKey="visits"
                      name="Visits"
                      stroke="#F5C351"
                      strokeWidth={2}
                      fill="url(#visitsFill)"
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: '#F5C351' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="conversions"
                      name="Conversions"
                      stroke="#C9A8F5"
                      strokeWidth={1.6}
                      fill="url(#convFill)"
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: '#C9A8F5' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="Content mix" subtitle="Blocks by placement" />
              <div className="relative h-[220px] px-8 pt-4">
                <DonutChart data={data.sectionSplit} />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-3xl text-white">
                    {data.sectionSplit.reduce((sum, s) => sum + s.value, 0)}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-white/35">blocks</span>
                </div>
              </div>
              <ul className="space-y-2 px-5 pb-5 pt-2">
                {data.sectionSplit.map((entry) => (
                  <li key={entry.name} className="flex items-center gap-2 text-xs">
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ background: SECTION_TONE[entry.name] ?? '#8B8B8B' }}
                    />
                    <span className="capitalize text-white/60">{entry.name}</span>
                    <span className="num ml-auto text-white/40">{entry.value}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Panel className="xl:col-span-2">
              <PanelHeader
                title="Engagement by device"
                subtitle="Desktop versus mobile sessions, last 10 days"
              />
              <div className="h-[240px] px-2 pb-2 pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.engagement} margin={{ top: 4, right: 16, bottom: 0, left: -18 }} barGap={2}>
                    <XAxis
                      dataKey="label"
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
                      minTickGap={20}
                    />
                    <YAxis
                      tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(v: number) => formatNumber(v)}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                    <Bar dataKey="desktop" name="Desktop" fill="#F5C351" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="mobile" name="Mobile" fill="rgba(245,195,81,0.28)" radius={[3, 3, 0, 0]} maxBarSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel>
              <PanelHeader
                title="Inquiry pipeline"
                subtitle="Current triage state"
                action={<Pill tone="gold" dot={false}>{data.openInquiries} open</Pill>}
              />
              <div className="space-y-3 p-5">
                {(['pending', 'approved', 'resolved'] as const).map((status, index) => {
                  const total = Object.values(data.inquiriesByStatus).reduce((a, b) => a + b, 0) || 1
                  const value = data.inquiriesByStatus[status]
                  const pct = Math.round((value / total) * 100)
                  return (
                    <div key={status}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="capitalize text-white/60">{status}</span>
                        <span className="num text-white/40">
                          {value} · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: ['#F5C351', '#7DD3FC', '#34D399'][index],
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
                <Link
                  to="/inquiries"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-gold-300/80 transition hover:text-gold-200"
                >
                  Go to inquiries <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </Panel>
          </div>

          <Panel>
            <PanelHeader
              title="Recent activity"
              subtitle="Every write from this console is mirrored to the main site"
              action={
                <span className="flex items-center gap-1.5 text-[11px] text-white/35">
                  <Activity className="h-3.5 w-3.5 text-gold-300/60" /> Live feed
                </span>
              }
            />
            <ul className="divide-y divide-white/[0.05]">
              {data.recentActivity.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.02]">
                  <span
                    className={cn(
                      'mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                      entry.synced ? 'bg-emerald-400' : 'bg-gold-300',
                    )}
                    title={entry.synced ? 'Synced to main site' : 'Pending sync'}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-white/70">
                      <span className="font-medium text-white">{entry.actor}</span> {entry.action.toLowerCase()}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-white/35">{entry.target}</p>
                  </div>
                  <time className="shrink-0 text-[11px] text-white/25" dateTime={entry.at}>
                    {formatRelative(entry.at)}
                  </time>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </div>
  )
}
