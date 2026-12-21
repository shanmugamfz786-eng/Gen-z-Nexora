# 07 -- Development Plan

## Delivery strategy

Build in small phases. Each phase must compile, pass its tests and be
reviewed before starting the next. Use Git branches and database
migrations. Avoid implementing every feature in a single Antigravity
prompt.

## Phase 0 -- Discovery and technical proof

-   Confirm TiDB version and Prisma compatibility.
-   Verify hosting provider supports wildcard subdomains and TLS.
-   Select private object storage.
-   Select email provider.
-   Decide chat transport (managed realtime provider or WebSocket
    service).
-   Create environment separation: local, staging and production.

**Exit criteria:** architecture decisions documented and a minimal
connection proof succeeds.

## Phase 1 -- Foundation

-   Create Next.js TypeScript project.
-   Install UI, validation and ORM dependencies.
-   Configure Prisma and TiDB.
-   Add database migrations.
-   Add global error handling and logging.
-   Implement authentication/session foundation.
-   Implement tenant resolver and permission service.

**Exit criteria:** secure login skeleton; unknown subdomains rejected;
tenant context derived server-side.

## Phase 2 -- Admin and client provisioning

-   Admin dashboard shell.
-   Client list.
-   Four-field create-client form.
-   Slug generation and collision handling.
-   Tenant and user creation transaction.
-   Invitation email and accept-invitation flow.
-   Resend/revoke invitation.
-   Audit events.

**Exit criteria:** admin can provision a tenant and client can activate
account.

## Phase 3 -- Client profile and branding

-   Client onboarding wizard.
-   Draft save/resume.
-   Profile submission and admin review.
-   Logo upload and validation.
-   Brand color editor and preview.
-   Tenant-aware theme application.

**Exit criteria:** client subdomain renders its own branding and profile
is reviewable.

## Phase 4 -- Projects and milestones

-   Admin creates projects.
-   Employee assignment.
-   Project detail pages.
-   Milestone CRUD and status.
-   Progress updates and activity feed.
-   Client read-only project overview.

**Exit criteria:** only assigned employees and the correct tenant client
can access each project.

## Phase 5 -- Documents and chat

-   Private upload flow.
-   File validation and quarantine.
-   Document metadata and version history.
-   Authorised download flow.
-   Project conversations and messages.
-   Realtime notification or polling fallback.
-   Chat attachments.

**Exit criteria:** cross-tenant document and chat tests pass.

## Phase 6 -- Contracts, approvals and billing

-   Contract templates and versions.
-   PDF/DOCX generation.
-   Deliverable approval flow.
-   Change request flow.
-   Invoice records and payment status.
-   Payment provider integration only after webhook verification design.

**Exit criteria:** approval and invoice state transitions are auditable.

## Phase 7 -- QA and deployment

-   Unit, integration and end-to-end tests.
-   Tenant isolation suite.
-   Accessibility and responsive checks.
-   Performance checks.
-   Staging deployment.
-   Wildcard DNS/TLS verification.
-   Backup and restore test.
-   Production deployment and monitoring.

## Suggested schedule

One focused developer: approximately 8--10 weeks for a usable first
release, depending on chat, storage, hosting and document-generation
integrations. This is an estimate, not a delivery guarantee.

## Definition of done for each feature

-   UI states complete.
-   Input validation exists.
-   Backend authorisation exists.
-   Tenant scoping exists.
-   Audit logging added where required.
-   Unit/integration tests pass.
-   No secrets in source control.
-   Responsive and accessible.
-   Documentation updated.
