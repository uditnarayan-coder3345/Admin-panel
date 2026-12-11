import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, ShieldOff, Trash2, UserCog, Users as UsersIcon } from 'lucide-react'
import { usersService } from '../api/services'
import type { SiteUser, SiteUserStatus } from '../api/types'
import {
  Button,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  SearchInput,
  Select,
  StatusPill,
  TableSkeleton,
} from '../components/ui'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { triggerSync } from '../lib/syncStore'
import { cn, downloadCsv, formatDate, formatRelative } from '../lib/utils'

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')

const AVATAR_TONE = [
  'border-gold-300/30 bg-gold-300/10 text-gold-200',
  'border-violet-400/30 bg-violet-400/10 text-violet-200',
  'border-sky-400/30 bg-sky-400/10 text-sky-200',
  'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
]

export function UsersPage() {
  const { user: admin, can } = useAuth()
  const { push } = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [active, setActive] = useState<SiteUser | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SiteUser | null>(null)

  const query = useQuery({
    queryKey: ['users', { page, search, status }],
    queryFn: () => usersService.list({ page, pageSize: 8, search, status }),
  })
  const rows = query.data?.items ?? []
  const canManage = can('users:write')

  const patchUser = useMutation({
    mutationFn: async (payload: { id: string; patch: Partial<SiteUser> }) =>
      usersService.update(payload.id, payload.patch, admin?.name ?? 'Admin'),
    onSuccess: async (saved) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      await triggerSync({ type: 'users.updated', id: saved.id })
      setActive(saved)
      push({ tone: 'success', title: 'Account updated', description: `${saved.name} · ${saved.status}` })
    },
    onError: (error) => push({ tone: 'error', title: 'Update failed', description: (error as Error).message }),
  })

  const removeUser = useMutation({
    mutationFn: (target: SiteUser) => usersService.remove(target.id, admin?.name ?? 'Admin'),
    onSuccess: async (_r, target) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      await triggerSync({ type: 'users.updated', id: target.id })
      setDeleteTarget(null)
      setActive(null)
      push({ tone: 'success', title: 'Account removed', description: target.name })
    },
    onError: (error) => push({ tone: 'error', title: 'Delete failed', description: (error as Error).message }),
  })

  const exportRows = useMemo(
    () =>
      rows.map((u) => ({
        name: u.name,
        email: u.email,
        tier: u.tier,
        status: u.status,
        country: u.country,
        joined: u.joinedAt,
        last_seen: u.lastSeen,
      })),
    [rows],
  )

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Community"
        title="Registered users"
        description="Members, contributors and subscribers of the public site. Suspending an account revokes course access immediately."
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={rows.length === 0}
            onClick={() => downloadCsv('sudershan-users.csv', exportRows)}
          >
            <Download className="h-3.5 w-3.5" /> Export page
          </Button>
        }
      />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search name, email or country…"
            className="sm:max-w-xs"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="h-9 w-auto min-w-[132px] text-xs"
            aria-label="Filter by status"
          >
            <option value="">All accounts</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </Select>
          <p className="text-xs text-white/30 sm:ml-auto">
            {query.isLoading ? 'Loading accounts…' : `${query.data?.total ?? 0} accounts`}
          </p>
        </div>

        {query.isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<UsersIcon className="h-5 w-5" />}
            title="No accounts found"
            description="Try a different search term or clear the status filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.16em] text-white/30">
                    <th className="px-5 py-3 font-medium">Member</th>
                    <th className="px-4 py-3 font-medium">Tier</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium">Last seen</th>
                    <th className="px-5 py-3 text-right font-medium">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {rows.map((row, index) => (
                    <tr key={row.id} className="table-row">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                              AVATAR_TONE[index % AVATAR_TONE.length],
                            )}
                          >
                            {initials(row.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm text-white/85">{row.name}</p>
                            <p className="truncate text-[11px] text-white/30">{row.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs capitalize text-white/45">{row.tier}</td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={row.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-white/45">{formatDate(row.joinedAt)}</td>
                      <td className="px-4 py-3.5 text-xs text-white/45">{formatRelative(row.lastSeen)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setActive(row)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-white/55 transition hover:border-gold-300/35 hover:text-white"
                        >
                          <UserCog className="h-3 w-3" /> Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={query.data?.page ?? 1}
              pageSize={query.data?.pageSize ?? 8}
              total={query.data?.total ?? 0}
              onPage={setPage}
            />
          </>
        )}
      </Panel>

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active?.name ?? 'Member'}
        description={active?.email}
        footer={
          <>
            {canManage && active && (
              <Button
                variant="danger"
                className="mr-auto"
                onClick={() => {
                  setDeleteTarget(active)
                  setActive(null)
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </Button>
            )}
            <Button variant="ghost" onClick={() => setActive(null)}>
              Close
            </Button>
          </>
        }
      >
        {active && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Country', active.country],
                ['Tier', active.tier],
                ['Joined', formatDate(active.joinedAt)],
                ['Last seen', formatRelative(active.lastSeen)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                  <p className="label-cap">{label}</p>
                  <p className="mt-1 truncate text-xs capitalize text-white/70">{value}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="label-cap mb-2">Account status</p>
              <div className="grid grid-cols-3 gap-2">
                {(['active', 'pending', 'suspended'] as SiteUserStatus[]).map((next) => (
                  <button
                    key={next}
                    type="button"
                    disabled={!canManage || patchUser.isPending}
                    onClick={() => active && patchUser.mutate({ id: active.id, patch: { status: next } })}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-xs capitalize transition disabled:cursor-not-allowed disabled:opacity-40',
                      active.status === next
                        ? 'border-gold-300/50 bg-gold-300/10 text-gold-200'
                        : 'border-white/10 text-white/50 hover:border-white/25 hover:text-white',
                    )}
                  >
                    {next}
                  </button>
                ))}
              </div>
            </div>

            <Field label="Tier">
              <Select
                value={active.tier}
                disabled={!canManage || patchUser.isPending}
                onChange={(e) =>
                  active &&
                  patchUser.mutate({ id: active.id, patch: { tier: e.target.value as SiteUser['tier'] } })
                }
              >
                <option value="member">Member</option>
                <option value="contributor">Contributor</option>
                <option value="subscriber">Subscriber</option>
              </Select>
            </Field>

            {!canManage && (
              <p className="flex items-center gap-2 text-xs text-white/35">
                <ShieldOff className="h-3.5 w-3.5" /> Your role can view accounts but not change them.
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove account"
        description="The member loses access to purchased courses. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={removeUser.isPending}
              onClick={() => deleteTarget && removeUser.mutate(deleteTarget)}
            >
              Remove account
            </Button>
          </>
        }
      >
        <p className="text-sm text-white/60">
          <span className="font-medium text-white">{deleteTarget?.name}</span> ({deleteTarget?.email})
        </p>
      </Modal>
    </div>
  )
}
