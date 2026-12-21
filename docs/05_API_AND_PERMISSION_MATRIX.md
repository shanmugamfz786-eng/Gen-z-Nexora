# 05 -- API and Permission Matrix

## API design principles

-   Use authenticated server-side sessions.
-   Derive tenant context from validated hostname plus membership.
-   Validate request bodies with Zod or equivalent.
-   Return consistent errors without leaking internal details.
-   Apply rate limits to authentication, invitations, uploads and chat.
-   Use pagination for list endpoints.
-   Log sensitive administrative operations.

## Suggested route groups

### Authentication

-   `POST /api/auth/login`
-   `POST /api/auth/logout`
-   `POST /api/auth/forgot-password`
-   `POST /api/auth/reset-password`
-   `POST /api/invitations/accept`

### Admin

-   `GET /api/admin/overview`
-   `GET /api/admin/clients`
-   `POST /api/admin/clients`
-   `GET /api/admin/clients/:tenantId`
-   `PATCH /api/admin/clients/:tenantId`
-   `POST /api/admin/clients/:tenantId/resend-invitation`
-   `POST /api/admin/clients/:tenantId/suspend`
-   `POST /api/admin/clients/:tenantId/assign-employee`
-   `GET /api/admin/employees`
-   `POST /api/admin/employees`

### Tenant/client

-   `GET /api/portal/profile`
-   `PATCH /api/portal/profile`
-   `POST /api/portal/profile/submit`
-   `GET /api/portal/projects`
-   `GET /api/portal/projects/:projectId`
-   `GET /api/portal/documents`
-   `POST /api/portal/documents/upload-intent`
-   `POST /api/portal/documents/complete-upload`
-   `GET /api/portal/documents/:documentId/download`
-   `GET /api/portal/projects/:projectId/messages`
-   `POST /api/portal/projects/:projectId/messages`
-   `GET /api/portal/approvals`
-   `POST /api/portal/approvals/:approvalId/decision`

### Employee

-   `GET /api/employee/assignments`
-   `PATCH /api/employee/projects/:projectId/progress`
-   `POST /api/employee/projects/:projectId/milestones`
-   `POST /api/employee/projects/:projectId/deliverables`

## Permission matrix

  -----------------------------------------------------------------------
  Action               Master Admin  Assigned Employee     Client Primary
  -------------- ------------------ ------------------ ------------------
  View all                      Yes                 No                 No
  tenants                                              

  Create tenant                 Yes                 No                 No

  Edit tenant                   Yes                 No                 No
  settings                                             

  View assigned                 Yes                Yes           Own only
  tenant                                               

  Create project                Yes         If granted                 No

  Update project                Yes      Assigned only                 No
  progress                                             

  View project                  Yes      Assigned only         Own tenant
                                                                 projects

  Upload                        Yes   Assigned project      Own permitted
  document                                                        project

  Download                      Yes   Assigned project      Own permitted
  document                                              project + visible

  Project chat                  Yes   Assigned project        Own project

  Submit               No/exception                 No        Own pending
  approval                 workflow                              approval
  decision                                             

  Manage                        Yes         If granted           View own
  invoices                                             

  View audit                    Yes        Limited own                 No
  logs                                         actions 
  -----------------------------------------------------------------------

## Authorisation checklist for every route

1.  Authenticate session.
2.  Resolve tenant from trusted host where tenant context is required.
3.  Check account status.
4.  Check global role or tenant membership.
5.  Check project assignment or client ownership.
6.  Check resource belongs to the same tenant.
7.  Validate requested action.
8.  Perform operation using tenant-scoped query.
9.  Record audit event for sensitive actions.
10. Return minimal permitted data.

## Error handling

-   `400`: invalid input.
-   `401`: unauthenticated.
-   `403`: authenticated but not permitted.
-   `404`: resource not found or deliberately concealed across tenant
    boundaries.
-   `409`: duplicate/conflict/state transition conflict.
-   `429`: rate limit.
-   `500`: generic server error with internal correlation ID; never
    return stack traces.
