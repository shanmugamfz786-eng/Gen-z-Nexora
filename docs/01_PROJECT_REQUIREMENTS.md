# 01 -- Project Requirements

## 1. Product overview

**Product:** Gen Z Neural-X Multi-Client Management Portal\
**Product type:** Secure multi-tenant web application\
**Primary users:** Gen Z Neural-X Master Admin, employees and client
primary users.

## 2. Business goals

-   Centralise client onboarding, project communication and delivery.
-   Provision a client workspace without deploying a new website for
    each client.
-   Give each client a dedicated branded subdomain.
-   Keep client data isolated.
-   Provide a traceable record of documents, messages, project updates
    and approvals.

## 3. User roles

### Master Admin

Global company operator. Can create and manage tenants, employees,
assignments, projects, branding, contracts, invoices, platform settings
and audit reports.

### Employee

Company team member. Access only assigned tenants and projects. Can
update project progress, upload deliverables, participate in project
chats and respond to client requests.

### Client Primary User

One active primary login per client in the first release. Can access
only their own tenant and authorised projects, complete the company
profile, upload and download authorised files, chat, view progress and
respond to approvals.

## 4. Client creation requirements

Admin must create a client using only these required fields: 1. Client
company name. 2. Client contact person. 3. Email address. 4. Phone
number.

On submission, the system must: - Validate and normalise the fields. -
Create a tenant in `PENDING_INVITATION` status. - Create or associate a
user identity in `INVITED` status. - Generate a unique, reserved
subdomain slug. - Create a single-use, expiring invitation token. - Send
an invitation email containing a secure setup link. - Record the action
in the audit log.

Do not email a permanent password. The client sets their password using
the invitation flow.

## 5. Client onboarding requirements

After accepting the invitation, the client must complete a guided
profile: - Registered company name and address. - Website and
business/industry details. - GST number (optional; only collect if
needed). - Contact person's designation and optional alternate contact
details. - Service required and project requirements. - Expected
timeline and optional budget. - Reference documents and attachments.

The client can save a draft and continue later. Required fields must be
clearly identified. Admin can review, approve or request corrections.
Store onboarding status and review history.

## 6. Branding requirements

Each tenant can configure: - Company display name. - Logo. - Primary,
secondary and accent colors. - Optional favicon. - Login and portal
header identity.

Validate color values. Restrict logo upload to safe image formats, size
limits and malware scanning. Use CSS variables at runtime. Never allow
uploaded SVG to execute scripts; rasterise or sanitise SVG if SVG is
supported.

## 7. Functional modules

### Admin

-   Dashboard and operational summary.
-   Client management.
-   Employee management.
-   Client and project assignments.
-   Project management and milestones.
-   Document management.
-   Project-wise chat.
-   Contracts and versions.
-   Approvals and change requests.
-   Invoices and payment status.
-   Notifications.
-   Audit logs and settings.

### Client

-   Branded dashboard.
-   Company profile/onboarding.
-   Projects and project details.
-   Progress and milestones.
-   Documents and upload.
-   Project-wise chat.
-   Contracts.
-   Deliverable approvals and change requests.
-   Invoices/payment status.
-   Notifications and account settings.

### Employee

-   Assigned client list.
-   Assigned project list.
-   Project progress and milestones.
-   Documents and deliverables.
-   Project chat.
-   Client requests and approvals.

## 8. Non-functional requirements

-   Responsive desktop, tablet and mobile UI.
-   Accessible forms, keyboard navigation and visible focus.
-   Server-side authorisation for every protected operation.
-   Tenant isolation across database, storage, search, chat, exports and
    notifications.
-   Secure session handling and password hashing.
-   Auditability and operational monitoring.
-   Backup and tested restore process.
-   Reasonable performance for growing tenant and project counts.

## 9. Out of scope for initial MVP

-   Multiple client logins per tenant.
-   Native mobile apps.
-   AI assistant.
-   Video meetings.
-   Custom client-owned domains.
-   Automated accounting integrations.
-   Legally binding e-signature unless a verified provider is
    integrated.

## 10. Key business rules

-   One tenant has one primary client login in MVP.
-   A company employee may be assigned to multiple tenants/projects.
-   A client can see only their own tenant data and authorised projects.
-   Client suggestions become change requests; they do not silently
    change approved scope.
-   Project completion requires defined completion criteria and any
    required client approvals.
-   Deleting records should follow a documented retention policy; prefer
    archival for business records.


## 8. Technical stack and integration boundaries
Use Next.js + TypeScript for frontend and backend, TiDB with Prisma, Cloudinary for safe image assets, Resend for transactional email, and a provider-neutral realtime adapter (Ably/Pusher decision deferred; polling fallback required). Store confidential contracts, invoices and client documents in private object storage or a rigorously verified authenticated/private Cloudinary configuration. See `13_IMPLEMENTATION_DECISIONS_AND_INTEGRATIONS.md`.
