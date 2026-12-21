# 10 -- Deployment and Environment

## 1. Environments

Maintain separate local, staging and production environments. Use
separate databases, storage buckets and credentials.

## 2. Required services

-   Next.js hosting that supports wildcard custom domains.
-   TiDB database.
-   Private S3-compatible object storage.
-   Transactional email provider.
-   Optional realtime service.
-   Error monitoring and structured logging.

## 3. DNS and subdomains

-   Main portal: `portal.genzneuralx.com`.
-   Client pattern: `{tenant-slug}.portal.genzneuralx.com`.
-   Configure wildcard DNS to the selected hosting provider.
-   Configure wildcard TLS certificate.
-   Verify provider domain ownership and wildcard support.
-   Reserve system subdomains.
-   Never route a tenant based only on an unvalidated raw Host header if
    proxy trust is misconfigured.

## 4. Environment variables

Create `.env.example` with names only, no real secrets: -
`DATABASE_URL` - `AUTH_SECRET` - `APP_BASE_DOMAIN` - `APP_BASE_URL` -
`EMAIL_API_KEY` - `EMAIL_FROM` - `OBJECT_STORAGE_ENDPOINT` -
`OBJECT_STORAGE_REGION` - `OBJECT_STORAGE_BUCKET` -
`OBJECT_STORAGE_ACCESS_KEY` - `OBJECT_STORAGE_SECRET_KEY` -
`REALTIME_URL` (if required) - `REALTIME_SECRET` (if required) -
`SENTRY_DSN` (optional)

Never commit `.env`, credentials, private keys or production tokens. Use
hosting secret manager.

## 5. Deployment pipeline

1.  Run lint, typecheck and tests.
2.  Run database migration in a controlled release step.
3.  Deploy staging.
4.  Run smoke tests and tenant isolation suite.
5.  Verify DNS/TLS and invitation email.
6.  Approve production release.
7.  Deploy and monitor.
8.  Verify backup schedule and restore readiness.

## 6. Database operations

-   Use migrations, not manual production schema edits.
-   Back up before risky migrations.
-   Test migrations against staging data volume.
-   Plan rollback or forward-fix procedure.
-   Monitor connection pool and query latency.

## 7. Operational monitoring

Monitor application errors, authentication failures, invitation
delivery, upload failures, chat delivery, database availability, storage
availability, background job failures and suspicious cross-tenant access
attempts.


## 8. Cloudinary and private documents
Cloudinary is used for logos, avatars and safe image assets. Confidential files require private object storage or validated authenticated Cloudinary delivery; backend authorization must precede every signed URL. See integration setup document.

## 9. Master Admin and wildcard release gate
Complete the one-time secure Master Admin bootstrap and verify wildcard DNS/TLS against the selected host. Do not guess DNS targets: use the values shown by the hosting provider. Test real tenant subdomains, unknown/reserved slugs and Host-header spoofing before production.
