# 06 -- Security Requirements

## 1. Threat model

Protect against cross-tenant data access, account takeover, insecure
direct object references, malicious uploads, session theft, injection,
CSRF, XSS, subdomain takeover, leaked invitation links and unauthorised
employee access.

## 2. Authentication

-   Hash passwords using Argon2id or bcrypt with current secure
    parameters.
-   Use HTTPS only.
-   Store session identifiers in Secure, HttpOnly, SameSite cookies.
-   Rotate session identifiers after login and privilege changes.
-   Apply login throttling and suspicious-attempt monitoring.
-   Require MFA for Master Admin; strongly recommend for employees.
-   Invalidate sessions when accounts are suspended or passwords reset.
-   Use generic login/reset responses to reduce account enumeration.

## 3. Invitation and reset tokens

-   Generate cryptographically random tokens.
-   Store only a cryptographic hash of each token.
-   Expire tokens (recommended invitation expiry: 24--72 hours,
    configurable).
-   Make tokens single-use and atomically consume them.
-   Do not put tokens in analytics or application logs.
-   Resend invitation should revoke older unused tokens.

## 4. Tenant isolation

-   Tenant context comes from trusted server resolution and
    authenticated membership.
-   Never trust a client-provided tenant ID.
-   All tenant-owned database queries must be scoped.
-   Enforce resource ownership on IDs supplied by users.
-   Check tenant/project permission for file access, chat,
    notifications, exports and background jobs.
-   Test cross-tenant attempts for every resource type.
-   Ensure cache keys include tenant identity.
-   Do not expose sequential IDs as the only access control.

## 5. File security

-   Private object storage.
-   Allowlist file extensions and MIME types.
-   Verify actual file signatures where possible.
-   Set per-file and per-tenant upload limits.
-   Rename objects using random identifiers.
-   Malware scan uploads where available; quarantine until scan
    completes.
-   Do not execute uploaded content.
-   Serve downloads as attachments by default.
-   Use short-lived signed URLs only after permission checks.
-   Prevent path traversal and unsafe archive extraction.
-   Record uploader, tenant, project, size and checksum.

## 6. Web application security

-   Use parameterised ORM queries.
-   Validate and encode untrusted output.
-   Apply a restrictive Content Security Policy.
-   Use CSRF protection for state-changing cookie-authenticated
    requests.
-   Set secure headers.
-   Protect against SSRF if URL import/preview is added.
-   Rate-limit sensitive routes.
-   Validate webhook signatures and use idempotency keys.
-   Keep dependencies patched and scan for vulnerabilities.

## 7. Branding safety

-   Validate colors against a strict hex format.
-   Enforce accessible contrast and provide safe text colors.
-   Prefer PNG, JPEG and WebP logos.
-   If SVG is allowed, sanitise it or convert to raster before serving.
-   Do not inject tenant-provided HTML or CSS.
-   Apply theme values only through validated CSS variables.

## 8. Audit and privacy

Log login events, invitation creation/acceptance, tenant changes,
employee assignments, document upload/download, project updates,
approvals, contract changes and invoice state changes. Never log
passwords, raw tokens, secrets or sensitive document contents.

Define retention, export and deletion processes. Provide backup
encryption and access restrictions. Test restore procedures.

## 9. Production release security gate

Do not launch until: - Cross-tenant tests pass. - Role tests pass. -
Upload scanning/validation works. - Secrets are outside source
control. - HTTPS and cookie settings are correct. - Admin MFA is
enabled. - Backups and restore are verified. - Logs and alerts are
configured.


## 9. Cloudinary and document boundary
Cloudinary credentials remain server-only. Generate signed uploads only after tenant and role authorization. Validate resource type, size and format, and persist asset ownership metadata. Public image delivery is acceptable only for assets explicitly classified as public. Confidential client documents must use private storage and short-lived authorized downloads; never expose public delivery URLs for contracts, invoices or sensitive files.

## 10. Master Admin bootstrap
Use a one-time server-side bootstrap CLI with no default credentials, hashed short-lived setup token or secure interactive secret, refusal when an active Master Admin exists, mandatory MFA enrollment and audit event. Never create a public bootstrap endpoint or log bootstrap secrets.
