/**
 * Shared OTP primitives for the /api/auth routes (Vercel serverless and the
 * Vite dev middleware). Web APIs only so the same code runs in both runtimes.
 *
 * Challenges live in process memory. On Vercel this means per-instance state
 * with the limitations that brings; swap `challengeStore` for a KV/Redis store
 * before real multi-instance traffic.
 */

export const OTP_TTL_MS = 5 * 60_000
export const OTP_RESEND_MS = 30_000
export const OTP_MAX_ATTEMPTS = 5
export const SESSION_TTL_MS = 8 * 3_600_000

/** The admin directory a real deployment reads from its identity store. */
const ACCOUNTS = [
  {
    email: 'admin@sudershan.app',
    password: 'sudershan',
    phone: '+916370610910',
    profile: { id: 'adm_01', name: 'Aarav Mehta', email: 'admin@sudershan.app', role: 'super_admin' as const, initials: 'AM' },
  },
  {
    email: 'editor@sudershan.app',
    password: 'sudershan',
    phone: '+919000000002',
    profile: { id: 'adm_02', name: 'Ishita Rao', email: 'editor@sudershan.app', role: 'editor' as const, initials: 'IR' },
  },
  {
    email: 'moderator@sudershan.app',
    password: 'sudershan',
    phone: '+919000000003',
    profile: { id: 'adm_03', name: 'Kabir Shah', email: 'moderator@sudershan.app', role: 'moderator' as const, initials: 'KS' },
  },
]

interface Challenge {
  id: string
  email: string
  phone: string
  codeHash: string
  devCode?: string
  expiresAt: number
  resendAt: number
  attemptsLeft: number
}

const challengeStore = new Map<string, Challenge>()

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

const fail = (message: string, status: number) => json({ error: message, message }, status)

const serverSecret = () =>
  process.env.OTP_SIGNING_SECRET ||
  (() => {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('OTP_SIGNING_SECRET must be set in production')
    }
    return 'dev-only-otp-secret'
  })()

const hex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('')

async function sha256(value: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

async function hmac(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(serverSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)))
}

const randomCode = () => {
  const raw = new Uint32Array(1)
  crypto.getRandomValues(raw)
  return String(100_000 + (raw[0] % 900_000))
}

const randomId = () => {
  const raw = new Uint8Array(8)
  crypto.getRandomValues(raw)
  return Array.from(raw, (b) => b.toString(36).padStart(2, '0')).join('')
}

/** Delivers the code by SMS through the Twilio REST API. */
async function sendSms(to: string, code: string): Promise<'sent' | 'dev-skipped'> {
  const sid = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  const from = process.env.TWILIO_FROM_NUMBER
  if (!sid || !token || !from) {
    // Without Twilio credentials there is no transport. In production that is a
    // misconfiguration and fails loudly; in development the code rides back to
    // the console as `demoCode` so the flow stays testable.
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'SMS transport is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER.',
      )
    }
    console.log(`[otp] dev mode: code for ${to} is ${code}`)
    return 'dev-skipped'
  }

  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: `SUDERSHAN admin sign-in code: ${code}. It expires in 5 minutes. Never share it.`,
  })
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('twilio send failed', response.status, detail)
    throw Object.assign(new Error('The sign-in SMS could not be sent. Try again in a moment.'), {
      status: 502,
    })
  }
  return 'sent'
}

const maskedPhone = (phone: string) =>
  phone.length < 5 ? phone : `${phone.slice(0, 3)}•••••${phone.slice(-2)}`

const publicChallenge = (c: Challenge, withDemoCode = false) => ({
  challengeId: c.id,
  email: c.email,
  destinationHint: `SMS to ${maskedPhone(c.phone)}`,
  expiresAt: c.expiresAt,
  resendAt: c.resendAt,
  attemptsLeft: c.attemptsLeft,
  ...(withDemoCode ? { demoCode: c.devCode } : {}),
})

const normalizePhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits
}

