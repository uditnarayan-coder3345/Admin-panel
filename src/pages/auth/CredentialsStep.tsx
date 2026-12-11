import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock, Phone } from 'lucide-react'
import { Button, Field, Input } from '../../components/ui'

export interface Credentials {
  phone: string
  password: string
  remember: boolean
}

interface CredentialsStepProps {
  onSubmit: (credentials: Credentials) => void
  loading: boolean
  error: string | null
}

export function CredentialsStep({ onSubmit, loading, error }: CredentialsStepProps) {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState<{ phone?: boolean; password?: boolean }>({})

  const phoneDigits = phone.replace(/\D/g, '')
  const phoneError = !phoneDigits
    ? 'Enter your administrator phone number.'
    : phoneDigits.length < 10
      ? 'That phone number looks incomplete.'
      : ''
  const passwordError = !password
    ? 'Enter your password.'
    : password.length < 8
      ? 'Passwords are at least 8 characters.'
      : ''

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setTouched({ phone: true, password: true })
    if (phoneError || passwordError) return
    onSubmit({ phone: phone.trim(), password, remember })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Field label="Phone number" error={touched.phone && phoneError ? phoneError : undefined}>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" />
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            onBlur={() => setTouched((state) => ({ ...state, phone: true }))}
            className="pl-9"
            placeholder="+91 6370610910"
            aria-label="Phone number"
            aria-invalid={Boolean(touched.phone && phoneError) || undefined}
          />
        </div>
      </Field>

      <Field label="Password" error={touched.password && passwordError ? passwordError : undefined}>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" />
          <Input
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onBlur={() => setTouched((state) => ({ ...state, password: true }))}
            className="pl-9 pr-10"
            placeholder="Enter your password"
            aria-label="Password"
            aria-invalid={Boolean(touched.password && passwordError) || undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-white/35 transition hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/40"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>

      <label className="flex w-fit cursor-pointer items-center gap-2 py-1 text-xs text-white/50">
        <input
          type="checkbox"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
          className="h-4 w-4 rounded border-white/25 bg-transparent accent-gold-300"
        />
        Keep me signed in on this device
      </label>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      <Button type="submit" size="lg" loading={loading} className="w-full">
        Send sign-in code
        <ArrowRight className="h-4 w-4" />
      </Button>
    </form>
  )
}
