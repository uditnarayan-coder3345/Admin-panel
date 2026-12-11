import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarCheck,
  CheckCircle2,
  Handshake,
  Inbox,
  Mail,
  MessageSquare,
  Phone,
  Trash2,
} from 'lucide-react'
import { inquiriesService } from '../api/services'
import type { Inquiry, InquiryStatus, InquiryType } from '../api/types'
import {
  Button,
  EmptyState,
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
import { cn, formatDateTime, formatRelative } from '../lib/utils'

const TYPE_META: Record<InquiryType, { label: string; icon: React.ElementType; tone: string }> = {
  contact: { label: 'Contact', icon: MessageSquare, tone: 'text-sky-300 border-sky-400/25 bg-sky-400/10' },
  booking: { label: 'Booking', icon: CalendarCheck, tone: 'text-gold-200 border-gold-300/25 bg-gold-300/10' },
  partnership: {
    label: 'Partnership',
    icon: Handshake,
    tone: 'text-violet-300 border-violet-400/25 bg-violet-400/10',
  },
}

export function InquiriesPage() {
  const { user, can } = useAuth()
  const { push } = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [active, setActive] = useState<Inquiry | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Inquiry | null>(null)

  const query = useQuery({
    queryKey: ['inquiries', { page, search, status, type }],
    queryFn: () => inquiriesService.list({ page, pageSize: 8, search, status, type }),
  })
  const rows = query.data?.items ?? []
  const canManage = can('inquiries:write')

  const update = useMutation({
    mutationFn: async (payload: { id: string; patch: Partial<Inquiry> }) =>
      inquiriesService.update(payload.id, payload.patch, user?.name ?? 'Admin'),
    onSuccess: async (saved) => {
      queryClient.invalidateQueries({ queryKey: ['inquiries'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      await triggerSync({ type: 'inquiries.updated', id: saved.id })
      setActive(saved)
      push({ tone: 'success', title: `Inquiry ${saved.status}`, description: saved.subject })
    },
    onError: (error) => push({ tone: 'error', title: 'Update failed', description: (error as Error).message }),
  })

  const remove = useMutation({
    mutationFn: (target: Inquiry) => inquiriesService.remove(target.id, user?.name ?? 'Admin'),
    onSuccess: async (_r, target) => {
      queryClient.invalidateQueries({ queryKey: ['inquiries'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      await triggerSync({ type: 'inquiries.updated', id: target.id })
      setDeleteTarget(null)
      setActive(null)
      push({ tone: 'success', title: 'Inquiry deleted', description: target.subject })
    },
    onError: (error) => push({ tone: 'error', title: 'Delete failed', description: (error as Error).message }),
  })

  const setInquiryStatus = (inquiry: Inquiry, next: InquiryStatus) =>
    update.mutate({ id: inquiry.id, patch: { status: next } })

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Inbox"
        title="Inquiries & bookings"
        description="Messages submitted through the public contact form, retreat bookings and partnership requests."
      />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search sender, email or subject…"
            className="sm:max-w-xs"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="h-9 w-auto min-w-[130px] text-xs"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="resolved">Resolved</option>
          </Select>
          <Select
            value={type}
            onChange={(e) => {
              setType(e.target.value)
              setPage(1)
            }}
            className="h-9 w-auto min-w-[130px] text-xs"
            aria-label="Filter by type"
          >
            <option value="">All types</option>
            <option value="contact">Contact</option>
            <option value="booking">Booking</option>
            <option value="partnership">Partnership</option>
          </Select>
          <p className="text-xs text-white/30 sm:ml-auto">
            {query.isLoading ? 'Loading inquiries…' : `${query.data?.total ?? 0} inquiries`}
          </p>
        </div>

        {query.isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title="Inbox is clear"
            description="No inquiries match these filters. New submissions appear here within seconds."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.16em] text-white/30">
                    <th className="px-5 py-3 font-medium">From</th>
                    <th className="px-4 py-3 font-medium">Subject</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Received</th>
                    <th className="px-5 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {rows.map((row) => {
                    const meta = TYPE_META[row.type]
                    return (
                      <tr key={row.id} className="table-row">
                        <td className="px-5 py-3.5">
                          <p className="text-sm text-white/85">{row.name}</p>
                          <p className="truncate text-[11px] text-white/30">{row.email}</p>
                        </td>
                        <td className="max-w-[280px] px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setActive(row)}
                            className="block truncate text-left text-xs text-white/65 transition hover:text-gold-200"
                          >
                            {row.subject}
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px]',
                              meta.tone,
                            )}
                          >
                            <meta.icon className="h-2.5 w-2.5" />
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill status={row.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-white/45">{formatRelative(row.createdAt)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            {canManage && row.status !== 'resolved' && (
                              <button
                                type="button"
                                onClick={() => setInquiryStatus(row, 'resolved')}
                                disabled={update.isPending}
                                className="rounded-md p-1.5 text-white/35 transition hover:bg-emerald-500/10 hover:text-emerald-300"
                                aria-label={`Resolve ${row.subject}`}
                                title="Mark resolved"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setActive(row)}
                              className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-white/55 transition hover:border-gold-300/35 hover:text-white"
                            >
                              Open
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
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
        title={active?.subject ?? 'Inquiry'}
        description={active ? `${TYPE_META[active.type].label} · ${formatDateTime(active.createdAt)}` : undefined}
        footer={
          <>
            {canManage && active && (
              <>
                <Button
                  variant="ghost"
                  className="mr-auto text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                  onClick={() => {
                    setDeleteTarget(active)
                    setActive(null)
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
                {active.status !== 'approved' && (
                  <Button variant="outline" onClick={() => setInquiryStatus(active, 'approved')}>
                    Approve
                  </Button>
                )}
                {active.status !== 'resolved' && (
                  <Button onClick={() => setInquiryStatus(active, 'resolved')}>Mark resolved</Button>
                )}
              </>
            )}
            <Button variant="ghost" onClick={() => setActive(null)}>
              Close
            </Button>
          </>
        }
      >
        {active && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={active.status} />
              <span className={cn('rounded-full border px-2 py-0.5 text-[10px]', TYPE_META[active.type].tone)}>
                {TYPE_META[active.type].label}
              </span>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-300/30 bg-gold-300/10 text-[11px] font-semibold text-gold-200">
                {active.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </span>
              <div className="min-w-0">
                <p className="text-sm text-white/85">{active.name}</p>
                <p className="truncate text-[11px] text-white/35">{active.email}</p>
              </div>
              <div className="ml-auto flex gap-1.5">
                <a
                  href={`mailto:${active.email}?subject=${encodeURIComponent(`Re: ${active.subject}`)}`}
                  className="rounded-lg border border-white/10 p-2 text-white/50 transition hover:border-gold-300/35 hover:text-white"
                  aria-label="Reply by email"
                >
                  <Mail className="h-3.5 w-3.5" />
                </a>
                {active.phone && (
                  <a
                    href={`tel:${active.phone.replace(/\s/g, '')}`}
                    className="rounded-lg border border-white/10 p-2 text-white/50 transition hover:border-gold-300/35 hover:text-white"
                    aria-label="Call sender"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <p className="label-cap mb-2">Message</p>
              <p className="rounded-xl border border-white/[0.07] bg-obsidian-900/60 p-4 text-sm leading-relaxed text-white/65">
                {active.message}
              </p>
            </div>

            <p className="num text-[11px] text-white/25">
              Phone · {active.phone || 'not provided'}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete inquiry"
        description="The message is removed from the console permanently."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => deleteTarget && remove.mutate(deleteTarget)}
            >
              Delete inquiry
            </Button>
          </>
        }
      >
        <p className="text-sm text-white/60">
          <span className="font-medium text-white">{deleteTarget?.subject}</span> from{' '}
          {deleteTarget?.name}.
        </p>
      </Modal>
    </div>
  )
}