async function issue(identifier: string, password: string): Promise<Response> {
  const account = ACCOUNTS.find(
    (a) =>
      (normalizePhone(identifier) === normalizePhone(a.phone) ||
        a.email === identifier.trim().toLowerCase()) &&
      a.password === password,
  )
  if (!account) return fail('Invalid phone number or password', 401)

  const code = randomCode()
  const now = Date.now()
  const challenge: Challenge = {
    id: `otp_${randomId()}`,
    email: account.profile.email,
    phone: account.phone,
    codeHash: await sha256(`${code}:${account.email}`),
    expiresAt: now + OTP_TTL_MS,
    resendAt: now + OTP_RESEND_MS,
    attemptsLeft: OTP_MAX_ATTEMPTS,
  }
  challengeStore.set(challenge.id, challenge)

  try {
    const delivery = await sendSms(account.phone, code)
    if (delivery === 'dev-skipped') challenge.devCode = code
    return json(publicChallenge(challenge, delivery === 'dev-skipped'))
  } catch (error) {
    challengeStore.delete(challenge.id)
    const err = error as { status?: number; message?: string }
    return fail(err.message ?? 'The sign-in SMS could not be sent.', err.status ?? 502)
  }
  return json(publicChallenge(challenge))
}

async function verify(challengeId: string, code: string): Promise<Response> {
  const record = challengeStore.get(challengeId)
  if (!record) return fail('This code is no longer valid. Sign in again.', 401)
  if (Date.now() > record.expiresAt) {
    challengeStore.delete(challengeId)
    return fail('The code expired. Request a new one.', 401)
  }
  if ((await sha256(`${code.trim()}:${record.email}`)) !== record.codeHash) {
    record.attemptsLeft -= 1
    if (record.attemptsLeft <= 0) {
      challengeStore.delete(challengeId)
      return fail('Too many incorrect attempts. Sign in again.', 429)
    }
    return fail(
      `Incorrect code. ${record.attemptsLeft} attempt${record.attemptsLeft === 1 ? '' : 's'} left.`,
      401,
    )
  }

  challengeStore.delete(challengeId)
  const account = ACCOUNTS.find((a) => a.email === record.email)
  if (!account) return fail('That account is no longer active.', 401)

  const expiresAt = Date.now() + SESSION_TTL_MS
  const token = await hmac(`${account.profile.email}:${expiresAt}`)
  return json({ token, expiresAt, user: account.profile })
}

async function resend(challengeId: string): Promise<Response> {
  const record = challengeStore.get(challengeId)
  if (!record) return fail('This sign-in expired. Start again.', 401)
  if (Date.now() < record.resendAt) {
    return fail('Wait a moment before requesting another code.', 429)
  }
  challengeStore.delete(challengeId)
  return issue(record.email, ACCOUNTS.find((a) => a.email === record.email)!.password)
}

/** Routes a request to its auth handler; shared by Vercel and the dev middleware. */
export async function handleAuthRequest(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (request.method !== 'POST') return fail('Method not allowed', 405)

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return fail('Invalid JSON body', 400)
  }

  if (pathname.endsWith('/auth/login')) {
    const phone = typeof body.phone === 'string' ? body.phone : ''
    const identifier = typeof body.identifier === 'string' ? body.identifier : phone
    const email = typeof body.email === 'string' ? body.email : ''
    const loginIdentifier = identifier || email
    const password = typeof body.password === 'string' ? body.password : ''
    if (!loginIdentifier || !password) return fail('Phone number and password are required', 400)
    return issue(loginIdentifier, password)
  }

  if (pathname.endsWith('/auth/otp/verify')) {
    const challengeId = typeof body.challengeId === 'string' ? body.challengeId : ''
    const code = typeof body.code === 'string' ? body.code : ''
    if (!challengeId || !/^\d{6}$/.test(code)) return fail('Enter the six-digit code', 400)
    return verify(challengeId, code)
  }

  if (pathname.endsWith('/auth/otp/resend')) {
    const challengeId = typeof body.challengeId === 'string' ? body.challengeId : ''
    if (!challengeId) return fail('Sign-in session not found', 400)
    return resend(challengeId)
  }

  return fail('Not found', 404)
}
