import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { contentService, type ContentDraft } from '../api/services'
import type { ContentItem, ContentSection, ContentStatus } from '../api/types'
import {
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  SearchInput,
  Select,
  StatusPill,
  Switch,
  TableSkeleton,
  Textarea,
} from '../components/ui'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { triggerSync } from '../lib/syncStore'
import { cn, downloadCsv, formatDate, formatNumber, formatRelative, slugify } from '../lib/utils'

const SECTIONS: Array<{ value: ContentSection; label: string }> = [
  { value: 'hero', label: 'Hero' },
  { value: 'banner', label: 'Banner' },
  { value: 'announcement', label: 'Announcement' },
  { value: 'featured', label: 'Featured' },
]

const STATUSES: ContentStatus[] = ['published', 'draft', 'scheduled']

const emptyDraft = (): ContentDraft => ({
  title: '',
  slug: '',
  section: 'banner',
  status: 'draft',
  summary: '',
  body: '',
  featured: false,
  publishAt: null,
})

export function ContentPage() {
  const { user, can } = useAuth()
  const { push } = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [section, setSection] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<ContentItem | null>(null)
  const [draft, setDraft] = useState<ContentDraft>(emptyDraft())
  const [slugTouched, setSlugTouched] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null)

  const query = useQuery({
    queryKey: ['content', { page, search, status, section }],
    queryFn: () => contentService.list({ page, pageSize: 8, search, status, section }),
  })

  const rows = query.data?.items ?? []

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['content'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: async (payload: { draft: ContentDraft; id?: string }) => {
      const actor = user?.name ?? 'Admin'
      return payload.id
        ? contentService.update(payload.id, payload.draft as Partial<ContentItem>, actor)
        : contentService.create(payload.draft, actor)
    },
    onSuccess: async (saved) => {
      invalidate()
      setEditorOpen(false)
      setEditing(null)
      const sync = await triggerSync({ type: 'content.updated', id: saved.id, status: saved.status })
      push({
        tone: 'success',
        title: editing ? 'Content updated' : 'Content created',
        description: sync.message,
      })
    },
    onError: (error) => {
      push({ tone: 'error', title: 'Could not save', description: (error as Error).message })
    },
  })

  const quickStatus = useMutation({
    mutationFn: async (item: ContentItem) => {
      const next: ContentStatus = item.status === 'published' ? 'draft' : 'published'
      const saved = await contentService.update(item.id, { status: next }, user?.name ?? 'Admin')
      await triggerSync({ type: 'content.updated', id: item.id, status: next })
      return saved
    },
    onSuccess: (saved) => {
      invalidate()
      push({
        tone: 'success',
        title: saved.status === 'published' ? 'Published to main site' : 'Moved back to draft',
        description: saved.title,
      })
    },
    onError: (error) => push({ tone: 'error', title: 'Update failed', description: (error as Error).message }),
  })

  const deleteMutation = useMutation({
    mutationFn: (item: ContentItem) => contentService.remove(item.id, user?.name ?? 'Admin'),
    onSuccess: async (_data, item) => {
      invalidate()
      await triggerSync({ type: 'content.deleted', id: item.id })
      setDeleteTarget(null)
      push({ tone: 'success', title: 'Content deleted', description: item.title })
    },
    onError: (error) => push({ tone: 'error', title: 'Delete failed', description: (error as Error).message }),
  })

  const openCreate = () => {
    setEditing(null)
    setDraft(emptyDraft())
    setSlugTouched(false)
    setFormError(null)
    setEditorOpen(true)
  }

  const openEdit = (item: ContentItem) => {
    setEditing(item)
    setDraft({
      title: item.title,
      slug: item.slug,
      section: item.section,
      status: item.status,
      summary: item.summary,
      body: item.body,
      featured: item.featured,
      publishAt: item.publishAt,
    })
    setSlugTouched(true)
    setFormError(null)
    setEditorOpen(true)
  }

  useEffect(() => {
    if (!slugTouched && draft.title) {
      setDraft((prev) => ({ ...prev, slug: slugify(prev.title) }))
    }
  }, [draft.title, slugTouched])

  const canWrite = can('content:write')
  const canDelete = can('content:delete')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.title.trim()) return setFormError('A title is required.')
    if (!draft.summary.trim()) return setFormError('Write a short summary for the main site card.')
    if (draft.status === 'scheduled' && !draft.publishAt)
      return setFormError('Scheduled blocks need a publish date.')
    setFormError(null)
    const publishAt =
      draft.status === 'scheduled' && draft.publishAt ? new Date(draft.publishAt).toISOString() : null
    saveMutation.mutate({ draft: { ...draft, slug: draft.slug || slugify(draft.title), publishAt }, id: editing?.id })
  }

  const exportRows = useMemo(
    () =>
      rows.map((item) => ({
        title: item.title,
        slug: item.slug,
        section: item.section,
        status: item.status,
        featured: item.featured,
        views: item.views,
        updated_at: item.updatedAt,
        updated_by: item.updatedBy,
      })),
    [rows],
  )

  const resetFilters = () => {
    setSearch('')
    setStatus('')
    setSection('')
    setPage(1)
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Publishing"
        title="Content blocks"
        description="Hero copy, banners and announcements rendered on the public site. Saving a block revalidates the main site."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadCsv('sudershan-content.csv', exportRows)}
              disabled={rows.length === 0}
            >
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            {canWrite && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" /> New block
              </Button>
            )}
          </>
        }
      />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search title, slug or summary…"
            className="lg:max-w-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className="h-9 w-auto min-w-[132px] text-xs"
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </Select>
            <Select
              value={section}
              onChange={(e) => {
                setSection(e.target.value)
                setPage(1)
              }}
              className="h-9 w-auto min-w-[132px] text-xs"
              aria-label="Filter by section"
            >
              <option value="">All sections</option>
              {SECTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
            {(search || status || section) && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear
              </Button>
            )}
          </div>
          <p className="text-xs text-white/30 lg:ml-auto">
            {query.isLoading ? 'Loading blocks…' : `${query.data?.total ?? 0} blocks`}
          </p>
        </div>

        {query.isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No content matches these filters"
            description="Clear the filters, or create your first block to populate this view."
            action={
              canWrite ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus className="h-3.5 w-3.5" /> New block
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.16em] text-white/30">
                    <th className="w-[30%] px-5 py-3 font-medium">Block</th>
                    <th className="w-[11%] px-4 py-3 font-medium">Section</th>
                    <th className="w-[12%] px-4 py-3 font-medium">Status</th>
                    <th className="w-[9%] px-4 py-3 text-right font-medium">Views</th>
                    <th className="w-[17%] px-4 py-3 font-medium">Updated</th>
                    <th className="w-[21%] px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {rows.map((item) => (
                    <tr key={item.id} className="table-row">
                      <td className="max-w-[320px] px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => canWrite && quickStatus.mutate(item)}
                            disabled={!canWrite || quickStatus.isPending}
                            title={item.featured ? 'Featured on site' : 'Not featured'}
                            className={cn(
                              'mt-0.5 rounded-md p-1 transition',
                              item.featured ? 'text-gold-300' : 'text-white/15 hover:text-white/40',
                              !canWrite && 'cursor-default',
                            )}
                            aria-label="Toggle featured"
                          >
                            <Star className={cn('h-3.5 w-3.5', item.featured && 'fill-current')} />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="block truncate text-sm font-medium text-white/90 transition hover:text-gold-200"
                            >
                              {item.title}
                            </button>
                            <p className="num mt-0.5 truncate text-[11px] text-white/30">/{item.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs capitalize text-white/50">{item.section}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={item.status} />
                      </td>
                      <td className="num px-4 py-3.5 text-right text-xs text-white/45">
                        {item.views ? formatNumber(item.views) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="text-xs text-white/55">{formatRelative(item.updatedAt)}</p>
                        <p className="text-[11px] text-white/25">{item.updatedBy}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                          {canWrite && (
                            <button
                              type="button"
                              onClick={() => quickStatus.mutate(item)}
                              disabled={quickStatus.isPending}
                              className="shrink-0 rounded-md px-2 py-1 text-[11px] text-white/45 transition hover:bg-white/5 hover:text-white"
                            >
                              {item.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-md p-1.5 text-white/40 transition hover:bg-white/5 hover:text-white"
                            aria-label={`Edit ${item.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-md p-1.5 text-white/40 transition hover:bg-rose-500/10 hover:text-rose-300"
                              aria-label={`Delete ${item.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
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

      {!canWrite && (
        <p className="mt-4 flex items-center gap-2 text-xs text-white/35">
          <Eye className="h-3.5 w-3.5" /> Your role has read-only access to content blocks.
        </p>
      )}

      {/* editor drawer */}
      <div
        className={cn(
          'fixed inset-0 z-[55] overflow-hidden',
          editorOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible',
        )}
      >
        <div
          className={cn(
            'absolute inset-0 bg-obsidian-950/70 backdrop-blur-sm transition-opacity duration-200',
            editorOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setEditorOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit content block' : 'Create content block'}
          className={cn(
            'absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-white/10 bg-obsidian-900 shadow-panel transition-transform duration-300 ease-out',
            editorOpen ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          <header className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-4">
            <div>
              <p className="label-cap mb-1 text-gold-300/60">{editing ? 'Editing block' : 'New block'}</p>
              <h2 className="font-display text-xl text-white">
                {editing ? editing.title : 'Compose content'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="rounded-lg p-1.5 text-white/40 transition hover:bg-white/5 hover:text-white"
              aria-label="Close editor"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <Field label="Title">
                <Input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Winter Solstice Retreat — Registration Open"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Slug" hint="URL-safe">
                  <Input
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setDraft({ ...draft, slug: slugify(e.target.value) })
                    }}
                    placeholder="winter-solstice-2026"
                    className="num text-xs"
                  />
                </Field>
                <Field label="Section">
                  <Select
                    value={draft.section}
                    onChange={(e) => setDraft({ ...draft, section: e.target.value as ContentSection })}
                  >
                    {SECTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Summary" hint={`${draft.summary.length}/180`}>
                <Textarea
                  value={draft.summary}
                  maxLength={180}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  placeholder="One or two lines shown on the main site card."
                />
              </Field>

              <Field label="Body copy">
                <Textarea
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  className="min-h-32"
                  placeholder="Full paragraph rendered on the detail page."
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Status">
                  <Select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as ContentStatus })}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s[0].toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Publish at"
                  hint={draft.status === 'scheduled' ? 'Required' : 'Scheduled only'}
                >
                  <Input
                    type="datetime-local"
                    disabled={draft.status !== 'scheduled'}
                    value={draft.publishAt ? draft.publishAt.slice(0, 16) : ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        publishAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                      })
                    }
                    className="text-xs"
                  />
                </Field>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4">
                <Switch
                  checked={draft.featured}
                  onChange={(next) => setDraft({ ...draft, featured: next })}
                  label="Feature this block"
                  description="Featured blocks appear in the curated rail on the main site."
                />
              </div>

              {editing && (
                <p className="flex items-center gap-1.5 text-[11px] text-white/30">
                  <Sparkles className="h-3 w-3 text-gold-300/50" />
                  Last edited {formatRelative(editing.updatedAt)} by {editing.updatedBy}
                </p>
              )}

              {formError && (
                <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {formError}
                </p>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] px-5 py-4">
              <Button type="button" variant="ghost" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create block'}
              </Button>
            </footer>
          </form>
        </div>
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete content block"
        description="This removes the block from the main site on the next revalidation."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
            >
              Delete block
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-white/60">
          <span className="font-medium text-white">{deleteTarget?.title}</span> will be permanently
          removed. This action cannot be undone.
        </p>
        {deleteTarget && (
          <p className="num mt-3 text-[11px] text-white/30">
            /{deleteTarget.slug} · updated {formatDate(deleteTarget.updatedAt)}
          </p>
        )}
      </Modal>
    </div>
  )
}
