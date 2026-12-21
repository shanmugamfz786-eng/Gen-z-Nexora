# 08 -- Testing and Acceptance

## 1. Authentication tests

-   Valid login succeeds.
-   Invalid login returns generic error.
-   Disabled user cannot log in.
-   Invitation token expires.
-   Invitation token works once only.
-   Reused token is rejected.
-   Password reset token expires and is single-use.
-   Logout invalidates session.

## 2. Tenant isolation tests

Create Tenant A and Tenant B, with separate client users and projects. -
A cannot list B's projects. - A cannot fetch B's project by guessing its
ID. - A cannot download B's document using its document ID. - A cannot
read B's chat messages. - A cannot subscribe to B's realtime room. - A
cannot access B's invoices or contracts. - A cannot access B's
notifications. - A cannot change tenant ID in request payload to access
B. - A cannot access B through export, search or background-job
endpoints. - Admin global access works only for authorised Master Admin.

## 3. Role tests

-   Employee can access assigned projects only.
-   Employee cannot access unassigned client projects.
-   Client cannot update internal progress fields.
-   Client can decide only their own pending approvals.
-   Client cannot access admin routes.
-   Suspended tenant access is blocked.
-   Suspended employee access is blocked.

## 4. File tests

-   Disallowed file type rejected.
-   Oversized file rejected.
-   MIME/signature mismatch rejected.
-   Quarantined file cannot be downloaded.
-   Internal-only document hidden from client.
-   Expired signed URL stops working.
-   File metadata is tenant-scoped.
-   Version history cannot be manipulated across tenants.

## 5. UI and usability tests

-   All pages have loading, empty, error and success states.
-   Forms show field-level validation.
-   Mobile layouts work.
-   Keyboard navigation and focus indicators work.
-   Brand colors preserve readable contrast.
-   Client logo cannot overflow or break layout.
-   Long company names and filenames wrap safely.

## 6. Subdomain tests

-   Valid tenant subdomain resolves correct tenant.
-   Unknown slug shows safe not-found page.
-   Reserved slug cannot be registered.
-   Suspended tenant is blocked.
-   Host header spoofing cannot bypass trusted proxy configuration.
-   HTTPS certificate covers tenant subdomains.

## 7. Acceptance checklist

-   [ ] Admin creates a client with four required fields.
-   [ ] Tenant and invitation are created transactionally.
-   [ ] Client receives secure invitation.
-   [ ] Client sets password and signs in.
-   [ ] Unique subdomain opens correct workspace.
-   [ ] Client can complete profile.
-   [ ] Branding appears correctly.
-   [ ] Admin can review client profile.
-   [ ] Projects and milestones work.
-   [ ] Employee assignment is enforced.
-   [ ] Document upload/download is secure.
-   [ ] Project-wise chat is tenant-scoped.
-   [ ] Approval and change request history is preserved.
-   [ ] Audit logs capture sensitive actions.
-   [ ] Cross-tenant tests pass.
-   [ ] Production backup and restore are verified.
