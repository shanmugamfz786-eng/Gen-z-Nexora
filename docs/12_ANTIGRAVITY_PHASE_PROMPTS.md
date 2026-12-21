# 12 -- Antigravity Phase Prompts

Run one prompt at a time. Review and test before continuing.

## Prompt 1 -- Foundation

Read `01`, `02`, `04`, `05`, `06` and `10`. Set up Next.js App Router
with TypeScript, Prisma and TiDB connectivity. Verify TiDB/Prisma
compatibility before committing to unsupported features. Add lint,
typecheck, environment validation, structured error handling and initial
migrations for users, tenants, tenant members and audit logs. Implement
secure session authentication and a tenant resolver based on validated
hostnames. Reject unknown and reserved tenant slugs. Add tests proving a
client cannot access a different tenant. Do not implement unrelated
modules yet.

## Prompt 2 -- Admin and client provisioning

Read requirements and security documents. Implement Master Admin
login/dashboard, client list and the four-field Create Client form:
company name, contact person, email and phone. On submit, create tenant
and invited user transactionally, generate a collision-safe slug,
reserve the subdomain, create a hashed single-use invitation token with
expiry, send invitation email and write audit log. Add resend/revoke
invitation. Do not send plaintext passwords. Add duplicate and failure
tests.

## Prompt 3 -- Client invitation and onboarding

Implement accept-invitation, password setup and client login. Add client
profile wizard with draft save/resume, validation, submit and admin
review/request-changes. Ensure tenant context is derived from subdomain
and membership. Add tests for expired/reused invitation tokens and
cross-tenant profile access.

## Prompt 4 -- Branding

Implement tenant branding settings: display name, logo and
primary/secondary/accent colors. Validate hex colors and logo file
types/sizes. Store logo privately and serve safely. Apply tenant CSS
variables only after tenant resolution. Keep Gen Z Neural-X branding for
admin pages. Test contrast and malicious upload handling.

## Prompt 5 -- Projects and milestones

Implement admin project creation, employee assignment, project
list/detail, milestones, progress and activity history. Client can view
only their tenant projects and permitted project information. Employee
can access only assigned projects. Add role and tenant isolation tests.

## Prompt 6 -- Documents

Implement private object-storage upload and download. Add upload intent,
completion verification, MIME/signature checks, size limits,
quarantine/scanning state, document metadata, categories, visibility and
version history. Verify tenant/project permission before creating or
returning signed URLs. Add cross-tenant and expired-link tests.

## Prompt 7 -- Project chat

Implement one conversation per project, messages, attachments,
timestamps, unread state and notifications. Authenticate realtime
subscriptions and verify tenant/project membership before joining or
sending. If realtime provider is not configured, provide a documented
polling fallback. Add cross-tenant room tests.

## Prompt 8 -- Contracts, approvals and billing

Implement contract drafts and immutable versions, PDF/DOCX generation,
approval requests, client decisions, change requests, invoices and
payment status. Do not claim legal electronic signature without
integrating a compliant provider. Verify payment webhooks server-side
and use idempotency. Add audit events and transition tests.

## Prompt 9 -- QA and production readiness

Run unit, integration and end-to-end tests. Test every tenant-owned
resource against cross-tenant access. Test roles, subdomains, uploads,
chat, notifications, exports and cache scoping. Verify wildcard DNS/TLS,
environment secrets, backup and restore, monitoring, responsive layouts
and accessibility. Produce a release checklist and report any unresolved
security issue. Do not deploy production if a critical tenant-isolation
test fails.
