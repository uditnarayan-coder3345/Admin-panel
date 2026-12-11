import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { mediaService, type MediaDraft } from '../api/services'
import type { MediaAsset, MediaKind } from '../api/types'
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
  Textarea,
} from '../components/ui'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { triggerSync } from '../lib/syncStore'
import { cn, formatBytes, formatRelative } from '../lib/utils'

const KIND_ICON = { image: ImageIcon, document: FileText, video: Film }
const KIND_LABEL = { image: 'Image', document: 'Document', video: 'Video' }

export function MediaPage() {
  const { user, can } = useAuth()
  const { push } = useToast()
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [editing, setEditing] = useState<MediaAsset | null>(null)
  const [alt, setAlt] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadDraft, setUploadDraft] = useState<MediaDraft>({
    name: '',
    url: '',
    kind: 'image',
    mime: 'image/jpeg',
    size: 0,
    alt: '',
    dimensions: null,
  })

  const query = useQuery({
    queryKey: ['media', { page, search, kind }],
    queryFn: () => mediaService.list({ page, pageSize: 12, search, kind }),
  })
  const rows = query.data?.items ?? []
  const canWrite = can('media:write')

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['media'] })

  const saveAlt = useMutation({
    mutationFn: (asset: MediaAsset) => mediaService.update(asset.id, { alt }, user?.name ?? 'Admin'),
    onSuccess: async (saved) => {
      invalidate()
      await triggerSync({ type: 'media.updated', id: saved.id })
      setEditing(null)
      push({ tone: 'success', title: 'Alt text updated', description: saved.name })
    },
    onError: (error) => push({ tone: 'error', title: 'Update failed', description: (error as Error).message }),
  })

  const createAsset = useMutation({
    mutationFn: (draft: MediaDraft) => mediaService.create(draft, user?.name ?? 'Admin'),
    onSuccess: async (saved) => {
      invalidate()
      await triggerSync({ type: 'media.updated', id: saved.id })
      setUploadOpen(false)
      push({ tone: 'success', title: 'Asset added', description: saved.name })
    },
    onError: (error) => push({ tone: 'error', title: 'Upload failed', description: (error as Error).message }),
  })

  const removeAsset = useMutation({
    mutationFn: (asset: MediaAsset) => mediaService.remove(asset.id, user?.name ?? 'Admin'),
    onSuccess: async (_r, asset) => {
      invalidate()
      await triggerSync({ type: 'media.updated', id: asset.id })
      setDeleteTarget(null)
      push({ tone: 'success', title: 'Asset deleted', description: asset.name })
    },
    onError: (error) => push({ tone: 'error', title: 'Delete failed', description: (error as Error).message }),
  })

  const onFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    setUploadDraft({
      name: file.name,
      url: isImage || isVideo ? URL.createObjectURL(file) : '',
      kind: isImage ? 'image' : isVideo ? 'video' : 'document',
      mime: file.type || 'application/octet-stream',
      size: file.size,
      alt: '',
      dimensions: null,
    })
    setUploadOpen(true)
    if (fileRef.current) fileRef.current.value = ''
  }

  const copyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(new URL(asset.url, window.location.origin).toString())
      push({ tone: 'success', title: 'URL copied', description: asset.name })
    } catch {
      push({ tone: 'error', title: 'Clipboard unavailable' })
    }
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Assets"
        title="Media library"
        description="Images, documents and video referenced by the public site. Every asset carries alt text for accessibility."
        actions={
          canWrite ? (
            <>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(e) => onFiles(e.target.files)}
                aria-label="Upload media file"
              />
              <Button size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Upload asset
              </Button>
            </>
          ) : undefined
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
            placeholder="Search assets…"
            className="sm:max-w-xs"
          />
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.02] p-1">
            {[
              { value: '', label: 'All' },
              { value: 'image', label: 'Images' },
              { value: 'document', label: 'Docs' },
              { value: 'video', label: 'Video' },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setKind(tab.value)
                  setPage(1)
                }}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition',
                  kind === tab.value
                    ? 'bg-gold-300/15 text-gold-200'
                    : 'text-white/40 hover:text-white/70',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-white/30 sm:ml-auto">
            {query.isLoading ? 'Loading assets…' : `${query.data?.total ?? 0} assets`}
          </p>
        </div>

        {query.isLoading ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-xl bg-white/[0.04]" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="h-5 w-5" />}
            title="Nothing in this shelf"
            description="Upload an asset or adjust the filters to see existing media."
            action={
              canWrite ? (
                <Button size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" /> Upload asset
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {rows.map((asset) => {
                const Icon = KIND_ICON[asset.kind]
                return (
                  <article
                    key={asset.id}
                    className="group overflow-hidden rounded-xl border border-white/[0.07] bg-obsidian-900/60 transition-colors hover:border-gold-300/25"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-obsidian-800">
                      {asset.kind === 'image' && asset.url ? (
                        <img
                          src={asset.url}
                          alt={asset.alt || asset.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-white/25">
                          <Icon className="h-8 w-8" />
                          <span className="text-[10px] uppercase tracking-[0.18em]">
                            {KIND_LABEL[asset.kind]}
                          </span>
                        </div>
                      )}
                      <span className="absolute left-2 top-2 rounded-md bg-obsidian-950/80 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-white/60 backdrop-blur">
                        {asset.mime.split('/')[1]?.toUpperCase() ?? KIND_LABEL[asset.kind]}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-obsidian-950/90 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => copyUrl(asset)}
                          className="rounded-md bg-white/10 p-1.5 text-white/70 backdrop-blur transition hover:bg-white/20 hover:text-white"
                          aria-label={`Copy URL for ${asset.name}`}
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        {canWrite && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(asset)
                                setAlt(asset.alt)
                              }}
                              className="rounded-md bg-white/10 p-1.5 text-white/70 backdrop-blur transition hover:bg-white/20 hover:text-white"
                              aria-label={`Edit ${asset.name}`}
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(asset)}
                              className="rounded-md bg-white/10 p-1.5 text-white/70 backdrop-blur transition hover:bg-rose-500/40 hover:text-white"
                              aria-label={`Delete ${asset.name}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="p-3.5">
                      <p className="truncate text-xs font-medium text-white/85">{asset.name}</p>
                      <p className="mt-1 line-clamp-1 text-[11px] text-white/35">{asset.alt || 'No alt text'}</p>
                      <p className="num mt-2 flex items-center gap-2 text-[10px] text-white/25">
                        {formatBytes(asset.size)}
                        {asset.dimensions && <span>· {asset.dimensions}</span>}
                        <span className="ml-auto">{formatRelative(asset.uploadedAt)}</span>
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
            <Pagination
              page={query.data?.page ?? 1}
              pageSize={query.data?.pageSize ?? 12}
              total={query.data?.total ?? 0}
              onPage={setPage}
            />
          </>
        )}
      </Panel>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit asset"
        description="Alt text is required for images used in editorial copy."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button loading={saveAlt.isPending} onClick={() => editing && saveAlt.mutate(editing)}>
              Save alt text
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              {editing.kind === 'image' && editing.url ? (
                <img src={editing.url} alt="" className="h-14 w-20 rounded-md object-cover" />
              ) : (
                <div className="flex h-14 w-20 items-center justify-center rounded-md bg-white/5 text-white/30">
                  <FileText className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs text-white/80">{editing.name}</p>
                <p className="num mt-0.5 text-[10px] text-white/30">
                  {editing.mime} · {formatBytes(editing.size)}
                </p>
              </div>
            </div>
            <Field label="Alt text" hint={`${alt.length}/160`}>
              <Textarea
                value={alt}
                maxLength={160}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Describe the image for screen readers."
              />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Add asset"
        description="Confirm metadata before the asset enters the library."
        footer={
          <>
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={createAsset.isPending}
              onClick={() => {
                if (!uploadDraft.name.trim()) {
                  push({ tone: 'error', title: 'A filename is required' })
                  return
                }
                createAsset.mutate(uploadDraft)
              }}
            >
              Add to library
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {uploadDraft.url && <img src={uploadDraft.url} alt="" className="max-h-40 w-full rounded-lg object-cover" />}
          <Field label="Filename">
            <Input
              value={uploadDraft.name}
              onChange={(e) => setUploadDraft({ ...uploadDraft, name: e.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <Select
                value={uploadDraft.kind}
                onChange={(e) => setUploadDraft({ ...uploadDraft, kind: e.target.value as MediaKind })}
              >
                <option value="image">Image</option>
                <option value="document">Document</option>
                <option value="video">Video</option>
              </Select>
            </Field>
            <Field label="Size" hint="bytes">
              <Input
                type="number"
                value={uploadDraft.size || ''}
                onChange={(e) => setUploadDraft({ ...uploadDraft, size: Number(e.target.value) })}
                className="num"
              />
            </Field>
          </div>
          <Field label="Alt text">
            <Input
              value={uploadDraft.alt}
              onChange={(e) => setUploadDraft({ ...uploadDraft, alt: e.target.value })}
              placeholder="Short description for accessibility"
            />
          </Field>
          <Field label="Source URL" hint="optional">
            <Input
              value={uploadDraft.url.startsWith('blob:') ? '' : uploadDraft.url}
              onChange={(e) => setUploadDraft({ ...uploadDraft, url: e.target.value })}
              placeholder="https://…"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete asset"
        description="Blocks referencing this asset will fall back to their placeholder."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={removeAsset.isPending}
              onClick={() => deleteTarget && removeAsset.mutate(deleteTarget)}
            >
              Delete asset
            </Button>
          </>
        }
      >
        <p className="text-sm text-white/60">
          <span className="font-medium text-white">{deleteTarget?.name}</span> will be removed from the
          media library.
        </p>
      </Modal>

      {!canWrite && (
        <p className="mt-4 flex items-center gap-2 text-xs text-white/35">
          <Plus className="h-3.5 w-3.5 rotate-45" /> Your role cannot upload or delete assets.
        </p>
      )}
    </div>
  )
}
