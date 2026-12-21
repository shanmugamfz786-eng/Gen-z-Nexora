# 02 -- Architecture and Tenant Isolation

## 1. Architecture

Use one Next.js application, one backend/API layer and a shared TiDB
database. Each client is represented by a tenant record. Each tenant has
a unique subdomain and branding configuration.

Example: - `portal.genzneuralx.com` -- company/admin entry. -
`acme.portal.genzneuralx.com` -- Acme client workspace. -
`northstar.portal.genzneuralx.com` -- Northstar client workspace.

Do not deploy a separate codebase or database for every client in the
normal MVP.

## 2. Request resolution

1.  Read the request host on the server.
2.  Parse the left-most subdomain using a trusted host parser.
3.  Reject unknown, reserved or suspended tenant slugs.
4.  Resolve the tenant record from the database.
5.  Authenticate the user.
6.  Verify the user is a member of the resolved tenant and has the
    required role.
7.  Apply tenant scope to every query and storage operation.
8.  Return only authorised data.

Never trust a `tenantId` supplied by browser form data, query string or
request body as proof of access.

## 3. Tenant isolation strategy

-   Every tenant-owned table contains `tenant_id`.
-   Use composite indexes and, where possible, composite foreign-key
    constraints to prevent cross-tenant relationships.
-   Create a server-side tenant context from the authenticated session
    and resolved hostname.
-   Query through tenant-scoped repository/service functions.
-   Do not expose unrestricted database clients to route handlers.
-   Check tenant and project membership before every read, write,
    download, export or realtime subscription.
-   Include tenant scope in cache keys and invalidate caches on
    tenant-aware keys.
-   Scope background jobs, email links and notification recipients to
    the tenant.
-   Ensure search indexes and analytics queries are tenant-filtered.

## 4. Subdomain and DNS

Configure wildcard DNS for `*.portal.genzneuralx.com` to the application
hosting platform. Configure wildcard TLS/HTTPS. The platform must
support wildcard domains and host-based routing. Verify the hosting
provider's wildcard-domain requirements before choosing the final
deployment plan.

Reserve system slugs such as `www`, `admin`, `api`, `portal`, `support`,
`mail`, `assets`, `status` and `auth`. Slugs must be lowercase, URL-safe
and unique.

## 5. Identity model

Use a global `users` table and `tenant_members` join table. The same
employee may be associated with multiple tenants. The MVP allows one
active client-primary member per tenant. Keep the membership model
extensible for future multiple client users.

Master Admin is a global role and must not be represented as a client
tenant member. Employee access is controlled by explicit assignments.

## 6. File storage

Store file bytes in private object storage, not as public files in the
application repository. Database stores metadata and storage object
keys. Generate short-lived signed URLs only after server-side
authorisation. Use unguessable object keys and never accept a
client-provided storage key without ownership validation.

## 7. Realtime chat

Realtime connections must authenticate the user and verify
tenant/project access before joining a room. Room identifiers should
include tenant and project identifiers. Re-check permission when sending
and retrieving messages. Do not rely on an opaque room name as a
security boundary.

## 8. Recommended module boundaries

-   `auth`: login, password reset, invitation.
-   `tenants`: tenant provisioning and subdomain resolution.
-   `members`: user membership and assignments.
-   `branding`: tenant theme and logo.
-   `projects`: projects, milestones and progress.
-   `documents`: metadata, upload, download and versions.
-   `chat`: conversations, messages and attachments.
-   `contracts`: agreements and versions.
-   `approvals`: deliverables and change requests.
-   `billing`: invoices and payment records.
-   `notifications`: in-app and email notifications.
-   `audit`: security and business activity.


## 9. Hostname deployment and bootstrap
Use the exact wildcard DNS/TLS process in `13_IMPLEMENTATION_DECISIONS_AND_INTEGRATIONS.md`. Wildcard DNS is not authorization. Trust only host values validated against the hosting provider/proxy configuration and allowlist. Master Admin bootstrap must be a one-time server-side operation; no default password.
