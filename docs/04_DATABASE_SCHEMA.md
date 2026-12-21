# 04 -- Database Schema

## Conventions

-   Use UUID primary keys.
-   Use UTC timestamps.
-   Use `created_at`, `updated_at` where applicable.
-   Use foreign keys and indexes.
-   Every tenant-owned record includes `tenant_id`.
-   Use enums or constrained status strings.
-   Never store plaintext passwords, invitation tokens or reset tokens.

## Tables

### tenants

-   `id` UUID PK
-   `company_name` VARCHAR NOT NULL
-   `slug` VARCHAR UNIQUE NOT NULL
-   `contact_person` VARCHAR NOT NULL
-   `email` VARCHAR NOT NULL
-   `phone` VARCHAR NOT NULL
-   `status` ENUM: PENDING_INVITATION, ACTIVE, SUSPENDED, ARCHIVED
-   `profile_status` ENUM: NOT_STARTED, IN_PROGRESS, SUBMITTED,
    APPROVED, CHANGES_REQUESTED
-   `created_at`, `updated_at`

### users

-   `id` UUID PK
-   `name` VARCHAR NOT NULL
-   `email` VARCHAR UNIQUE NOT NULL
-   `password_hash` VARCHAR NULL until invitation accepted
-   `global_role` ENUM: MASTER_ADMIN, EMPLOYEE, NONE
-   `status` ENUM: INVITED, ACTIVE, DISABLED
-   `last_login_at` TIMESTAMP NULL
-   `created_at`, `updated_at`

### tenant_members

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `user_id` UUID FK
-   `role` ENUM: CLIENT_PRIMARY, EMPLOYEE
-   `is_primary` BOOLEAN DEFAULT false
-   `status` ENUM: ACTIVE, SUSPENDED
-   UNIQUE (`tenant_id`, `user_id`)
-   MVP constraint: at most one active CLIENT_PRIMARY membership per
    tenant.

### invitations

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `user_id` UUID FK
-   `token_hash` VARCHAR UNIQUE NOT NULL
-   `expires_at` TIMESTAMP NOT NULL
-   `consumed_at` TIMESTAMP NULL
-   `created_by_user_id` UUID FK
-   `created_at`

### tenant_branding

-   `id` UUID PK
-   `tenant_id` UUID UNIQUE FK
-   `display_name` VARCHAR
-   `logo_object_key` VARCHAR NULL
-   `primary_color` CHAR(7)
-   `secondary_color` CHAR(7)
-   `accent_color` CHAR(7)
-   `updated_at`

### client_profiles

-   `id` UUID PK
-   `tenant_id` UUID UNIQUE FK
-   `registered_name`, `address`, `website`, `industry`
-   `gst_number` VARCHAR NULL
-   `designation`, `alternate_email`, `alternate_phone`
-   `service_required`, `requirements` TEXT
-   `expected_budget` DECIMAL NULL
-   `expected_completion_date` DATE NULL
-   `submitted_at`, `reviewed_at`, `reviewed_by_user_id`

