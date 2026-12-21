# 13 -- Implementation Decisions and Integration Setup

## Approved core stack
- Frontend: Next.js App Router + TypeScript.
- Backend: Next.js Route Handlers/server-side services in the same application. Never expose database, Cloudinary API secret, email keys or privileged logic to the browser.
- Database: TiDB accessed through Prisma. Before implementation, verify the selected TiDB Serverless/Cloud deployment's current Prisma connector and migration support; use supported MySQL-compatible features only.
- Images: Cloudinary for public-safe brand logos, avatars and non-confidential project imagery. Keep Cloudinary API secret server-only. Generate signed upload parameters on the server after tenant/role checks; persist provider asset ID, tenant ID, resource type and ownership metadata.
- Confidential documents: use private S3-compatible object storage (or a verified Cloudinary authenticated/private delivery configuration if the team explicitly validates access-control behavior). Do not place contracts, invoices, identity documents or confidential uploads in public Cloudinary delivery.
- Email: Resend (or equivalent transactional email provider) for invitations and notifications.
- Realtime: Ably (`ably` SDK) is the selected realtime provider for Phase 7. Server-side token auth issues short-lived, read-only `TokenRequest`s scoped to `private:tenant:{tenantId}:project:{projectId}` after verifying tenant status, membership, and project access. Messages are persisted in TiDB (with a `realtime_outbox` retry table) before publishing Ably events. Polling is retained only as an explicit fallback when `ABLY_API_KEY` is unset or Ably is unavailable.
- Validation: Zod; UI: Tailwind CSS; monitoring: Sentry or equivalent.

## Master Admin bootstrap (mandatory, no default password)
1. Create a one-time CLI/bootstrap command that runs only in a trusted server environment.
2. Require `BOOTSTRAP_ADMIN_EMAIL` and a one-time strong secret or interactive password input; never put a default password in source control. Prefer generating a single-use setup URL/token, storing only its hash, with short expiry.
3. The command must refuse to run if an active Master Admin already exists, and must be idempotent/safely fail on repeated execution.
4. Require MFA enrollment at first sign-in before privileged actions. Record bootstrap in audit logs.
5. Remove/disable bootstrap secret after use; document recovery as an audited operational procedure, not a public endpoint.
6. Do not seed demo admin credentials in production or print secrets to logs.

## Invitation email integration
- Use Resend with `RESEND_API_KEY`, `EMAIL_FROM`, `APP_BASE_DOMAIN`, and verified sending domain.
- Build invitation URL from a trusted configured base domain plus validated tenant slug; do not trust request Host to construct email links.
- Store token hash only; 24-72 hour expiry; atomic single-use consumption; resend revokes older tokens.
- Email delivery failure must leave a recoverable pending invitation and an auditable retry state; never mark invitation delivered without provider confirmation.

## Cloudinary setup
- Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` server-side.
- Browser uploads must use server-generated, short-lived signed parameters or a server-mediated upload; enforce tenant ownership, resource type, file size and allowed formats.
- Restrict upload folders/naming to generated tenant identifiers; never accept arbitrary public IDs from the client.
- Persist asset ID and metadata in TiDB. On deletion, verify tenant ownership before calling Cloudinary destroy.
- Use `resource_type=image` for logos/avatars/images. Do not treat Cloudinary as a substitute for a private document vault unless authenticated delivery and authorization are tested end-to-end.

## Wildcard subdomain deployment checklist
- Choose and verify the exact production base domain; proposed pattern: `portal.genzneuralx.com` and `{slug}.portal.genzneuralx.com`.
- Add the apex portal hostname and wildcard hostname to the hosting provider; confirm the plan supports wildcard custom domains.
- At DNS provider, configure the provider-prescribed wildcard record for `*.portal.genzneuralx.com` (typically CNAME to hosting target; do not guess target). Configure `portal.genzneuralx.com` separately if required.
- Complete provider domain verification and wildcard TLS certificate issuance. Confirm certificate covers a real tenant subdomain.
- Enforce HTTPS, trusted proxy/host handling, allowed host list and reserved slugs. Reject unknown tenants.
- Test tenant A and B hostnames, unknown slug, reserved slug, suspended tenant and spoofed Host/X-Forwarded-Host.
- Do not go live until DNS propagation, TLS, invitation links and tenant isolation tests pass.

## Environment variable names (names only; never commit values)
`DATABASE_URL`, `AUTH_SECRET`, `APP_BASE_DOMAIN`, `APP_BASE_URL`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_SETUP_SECRET` (temporary only), `RESEND_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `PRIVATE_STORAGE_ENDPOINT`, `PRIVATE_STORAGE_REGION`, `PRIVATE_STORAGE_BUCKET`, `PRIVATE_STORAGE_ACCESS_KEY`, `PRIVATE_STORAGE_SECRET_KEY`, `ABLY_API_KEY`, `CRON_SECRET`, `SENTRY_DSN`.

## Ably outbox retry worker & deployment configuration
1. **Scheduled HTTP Cron (Vercel):** [vercel.json](file:///e:/Nexora/vercel.json) configures `GET /api/internal/outbox/retry` on a daily schedule (`0 0 * * *`) so deployments succeed on **Vercel Hobby** plans. On **Vercel Pro or Enterprise**, you can tighten the schedule to `* * * * *` (every minute). Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` using the standard `CRON_SECRET` environment variable (minimum 16 chars, verified via timing-safe comparison).
2. **Standalone Worker CLI / External Cron (Sub-minute retries on Hobby / Docker / VM / Kubernetes):** For every-minute or 5-second retries on Vercel Hobby or self-hosted infrastructure, run `pnpm run worker:outbox` (polls every 5s) or `pnpm run worker:outbox -- --once`, or trigger `GET /api/internal/outbox/retry` from an external scheduler with `Authorization: Bearer <CRON_SECRET>`. The standalone worker connects directly to TiDB via `DATABASE_URL` and does not require `CRON_SECRET`.
3. **Concurrency & Idempotency:** Workers claim due `PENDING` rows (or stale `PROCESSING` locks older than 2 minutes) via optimistic compare-and-swap (`status` + `lockedAt`). Ably publishes include `outbox.id` as the Ably message ID for idempotent deduplication.
4. **Monitoring & Recovery:** Master Admin can inspect `PENDING`/`FAILED` counts via `GET /api/admin/outbox` and safely requeue `FAILED` events via `POST /api/admin/outbox/requeue` without losing persisted TiDB messages.

## Acceptance gates
- No default or hardcoded admin credentials.
- No public confidential document URLs.
- Tenant-scoped signed image uploads and delete operations.
- Email invitation lifecycle tested including provider failure.
- Realtime adapter has authenticated subscribe/publish authorization and polling fallback.
- Wildcard DNS/TLS tested against actual hosting provider before production.
