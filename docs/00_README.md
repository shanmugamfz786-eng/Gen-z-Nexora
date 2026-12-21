# Gen Z Neural-X -- Multi-Client Portal

## Project purpose

A secure, reusable multi-tenant client portal for Gen Z Neural-X. One
shared application serves multiple client workspaces. Each client
receives a unique subdomain, their own branding, a private project area,
document exchange, project-wise chat, progress tracking and approvals.

## Final decisions

-   Architecture: multi-tenant application; shared codebase and
    database.
-   Client branding: client logo, company name and custom colors.
-   URL: separate subdomain per client,
    e.g. `acme.portal.genzneuralx.com`.
-   Initial client access: one primary login per client.
-   Admin creates a client using only company name, contact person,
    email and phone.
-   Client completes the remaining profile after accepting an
    invitation.
-   Both company staff and client can upload authorised documents.
-   Chat is organised by project.
-   Database direction: TiDB with Prisma, subject to a compatibility
    proof-of-concept before production.

## Read these documents in order

1.  `01_PROJECT_REQUIREMENTS.md`
2.  `02_ARCHITECTURE_AND_TENANCY.md`
3.  `03_PAGE_BY_PAGE_UI_SPECIFICATION.md`
4.  `04_DATABASE_SCHEMA.md`
5.  `05_API_AND_PERMISSION_MATRIX.md`
6.  `06_SECURITY_REQUIREMENTS.md`
7.  `07_DEVELOPMENT_PLAN.md`
8.  `08_TESTING_AND_ACCEPTANCE.md`
9.  `09_UI_DESIGN_SYSTEM.md`
10. `10_DEPLOYMENT_AND_ENVIRONMENT.md`
11. `11_ANTIGRAVITY_MASTER_PROMPT.md`
12. `12_ANTIGRAVITY_PHASE_PROMPTS.md`

## Brand direction

Use the supplied Gen Z Neural-X logo as the primary company identity.
Its visible brand language is black, white and vivid blue-violet.
Suggested starting palette: - Ink: `#111116` - Deep black: `#08080D` -
Electric violet-blue: `#4935E8` - Bright blue accent: `#315BFF` - Soft
lavender: `#8B7BFF` - White: `#FFFFFF` - Muted surface: `#F5F5FA`

These are implementation starting points sampled by visual judgement
from the supplied logo, not official brand specifications. Keep the logo
asset supplied by the owner in the brand-assets folder and do not redraw
or distort it.

## Important build rule

Do not build all modules in one giant pass. Implement and test each
phase. Never treat a successful UI build as proof of tenant security.
Tenant isolation must be enforced and tested on the server for every
API, database query, file and realtime event.
