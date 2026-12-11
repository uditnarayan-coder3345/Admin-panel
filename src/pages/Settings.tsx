import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Globe, Play, RotateCcw, Save, ShieldOff, TriangleAlert } from 'lucide-react'
import { settingsService } from '../api/services'
import type { IntroAnimationMode, SiteSettings } from '../api/types'
import {
  Button,
  Field,
  Input,
  PageHeader,
  Panel,
  PanelHeader,
  Select,
  Spinner,
  Switch,
  Textarea,
} from '../components/ui'
import { ChakraEmblem } from '../components/brand/ChakraEmblem'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { triggerSync } from '../lib/syncStore'
import { cn, formatDateTime } from '../lib/utils'

const MODE_COPY: Record<IntroAnimationMode, string> = {
  enabled: 'Plays on every visit',
  once: 'Plays once per session',
  disabled: 'Visitors land directly on the page',
}

export function SettingsPage() {
  const { user, can } = useAuth()
  const { push } = useToast()

  const query = useQuery({ queryKey: ['settings'], queryFn: () => settingsService.get() })
  const [draft, setDraft] = useState<SiteSettings | null>(null)
  const [preview, setPreview] = useState(false)

  useEffect(() => {
    if (query.data && !draft) setDraft(query.data)
  }, [query.data, draft])

  const canWrite = can('settings:write')

  const save = useMutation({
    mutationFn: (next: SiteSettings) => settingsService.save(next, user?.name ?? 'Admin'),
    onSuccess: async (saved) => {
      setDraft(saved)
      await triggerSync({ type: 'settings.updated' })
      push({
        tone: 'success',
        title: 'Settings saved',
        description: 'Main site revalidated with the new configuration.',
      })
    },
    onError: (error) => push({ tone: 'error', title: 'Save failed', description: (error as Error).message }),
  })

  useEffect(() => {
    if (!preview) return
    const timer = window.setTimeout(() => setPreview(false), (draft?.introAnimation.durationMs ?? 2400) + 200)
    return () => window.clearTimeout(timer)
  }, [preview, draft?.introAnimation.durationMs])

  if (query.isLoading || !draft) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    )
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(query.data)
  const patch = (next: Partial<SiteSettings>) => setDraft({ ...draft, ...next })
  const patchIntro = (next: Partial<SiteSettings['introAnimation']>) =>
    setDraft({ ...draft, introAnimation: { ...draft.introAnimation, ...next } })

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Configuration"
        title="Site settings"
        description="Global metadata, social presence and the ceremonial intro animation that greets visitors."
        actions={
          <>
            {dirty && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDraft(query.data ?? null)}
                disabled={!query.data}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Discard
              </Button>
            )}
            <Button
              size="sm"
              disabled={!canWrite || !dirty}
              loading={save.isPending}
              onClick={() => save.mutate(draft)}
            >
              <Save className="h-3.5 w-3.5" /> Save changes
            </Button>
          </>
        }
      />

      {!canWrite && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-gold-300/20 bg-gold-300/[0.05] px-4 py-3">
          <ShieldOff className="mt-0.5 h-4 w-4 shrink-0 text-gold-300/70" />
          <p className="text-xs leading-relaxed text-white/55">
            Your role can review configuration but not change it. Ask a super admin for settings
            access.
          </p>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <PanelHeader title="Identity & metadata" subtitle="Injected into every page on the main site" />
            <fieldset disabled={!canWrite} className="space-y-4 p-5 disabled:opacity-70">
              <Field label="Site title">
                <Input value={draft.siteTitle} onChange={(e) => patch({ siteTitle: e.target.value })} />
              </Field>
              <Field label="Tagline">
                <Input value={draft.tagline} onChange={(e) => patch({ tagline: e.target.value })} />
              </Field>
              <Field label="Meta description" hint={`${draft.metaDescription.length}/160`}>
                <Textarea
                  maxLength={160}
                  value={draft.metaDescription}
                  onChange={(e) => patch({ metaDescription: e.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Keywords" hint="comma separated">
                  <Input value={draft.keywords} onChange={(e) => patch({ keywords: e.target.value })} />
                </Field>
                <Field label="Contact email">
                  <Input
                    type="email"
                    value={draft.contactEmail}
                    onChange={(e) => patch({ contactEmail: e.target.value })}
                  />
                </Field>
              </div>
            </fieldset>
          </Panel>

          <Panel>
            <PanelHeader title="Social presence" subtitle="Links render in the footer of the main site" />
            <fieldset disabled={!canWrite} className="grid gap-4 p-5 sm:grid-cols-2 disabled:opacity-70">
              {(
                [
                  ['instagram', 'Instagram'],
                  ['x', 'X (Twitter)'],
                  ['youtube', 'YouTube'],
                  ['linkedin', 'LinkedIn'],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} label={label}>
                  <Input
                    value={draft.social[key]}
                    onChange={(e) => patch({ social: { ...draft.social, [key]: e.target.value } })}
                    className="text-xs"
                  />
                </Field>
              ))}
            </fieldset>
          </Panel>

          <Panel>
            <PanelHeader
              title="Danger zone"
              subtitle="Maintenance mode takes the public site offline"
            />
            <div className="px-5 pb-4">
              <Switch
                checked={draft.maintenanceMode}
                disabled={!canWrite}
                onChange={(next) => patch({ maintenanceMode: next })}
                label="Maintenance mode"
                description="Visitors see a branded holding page. The console stays available to signed-in staff."
              />
              {draft.maintenanceMode && (
                <div className="mt-1 flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Public site will go offline as soon as you save.
                </div>
              )}
              <p className="mt-4 text-[11px] text-white/25">
                Last saved {formatDateTime(draft.updatedAt)} by {draft.updatedBy}
              </p>
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel className="relative overflow-hidden">
            <PanelHeader
              title="Intro animation"
              subtitle="The chakra greeting on first load"
              action={
                <Button variant="outline" size="sm" onClick={() => setPreview(true)}>
                  <Play className="h-3 w-3" /> Preview
                </Button>
              }
            />
            <div className="relative flex h-48 items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(245,195,81,0.14),transparent_65%)]" />
              <ChakraEmblem
                className="h-32 w-32"
                spinning={draft.introAnimation.chakraSpin && draft.introAnimation.mode !== 'disabled'}
              />
              <span
                className={cn(
                  'absolute bottom-3 rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em]',
                  draft.introAnimation.mode === 'disabled'
                    ? 'border-white/15 text-white/35'
                    : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
                )}
              >
                {draft.introAnimation.mode === 'disabled' ? 'Off' : 'Active'}
              </span>
            </div>

            <fieldset disabled={!canWrite} className="space-y-4 border-t border-white/[0.06] p-5 disabled:opacity-70">
              <Field label="Playback mode" hint={MODE_COPY[draft.introAnimation.mode]}>
                <Select
                  value={draft.introAnimation.mode}
                  onChange={(e) =>
                    patchIntro({ mode: e.target.value as IntroAnimationMode })
                  }
                >
                  <option value="enabled">Every visit</option>
                  <option value="once">Once per session</option>
                  <option value="disabled">Disabled</option>
                </Select>
              </Field>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
                    Duration
                  </span>
                  <span className="num text-xs text-gold-200">
                    {(draft.introAnimation.durationMs / 1000).toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={600}
                  max={5000}
                  step={100}
                  value={draft.introAnimation.durationMs}
                  onChange={(e) => patchIntro({ durationMs: Number(e.target.value) })}
                  disabled={draft.introAnimation.mode === 'disabled'}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-gold-300 disabled:cursor-not-allowed"
                  aria-label="Intro animation duration"
                />
                <div className="mt-1 flex justify-between text-[10px] text-white/25">
                  <span>0.6s</span>
                  <span>5.0s</span>
                </div>
              </div>

              <div className="divide-y divide-white/[0.05]">
                <Switch
                  checked={draft.introAnimation.chakraSpin}
                  onChange={(next) => patchIntro({ chakraSpin: next })}
                  label="Rotate the chakra"
                  description="A slow continuous spin while the intro is visible."
                />
                <Switch
                  checked={draft.introAnimation.respectReducedMotion}
                  onChange={(next) => patchIntro({ respectReducedMotion: next })}
                  label="Respect reduced motion"
                  description="Skip or shorten the animation for visitors who set this preference."
                />
              </div>
            </fieldset>
          </Panel>

          <Panel>
            <PanelHeader title="Integration" subtitle="Environment configuration" />
            <dl className="space-y-3 p-5 text-xs">
              {[
                ['Webhook', 'VITE_MAIN_SITE_WEBHOOK_URL'],
                ['API base', 'VITE_API_BASE_URL'],
                ['Public site', 'VITE_SITE_URL'],
              ].map(([label, key]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <dt className="text-white/45">{label}</dt>
                  <dd className="num rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-gold-200/80">
                    {key}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-white/[0.06] px-5 py-3 text-[11px] leading-relaxed text-white/30">
              Without an API base the console runs on bundled demo data. Saving still fires the
              revalidation webhook so the handshake can be tested end to end.
            </p>
          </Panel>
        </div>
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-obsidian-950"
          onClick={() => setPreview(false)}
          role="presentation"
        >
          <ChakraEmblem className="h-44 w-44 animate-fade-up" spinning={draft.introAnimation.chakraSpin} />
          <p className="mt-8 animate-fade-up font-display text-sm tracking-[0.4em] text-gold-200/80">
            SUDERSHAN
          </p>
          <p className="mt-2 animate-fade-up text-[10px] uppercase tracking-[0.3em] text-white/25">
            {(draft.introAnimation.durationMs / 1000).toFixed(1)} second preview · click to exit
          </p>
          <div
            className="absolute bottom-0 left-0 h-0.5 bg-gold-300"
            style={{
              animation: `grow ${draft.introAnimation.durationMs}ms linear forwards`,
              width: '100%',
              transformOrigin: 'left',
            }}
          />
          <style>{`@keyframes grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
        </div>
      )}

      <div className="mt-5 flex items-center gap-2 text-[11px] text-white/25">
        <Globe className="h-3 w-3" /> Settings apply to every page of the public site after the next
        revalidation.
      </div>
    </div>
  )
}
