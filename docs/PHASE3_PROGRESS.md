# Phase 3 — Ready for strangers

Accounts, anti-abuse, legal pages and monitoring, before the public launch. Hosting stays as it
is (Render free + Vercel Hobby + Neon free). One PR per step, merged once CI is green.

Decisions (2026-12-18):
- Registrations are already open to everyone in production → anti-abuse first.
- E-mails: **Resend** (free: 3,000 / month, 100 / day), sender on `hsktrainer.com`.
- Identity: non-professional publisher (free site) → legal notice lists the hosts only; the
  privacy policy names Ivann Vasic as data controller with a contact e-mail (no address, no
  phone). To revisit at phase 6 (paid plans = professional publisher).
- Contact: Ivann's personal Gmail (shown on the legal pages).
- Database: Neon, AWS us-east-1 (Virginia) → stated in the privacy policy.

## Environment variables (new)

| Where | Name | Secret | Step |
|---|---|---|---|
| Render | `RATE_LIMITS_ENABLED` | no (default `true`) | 1 |
| Render | `RESEND_API_KEY` | yes | 4 |
| Render | `TURNSTILE_SECRET_KEY` | yes | 5 |
| code (or Vercel) | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = `0x4AAAAAAG1uyUdefWXdo2cC` (default in code) | no | 5 |
| code (defaults) | `GOOGLE_CLIENT_ID` / `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = `829708139855-sbiqnerk0ielcsh3r3a2lorrs6m1dchs.apps.googleusercontent.com` | no | 6 |
| code (defaults) | `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` (Sentry EU, projects hsk-api / hsk-web) | no | 7 |

## Steps

- [x] 1. Per-IP request limits
- [x] 2. Account deletion + data export (GDPR)
- [x] 3. Legal pages (privacy, terms, legal notice) + links + acceptance at sign-up
- [x] 4. E-mails: address verification + forgotten password (Resend)
- [x] 5. CAPTCHA (Cloudflare Turnstile) on sign-up, sign-in, forgotten password
- [x] 6. Sign in with Google
- [x] 7. Monitoring: Sentry (API + site), outage alerts, automatic database backups
- [x] 8. Final verification, docs (DEPLOYMENT.md), deploy

## Log
- 2026-12-18: step 1 — `app/core/rate_limit.py`: in-memory sliding windows per (bucket, IP).
  Client IP from `True-Client-IP` / `CF-Connecting-IP` (Cloudflare in front of Render;
  `X-Forwarded-For` is spoofable on Render). Buckets: global 600/min (middleware, health checks
  skipped), register 10/h, login 20/10 min, email 5/h (for step 4), claude 150/h per IP across
  accounts (inside `enforce_quota`). 429 + `Retry-After`, message EN/FR. Off in tests except
  tests/test_rate_limit.py.
- 2026-12-18: step 2 — `account_data_service.py` finds every table with a `user_id` FK to
  `users` (new tables are covered automatically). `GET /v1/account/export` (JSON attachment,
  no password hash) and `DELETE /v1/account` (password, or the e-mail for accounts without one;
  rows deleted explicitly, not relying on ON DELETE CASCADE). `has_password` added to the user.
  Account page: "Your data" section (download, delete with confirmation).
- 2026-12-18: step 3 — /privacy, /terms, /legal (EN/FR, `components/legal/`, facts in
  `lib/legal.ts`). Legal notice: non-professional publisher (LCEN art. 1-1), hosts only.
  Privacy policy: controller named, processors listed (incl. those of steps 4–7), US transfers,
  rights + Account page buttons, CNIL, storage (no cookie banner needed), age 15. Shared footer
  on landing and legal pages, compact links under app pages, acceptance line on sign-up.
- 2026-12-18: step 4 — `email_service.py`: Resend over HTTPS (no SDK), signed one-purpose
  links (verify 3 days, tied to the address; reset 1 h, tied to the password hash so single
  use), EN/FR HTML + text e-mails, logged instead of sent without `RESEND_API_KEY`.
  `users.email_verified_at` (migration 0014; existing accounts marked verified). Endpoints:
  verify-email, resend-verification (5/h/IP), forgot-password (same answer for unknown
  addresses), reset-password (signs in). Confirmation is only required once RESEND_API_KEY is
  set (`verification_required()`, exposed as `email_verification_required` for the banner). Access tokens must now be `type: access` (links can't
  be used as sessions). Claude features need a confirmed address (`REQUIRE_VERIFIED_EMAIL`,
  admins exempt). Frontend: /verify-email, /forgot-password, /reset-password, banner on app
  pages with "send again", "Forgot your password?" on sign-in.
- 2026-12-18: step 5 — `captcha_service.require_human` (siteverify with the client IP) on
  register, login, forgot-password; skipped without `TURNSTILE_SECRET_KEY`; Cloudflare outage =
  let through (logged). Frontend `useTurnstile()` (explicit render, theme auto, page language,
  reset after a failed submission); site key in code, overridable by env.
- 2026-12-18: step 7 (part) — nightly encrypted backup workflow (`backup.yml`, pg_dump 17 in
  docker, gpg AES-256, artifact 30 days; needs BACKUP_DATABASE_URL + BACKUP_PASSPHRASE secrets).
  Outage alerts: cron-job.org failure notifications (DEPLOYMENT.md §5). Sentry still to do.
- 2026-12-18: step 6 — `POST /v1/auth/google` with the Google Identity Services ID token,
  checked by Google's tokeninfo (aud = our client ID, issuer, email_verified). Finds the account
  by `google_sub`, else links an existing account with the same address, else creates one
  without password (migration 0015: password optional, `google_sub` unique). Google accounts
  are confirmed. Password login refuses accounts without password; "forgot password" can add
  one. Frontend `GoogleSignIn` (Google's own button, popup) on sign-in and sign-up.
- 2026-12-18: step 7 done — Sentry. API: `app/core/monitoring.py`, sentry-sdk 3 (pinned <4:
  `send_default_pii` no longer exists, `data_collection` used instead), no tracing, nothing
  personal (no user info/cookies/headers/bodies/query strings/local variables/AI texts), only
  the account id; `before_send` scrubs again. Website: `@sentry/browser` (client errors +
  error boundaries), same options, only navigation breadcrumbs, tokens stripped from URLs.
  Privacy policy: Sentry data stored in Germany.
- 2026-12-18: step 8 — backend 247 tests, frontend 197 tests, production build OK; browser run
  (FR, phone) of sign-up → data download → forgot password → reset link → confirm link →
  account deletion. After deletion the user lands on /signin (the app layout redirects signed-out
  visitors there). Unsent e-mails logged at WARNING (visible in local logs). French
  non-breaking spaces before ! ? : in the new texts.
  To do by Ivann: RESEND_API_KEY + TURNSTILE_SECRET_KEY on Render, backup secrets on GitHub,
  cron-job.org failure notifications, "Prevent storing IP addresses" in both Sentry projects,
  real-life checks of e-mails, CAPTCHA and Google sign-in.
