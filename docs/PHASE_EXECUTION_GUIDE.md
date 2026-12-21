# Phase-by-Phase Execution Guide

Project: Gen Z Neural-X Reusable Multi-Client Portal

## Fixed technology baseline
Next.js App Router + TypeScript (frontend and backend), TiDB + Prisma, Cloudinary for image assets, Resend for transactional email, private object storage for confidential documents, Tailwind CSS, Zod. Realtime provider is intentionally provider-neutral until selected; use secure polling fallback first.

## How to run
1. Open the existing project repository in Antigravity.
2. Extract and provide only the next phase ZIP/prompt.
3. Tell Antigravity to inspect existing code before changing it.
4. Implement only that phase; run lint, typecheck and relevant tests.
5. Review changed files and test results.
6. STOP. Do not start the next phase until the user explicitly approves.
7. Keep `.env` and all secrets out of prompts, commits and ZIPs.

## Phase order
01 Foundation & auth → 02 Admin/client provisioning → 03 Client onboarding → 04 Branding → 05 Projects → 06 Documents → 07 Chat → 08 Contracts/approvals/billing → 09 QA/production.

## Mandatory global rules
- Tenant isolation is enforced server-side for every request, query, upload, download, chat subscription, export and background job.
- Never trust tenant IDs from browser input. Resolve hostname + authenticated membership.
- Master Admin bootstrap is one-time, server-side, no default password, MFA required.
- Client invitation tokens are hashed, expiring and single-use.
- Cloudinary is for image assets; confidential documents remain private.
- DNS wildcard/TLS depends on the chosen host and must be verified using provider-supplied DNS values.
- No production deployment while critical tenant-isolation tests fail.