### projects

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_code` VARCHAR
-   `title` VARCHAR NOT NULL
-   `description` TEXT
-   `status` ENUM: NOT_STARTED, PLANNING, IN_PROGRESS, REVIEW,
    CLIENT_APPROVAL, ON_HOLD, COMPLETED, CANCELLED
-   `progress` SMALLINT DEFAULT 0 CHECK 0..100
-   `start_date`, `due_date`
-   `created_by_user_id` UUID FK
-   UNIQUE (`tenant_id`, `project_code`)

### project_members

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID FK
-   `user_id` UUID FK
-   `role` ENUM: OWNER, CONTRIBUTOR, CLIENT_VIEWER
-   UNIQUE (`tenant_id`, `project_id`, `user_id`)

### milestones

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID FK
-   `title`, `description`
-   `status` ENUM: PENDING, IN_PROGRESS, READY_FOR_REVIEW, APPROVED,
    BLOCKED
-   `due_date`, `completed_at`
-   `sort_order` INTEGER

### documents

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID NULL FK
-   `uploaded_by_user_id` UUID FK
-   `name`, `category`, `mime_type`
-   `size_bytes` BIGINT
-   `storage_object_key` VARCHAR UNIQUE
-   `visibility` ENUM: CLIENT_AND_TEAM, INTERNAL_ONLY
-   `status` ENUM: ACTIVE, ARCHIVED, QUARANTINED
-   `created_at`

### document_versions

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `document_id` UUID FK
-   `version_number` INTEGER
-   `storage_object_key` VARCHAR UNIQUE
-   `uploaded_by_user_id` UUID FK
-   `created_at`
-   UNIQUE (`tenant_id`, `document_id`, `version_number`)

### conversations

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID FK
-   `created_at`
-   UNIQUE (`tenant_id`, `project_id`)

### messages

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `conversation_id` UUID FK
-   `sender_user_id` UUID FK
-   `body` TEXT
-   `created_at`, `edited_at`
-   `deleted_at` NULL (soft-delete policy)

### message_attachments

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `message_id` UUID FK
-   `document_id` UUID FK
-   `created_at`

### contracts

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID NULL FK
-   `contract_number` VARCHAR
-   `title` VARCHAR
-   `status` ENUM: DRAFT, IN_REVIEW, SENT, ACCEPTED, SIGNED, EXPIRED,
    CANCELLED
-   `current_version_id` UUID NULL
-   `created_by_user_id` UUID FK
-   `created_at`, `updated_at`

### contract_versions

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `contract_id` UUID FK
-   `version_number` INTEGER
-   `storage_object_key` VARCHAR
-   `content_hash` VARCHAR
-   `created_by_user_id` UUID FK
-   `created_at`

### approvals

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID FK
-   `milestone_id` UUID NULL FK
-   `submitted_by_user_id` UUID FK
-   `decision_by_user_id` UUID NULL FK
-   `status` ENUM: PENDING, APPROVED, CHANGES_REQUESTED, WITHDRAWN
-   `comment` TEXT NULL
-   `submitted_at`, `decided_at`

### change_requests

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID FK
-   `requested_by_user_id` UUID FK
-   `title`, `description`
-   `estimated_cost` DECIMAL NULL
-   `estimated_days` INTEGER NULL
-   `status` ENUM: SUBMITTED, UNDER_REVIEW, QUOTED, APPROVED, REJECTED,
    COMPLETED
-   `created_at`, `updated_at`

### invoices

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `project_id` UUID NULL FK
-   `invoice_number` VARCHAR
-   `currency` CHAR(3)
-   `subtotal`, `tax_amount`, `total_amount` DECIMAL
-   `due_date` DATE
-   `status` ENUM: DRAFT, ISSUED, PARTIALLY_PAID, PAID, OVERDUE, VOID
-   `created_at`

### payments

-   `id` UUID PK
-   `tenant_id` UUID FK
-   `invoice_id` UUID FK
-   `provider` VARCHAR
-   `provider_reference` VARCHAR NULL
-   `amount` DECIMAL
-   `currency` CHAR(3)
-   `status` ENUM: PENDING, SUCCEEDED, FAILED, REFUNDED
-   `verified_at`, `created_at`

### notifications

-   `id` UUID PK
-   `tenant_id` UUID NULL for global admin notifications
-   `recipient_user_id` UUID FK
-   `type` VARCHAR
-   `title`, `body`
-   `resource_type`, `resource_id`
-   `read_at`, `created_at`

### audit_logs

-   `id` UUID PK
-   `tenant_id` UUID NULL for global actions
-   `actor_user_id` UUID NULL
-   `action` VARCHAR
-   `target_type`, `target_id`
-   `request_id` VARCHAR
-   `metadata_json` JSON
-   `created_at`

## Essential indexes

-   `tenants(slug)` unique.
-   `users(email)` unique.
-   `tenant_members(tenant_id, user_id)` unique.
-   `projects(tenant_id, status, due_date)`.
-   `documents(tenant_id, project_id, created_at)`.
-   `messages(tenant_id, conversation_id, created_at)`.
-   `notifications(recipient_user_id, read_at, created_at)`.
-   `audit_logs(tenant_id, created_at)`.

## Schema implementation notes

1.  Add tenant-aware composite foreign keys where supported by the
    selected TiDB version and Prisma mapping.
2.  Verify Prisma/TiDB support for each enum, JSON, index and relation
    feature before migration.
3.  Add migration tests against a disposable database.
4.  Never cascade-delete business history unintentionally.
5.  Keep object storage bytes outside TiDB; store metadata and object
    keys only.
