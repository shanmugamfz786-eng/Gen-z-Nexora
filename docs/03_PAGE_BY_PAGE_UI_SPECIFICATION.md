# 03 -- Page-by-Page UI Specification

## Design direction

Professional, modern and minimal. Use the Gen Z Neural-X
black/white/electric violet-blue visual identity for company-owned
pages. Client workspaces must use the client's saved logo, company name
and custom colors while retaining accessible contrast and consistent
layout.

## A. Public and authentication pages

### A1. Company portal landing / admin entry

-   Gen Z Neural-X logo.
-   Short portal title and secure login CTA.
-   Do not expose client lists or tenant data publicly.

### A2. Login

-   Email and password.
-   Show/hide password.
-   Forgot password link.
-   Clear validation and generic login failure message.
-   Tenant subdomain determines client workspace; do not allow arbitrary
    tenant switching by editing a form field.

### A3. Accept invitation

-   Validate single-use invitation token server-side.
-   Display invited email and client company name.
-   Set password and confirm password.
-   Show password rules.
-   Mark token consumed atomically after successful setup.

### A4. Forgot/reset password

-   Request reset email.
-   Generic response to avoid account enumeration.
-   Expiring single-use reset token.
-   Invalidate existing sessions after password reset where appropriate.

## B. Admin portal pages

### B1. Admin dashboard

-   Summary cards: total clients, active projects, pending invitations,
    pending approvals.
-   Recent activity.
-   Projects needing attention.
-   No sensitive information in dashboard cards without permission.

### B2. Client list

-   Search and filter by status, profile completion and created date.
-   Columns: company, contact, email, subdomain, status, profile
    progress, created date.
-   Actions: view, edit, resend invitation, suspend, archive.
-   Paginate results server-side.

### B3. Create client

Required fields only: - Client company name. - Client contact person. -
Email. - Phone. On submit show success state with generated subdomain
and invitation status. Prevent duplicate email or slug conflicts with
clear messages.

### B4. Client detail

Tabs: Overview, Profile, Branding, Projects, Documents, Contracts,
Invoices, Activity. Show tenant status, invitation status, profile
completion and subdomain. Sensitive actions require confirmation and
audit logging.

### B5. Employee management

-   Create/invite employee.
-   Assign role and status.
-   Assign client/project access.
-   Deactivate account and revoke sessions.

### B6. Project list

-   Search/filter by client, employee, status and due date.
-   Create project for a selected tenant.
-   Display project status and progress.

### B7. Project detail

Tabs: Overview, Milestones, Team, Documents, Chat, Approvals, Activity.
Show project timeline, owner, assigned employees and client-visible
progress.

### B8. Document centre

-   Tenant/project filters.
-   Category, filename, uploader, date, version and access scope.
-   Upload, preview where safe, download, archive.
-   Never show a cross-tenant file even if filters are manipulated.

### B9. Contracts

-   Create from approved templates.
-   Draft, review, sent, accepted/signed, expired, cancelled statuses.
-   Version history and immutable final version.
-   Use a compliant e-signature provider for legally reliable electronic
    signing.

### B10. Approvals and change requests

-   List pending client decisions.
-   View submitted deliverable and notes.
-   Track approve/request-changes outcome.
-   Change request records scope, estimate, impact and approval.

### B11. Invoices and payments

-   Invoice number, issue date, due date, amount, currency and status.
-   Payment records should be reconciled with provider/webhook evidence.
-   Do not store card details.

### B12. Notifications

-   Invitation, project updates, new messages, uploaded documents,
    approval requests, invoice updates.
-   Per-user read/unread status and notification preferences.

### B13. Audit logs

-   Actor, action, target, tenant, timestamp, request correlation ID and
    safe metadata.
-   Do not log passwords, tokens, secrets or full sensitive file
    contents.

### B14. Settings

-   Company details, email configuration, branding defaults, security
    settings and reserved subdomains.

## C. Client portal pages

### C1. Client dashboard

-   Branded header.
-   Welcome and profile completion prompt.
-   Active project cards.
-   Recent project updates.
-   Pending approvals.
-   Recent documents and unread messages.

### C2. Company profile wizard

Sections: 1. Company details. 2. Contact details. 3. Services and
requirements. 4. Supporting documents. 5. Review and submit. Allow save
draft and resume. Mark optional fields clearly.

### C3. Branding settings

MVP decision: client branding is managed by Admin or submitted by client
for admin approval. Client can upload logo and suggest colors if this
permission is enabled. Validate contrast and image uploads.

### C4. Projects list

-   Project title, code, status, progress, assigned team and due date.
-   Only projects belonging to the signed-in tenant.

### C5. Project detail

Tabs: Overview, Timeline, Documents, Chat, Approvals. - Progress summary
and milestone list. - Client-visible updates. - Project files and
deliverables. - Project conversation. - Approval history.

### C6. Documents

-   Upload files to permitted project/category.
-   View file metadata and version history.
-   Download through authorised short-lived URLs.
-   Display uploader and upload date.

### C7. Project chat

-   Project selector and message timeline.
-   Text, safe attachments, timestamps and read state.
-   Clear empty and error states.
-   Realtime or polling fallback.

### C8. Contracts

-   View contract metadata and versions.
-   Download permitted draft/final documents.
-   Accept/sign only through approved workflow.

### C9. Approvals

-   Pending deliverables.
-   Review details and files.
-   Approve or request changes with comments.
-   Show prior decisions.

### C10. Invoices and payments

-   Invoice list, status, due date and amount.
-   Payment status and receipt where available.
-   Do not imply a payment succeeded until verified by trusted
    backend/provider data.

### C11. Notifications

-   Unread count, notification list and preferences.

### C12. Account settings

-   Profile, password change, session logout and notification
    preferences.

## D. Employee pages

-   Employee dashboard.
-   Assigned clients.
-   Assigned projects.
-   Project detail.
-   Documents.
-   Project chat.
-   Progress and milestones.
-   Deliverable submission.
-   Client requests and approvals.

## UX states required on every page

-   Loading.
-   Empty state.
-   Validation errors.
-   Permission denied.
-   Not found.
-   Network/server error.
-   Success confirmation.
-   Mobile responsive layout.
