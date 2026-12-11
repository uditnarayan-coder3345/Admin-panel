import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCw, Smartphone } from 'lucide-react'
import type { AuthChallenge } from '../../api/types'
import { OtpInput } from '../../components/auth/OtpInput'
import { Button } from '../../components/ui'

interface OtpStepProps {
  challenge: AuthChallenge
  loading: boolean
  error: string | null
  onVerify: (code: string) => void
  onResend: () => void
  resending: boolean
  onBack: () => void
}

const formatCountdown = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function OtpStep({
  challenge,
  loading,
  error,
  onVerify,
  onResend,
  resending,
  onBack,
}: OtpStepProps) {
  const [code, setCode] = useState('')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const resendInMs = challenge.resendAt - now
  const expiresInMs = challenge.expiresAt - now
  const expired = expiresInMs <= 0
  const canResend = resendInMs <= 0 && !resending

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-gold-300/25 bg-gold-300/[0.08] text-gold-200">
          <Smartphone className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-2xl text-white">Enter your code</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-white/45">
            We sent a six-digit code to{' '}
            <span className="text-white/80">
              {challenge.destinationHint ?? challenge.email}
            </span>
            .{' '}
            {expired ? (
              <span className="text-rose-300">This code has expired.</span>
            ) : (
              <>It expires in {formatCountdown(expiresInMs)}.</>
            )}
          </p>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (code.length === 6 && !loading) onVerify(code)
        }}
        className="space-y-4"
        noValidate
      >
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={(value) => {
            if (!loading) onVerify(value)
          }}
          invalid={Boolean(error)}
          disabled={loading || expired}
          autoFocus
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        {challenge.demoCode && (
          <p className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] text-white/40">
            Dev build — no SMS transport is connected. Your code is{' '}
            <span className="font-mono tracking-[0.2em] text-gold-200">{challenge.demoCode}</span>
          </p>
        )}

        <Button type="submit" size="lg" loading={loading} disabled={code.length < 6 || expired} className="w-full">
          Verify and enter
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md py-1.5 text-white/45 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/40"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Use a different account
        </button>

        <button
          type="button"
          onClick={onResend}
          disabled={!canResend}
          className="inline-flex items-center gap-1.5 rounded-md py-1.5 text-gold-200/80 transition hover:text-gold-100 disabled:cursor-not-allowed disabled:text-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/40"
        >
          <RotateCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
          {resendInMs > 0 ? `Resend in ${formatCountdown(resendInMs)}` : 'Resend code'}
        </button>
      </div>
    </div>
  )
}
