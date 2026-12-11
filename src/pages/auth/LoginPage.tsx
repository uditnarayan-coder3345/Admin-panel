import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import type { AuthChallenge } from '../../api/types'
import { ChakraEmblem } from '../../components/brand/ChakraEmblem'
import { BlurText, CountUp, Particles } from '../../components/reactbits'
import { CredentialsStep, type Credentials } from './CredentialsStep'
import { OtpStep } from './OtpStep'

const CONSOLE_FACTS = [
  { value: 6, suffix: '', label: 'Modules' },
  { value: 3, suffix: '', label: 'Access roles' },
  { value: 2, suffix: 's', label: 'Revalidation' },
]

export function LoginPage() {
  const { user, booting, startLogin, verifyOtp, resendOtp } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [challenge, setChallenge] = useState<AuthChallenge | null>(null)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Sign in · SUDERSHAN Admin'
  }, [])

  if (!booting && user) return <Navigate to={from} replace />

  const requestCode = async ({ phone, password, remember: keep }: Credentials) => {
    setError(null)
    setLoading(true)
    try {
      const next = await startLogin(phone, password)
      setRemember(keep)
      setChallenge(next)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to send a code.')
    } finally {
      setLoading(false)
    }
  }

  const submitCode = async (code: string) => {
    if (!challenge) return
    setError(null)
    setLoading(true)
    try {
      await verifyOtp(challenge.challengeId, code, remember)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to verify that code.')
    } finally {
      setLoading(false)
    }
  }

  const resendCode = async () => {
    if (!challenge || resending) return
    setResending(true)
    setError(null)
    try {
      setChallenge(await resendOtp(challenge.challengeId))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to resend the code.')
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="relative z-10 grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] p-12 lg:flex">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-40">
          <Particles density={3} color="#9F6BFF" speed={0.5} opacity={0.5} />
        </div>

        <div className="relative flex items-center gap-3">
          <ChakraEmblem className="h-11 w-11" spinning />
          <div>
            <p className="font-display text-lg tracking-[0.3em] text-white">SUDERSHAN</p>
            <p className="mt-1 text-xs uppercase tracking-[0.34em] text-gold-300/60">
              School of Contemplative Arts
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="label-cap mb-5 text-gold-300/60">Administrative access</p>
          <h1 className="font-display text-[42px] leading-[1.08] text-white">
            <BlurText text="The wheel turns." as="span" className="block" />
            <span className="block text-gold-200/90">
              <BlurText text="Steward it well." as="span" delay={110} />
            </span>
          </h1>
          <p className="mt-6 text-sm leading-relaxed text-white/45">
            Every essay, reservation and member record on the public site passes through this
            console. Sign-in is password plus a one-time code — nothing opens without both.
          </p>

          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-white/[0.08] pt-6">
            {CONSOLE_FACTS.map((fact) => (
              <div key={fact.label}>
                <dt className="font-display text-2xl text-gold-200">
                  <CountUp value={fact.value} suffix={fact.suffix} />
                </dt>
                <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-white/35">
                  {fact.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-white/25">
          <KeyRound className="h-3 w-3" />
          Restricted area · Unauthorised access is logged and reported.
        </p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[420px] animate-fade-up">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <ChakraEmblem className="h-9 w-9" />
            <div>
              <p className="font-display text-sm tracking-[0.28em] text-white">SUDERSHAN</p>
              <p className="mt-1 text-xs uppercase tracking-[0.3em] text-gold-300/60">
                Admin Console
              </p>
            </div>
          </div>

          <div className="mb-7">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-gold-300/20 bg-gold-300/[0.06] px-2.5 py-1 text-xs uppercase tracking-[0.16em] text-gold-200/80">
              <ShieldCheck className="h-3 w-3" /> Two-step verification
            </div>
            {!challenge && (
              <>
                <h2 className="font-display text-3xl text-white">Sign in</h2>
                <p className="mt-2 text-sm text-white/40">
                  Enter your credentials and we&rsquo;ll text a one-time code. Sessions expire
                  after eight hours.
                </p>
              </>
            )}
          </div>

          {challenge ? (
            <OtpStep
              challenge={challenge}
              loading={loading}
              error={error}
              onVerify={submitCode}
              onResend={resendCode}
              resending={resending}
              onBack={() => {
                setChallenge(null)
                setError(null)
              }}
            />
          ) : (
            <CredentialsStep onSubmit={requestCode} loading={loading} error={error} />
          )}

          <p className="mt-8 text-center text-xs text-white/25">
            Lost your authenticator? Ask a super admin to reset your access.
          </p>
        </div>
      </main>
    </div>
  )
}
