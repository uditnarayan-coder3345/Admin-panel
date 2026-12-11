# SUDERSHAN — Admin Console

Standalone administration dashboard for the SUDERSHAN public website. Dark obsidian interface, gold
chakra accent, fully responsive from 390px to desktop.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # type check + production bundle in dist/
npm run preview
```

## Demo accounts

Password for all three: `sudershan`

| Phone | Email | Role | Access |
| --- | --- | --- | --- |
| +91 6370610910 | admin@sudershan.app | Super Admin | Everything |
| +91 9000000002 | editor@sudershan.app | Editor | Content, media, inquiries (no user or settings writes) |
| +91 9000000003 | moderator@sudershan.app | Moderator | Inquiries and user status (read-only content and settings) |

Sessions are token-based; "Keep me signed in" chooses localStorage over sessionStorage.

### Two-step sign-in (server-side OTP over SMS)

Password first, then a six-digit code. The code is generated, hashed (SHA-256) and verified on the
server in `api/_lib/otp.ts` and delivered by SMS through Twilio; the browser never sees it when a
transport is configured. Codes expire after five minutes, allow five attempts and can be resent
after 30 seconds. Sessions are HMAC-signed tokens valid for eight hours.

Endpoints (Vercel serverless functions, also mounted in `vite.config.ts` for dev):
`POST /api/auth/login` (credentials → challenge),
`POST /api/auth/otp/verify` (`challengeId`, `code` → session), `POST /api/auth/otp/resend`.

Environment (see `.env.example`): `VITE_API_BASE_URL=/api`, `TWILIO_ACCOUNT_SID`,
`TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, `OTP_SIGNING_SECRET` (required in production). Without
Twilio credentials in development only, the code is shown on the OTP screen under "Dev build" so the
flow stays testable; in production a missing transport is a hard error. Challenges are held in
process memory — swap `challengeStore` for KV/Redis before multi-instance traffic.

## What is inside

- **Overview** — KPIs, traffic and device charts (Recharts), content mix, inquiry pipeline, live
  activity feed.
- **Content** — hero/banner/announcement/featured blocks with draft, published and scheduled states,
  featured flag, slug generation, quick publish/unpublish, delete confirmation, CSV export.
- **Media library** — image/document/video grid with previews, alt-text editing, upload flow, URL
  copy, filters and pagination.
- **Users** — member records with tier and status management, suspend/activate, removal, export.
- **Inquiries** — contact, booking and partnership messages with triage states, reply/call links,
  search and filters.
- **Settings** — site metadata, social links, maintenance mode and the intro-animation controls
  (mode, duration, chakra spin, reduced-motion respect) with a live preview.

## Backend integration

Everything runs against a bundled in-memory service out of the box (`src/api/mockDb.ts`), so every
flow is demonstrable before a backend exists. Point the console at a real API with environment
variables (see `.env.example`):

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | REST base, e.g. `https://api.sudershan.app`. Enables live mode. |
| `VITE_SITE_URL` | Public site link in the shell and settings. |
| `VITE_MAIN_SITE_WEBHOOK_URL` | Webhook called after every write so the public site revalidates. |
| `VITE_WEBHOOK_SECRET` | Sent as `x-sudershan-secret` with the webhook. |

Expected REST surface: `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `GET/POST /content`,
`PATCH/DELETE /content/:id`, same for `/media`, `/users`, `/inquiries`, `GET/PUT /settings` and
`GET /dashboard/metrics`. List endpoints accept `page`, `pageSize`, `search`, `status` and return
`{ items, total, page, pageSize }`.

Webhook payload:

```json
{ "event": "content.updated", "payload": { "type": "content.updated", "id": "cnt_01", "status": "published" }, "at": "2026-01-01T00:00:00.000Z" }
```

The shell shows the sync state in the top bar so a failed revalidation is visible immediately.

## Structure

```
src/
  api/        types, fetch client + webhook, service layer, in-memory store
  auth/       session context and route guard
  components/ layout shell, UI primitives, toasts, chakra emblem, reactbits/ (animation), auth/ (OTP field)
  lib/        permissions matrix, formatters, CSV, sync store
  pages/      overview, content, media, users, inquiries, settings, auth/login
```

Role permissions live in `src/lib/permissions.ts`. Adding a capability means adding it to the
`Permission` union in `src/api/types.ts` and to each role's list.
