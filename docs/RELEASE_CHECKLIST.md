# Production Release Checklist — Gen Z Neural-X Multi-Client Portal

## 1. Automated Code & Security Gates (Verified Locally)
- [x] Prisma schema validation (`prisma validate`) passes across all Phases 1–8 models.
- [x] TypeScript strict check (`pnpm run typecheck`) passes with 0 errors.
- [x] ESLint (`pnpm run lint`) passes with 0 errors.
- [x] Next.js production build (`pnpm run build`) succeeds.
- [x] Unit, integration, and cross-tenant isolation test suite (`pnpm run test`) passes.
- [x] No `.env`, plaintext passwords, or API secrets committed to source control.
- [x] `ABLY_API_KEY` is server-only; frontend uses `Ably.Realtime({ authCallback })`.
- [x] `CRON_SECRET` verified with timing-safe comparison on `/api/internal/outbox/retry`.

## 2. Pre-Production Infrastructure Gates (Required Before Go-Live)
- [ ] **TiDB Database:** Configure `DATABASE_URL` in hosting secret manager, run `pnpm exec prisma migrate deploy` against staging/production TiDB, and verify automated backup + restore drill.
- [ ] **Master Admin Bootstrap:** Run `pnpm run bootstrap:admin` once on the server, enroll TOTP MFA, and remove `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_SETUP_SECRET` from environment.
- [ ] **Wildcard DNS & TLS:** Configure `portal.genzneuralx.com` and `*.portal.genzneuralx.com` on hosting provider, verify wildcard TLS certificate, and test Tenant A, Tenant B, unknown slug, reserved slug, and spoofed `Host` headers.
- [ ] **Ably Live Test:** Set `ABLY_API_KEY` and `CRON_SECRET` (Vercel Pro/Enterprise for `* * * * *` cron, or run `pnpm run worker:outbox`), and perform a live two-browser real-time chat test across two separate client accounts.
- [ ] **Email (Resend):** Set `RESEND_API_KEY`, `EMAIL_FROM`, and verify sending domain SPF/DKIM/DMARC.
- [ ] **Images & Private Storage:** Set `CLOUDINARY_*` (logos/public-safe images) and `PRIVATE_STORAGE_*` (S3-compatible private bucket for confidential documents).
- [ ] **Payment Webhooks & Monitoring:** Set `PAYMENT_WEBHOOK_SECRET` and `SENTRY_DSN`; configure alerts for 5xx errors, auth failures, and `FAILED` outbox rows (`/api/admin/outbox`).
