from pathlib import Path
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter


HEADERS = [
    "schema_name",
    "table_name",
    "column_name",
    "data_type",
    "constraints",
    "primary_key",
    "foreign_key",
    "index",
    "description",
]

# Each row: (schema_name, table_name, column_name, data_type, constraints, primary_key, foreign_key, index, description)
ROWS = [
    # =========================================================================
    # SCHEMA: org_ui
    # =========================================================================
    # 1. org_ui.roles
    ("org_ui", "roles", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_roles (UNIQUE, BTREE)", "Unique identifier for the role."),
    ("org_ui", "roles", "code", "varchar(50)", "NOT NULL, CHECK (code = lower(code))", "", "", "uq_roles_code_active (UNIQUE, BTREE, WHERE is_deleted = false)", "Machine-readable role code (e.g., super_admin, user)."),
    ("org_ui", "roles", "name", "varchar(100)", "NOT NULL", "", "", "", "Human-readable role display name."),
    ("org_ui", "roles", "description", "text", "", "", "", "", "Description of the role scope and responsibilities."),
    ("org_ui", "roles", "is_system", "boolean", "NOT NULL, DEFAULT false", "", "", "", "True for built-in system roles that cannot be deleted."),
    ("org_ui", "roles", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_roles_is_deleted (BTREE)", "Soft delete flag."),
    ("org_ui", "roles", "created_by", "varchar(255)", "NOT NULL, DEFAULT 'system'", "", "", "", "Actor email or system identifier who created the role."),
    ("org_ui", "roles", "updated_by", "varchar(255)", "", "", "", "", "Actor email or system identifier who last updated the role."),
    ("org_ui", "roles", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("org_ui", "roles", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 2. org_ui.permissions
    ("org_ui", "permissions", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_permissions (UNIQUE, BTREE)", "Unique identifier for the permission."),
    ("org_ui", "permissions", "code", "varchar(100)", "NOT NULL, CHECK (code = lower(code))", "", "", "uq_permissions_code_active (UNIQUE, BTREE, WHERE is_deleted = false)", "Granular permission code (e.g., qc:run, checklist:create, admin:users)."),
    ("org_ui", "permissions", "module", "varchar(50)", "NOT NULL", "", "", "idx_permissions_module (BTREE)", "Feature module grouping (e.g., auth, qc, checklists, admin)."),
    ("org_ui", "permissions", "description", "text", "", "", "", "", "Description of what this permission authorizes."),
    ("org_ui", "permissions", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_permissions_is_deleted (BTREE)", "Soft delete flag."),
    ("org_ui", "permissions", "created_by", "varchar(255)", "NOT NULL, DEFAULT 'system'", "", "", "", "Actor email or system identifier who created the permission."),
    ("org_ui", "permissions", "updated_by", "varchar(255)", "", "", "", "", "Actor email or system identifier who last updated the permission."),
    ("org_ui", "permissions", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("org_ui", "permissions", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 3. org_ui.role_permissions
    ("org_ui", "role_permissions", "role_id", "uuid", "NOT NULL", "COMPOSITE_PK", "org_ui.roles(id) ON DELETE CASCADE", "pk_role_permissions (UNIQUE, BTREE on role_id, permission_id)", "Reference to role."),
    ("org_ui", "role_permissions", "permission_id", "uuid", "NOT NULL", "COMPOSITE_PK", "org_ui.permissions(id) ON DELETE CASCADE", "idx_role_permissions_permission_id (BTREE)", "Reference to permission."),
    ("org_ui", "role_permissions", "created_by", "varchar(255)", "NOT NULL, DEFAULT 'system'", "", "", "", "Actor email or system identifier who assigned the permission."),
    ("org_ui", "role_permissions", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Assignment timestamp."),

    # 4. org_ui.domain_settings
    ("org_ui", "domain_settings", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_domain_settings (UNIQUE, BTREE)", "Unique identifier for the domain policy."),
    ("org_ui", "domain_settings", "domain", "varchar(255)", "NOT NULL, CHECK (domain = lower(domain))", "", "", "uq_domain_settings_domain_active (UNIQUE, BTREE, WHERE is_deleted = false)", "Lowercase domain name; '*' represents the Standard Configuration row."),
    ("org_ui", "domain_settings", "status", "varchar(20)", "CHECK (status IN ('allowed', 'blocked'))", "", "", "idx_domain_settings_status (BTREE)", "Domain access status; NULL inherits from Standard ('*')."),
    ("org_ui", "domain_settings", "checklist_creation_enabled", "boolean", "", "", "", "", "Whether users in this domain can create checklists; NULL inherits Standard."),
    ("org_ui", "domain_settings", "run_mode", "varchar(20)", "CHECK (run_mode IN ('limited', 'unlimited'))", "", "", "", "Quota enforcement mode; NULL inherits Standard."),
    ("org_ui", "domain_settings", "daily_limit", "integer", "CHECK (daily_limit IS NULL OR daily_limit >= 0)", "", "", "", "Max QC runs per day; NULL inherits Standard."),
    ("org_ui", "domain_settings", "weekly_limit", "integer", "CHECK (weekly_limit IS NULL OR weekly_limit >= 0)", "", "", "", "Max QC runs per week; NULL inherits Standard."),
    ("org_ui", "domain_settings", "monthly_limit", "integer", "CHECK (monthly_limit IS NULL OR monthly_limit >= 0)", "", "", "", "Max QC runs per month; NULL inherits Standard."),
    ("org_ui", "domain_settings", "max_files_per_run", "integer", "CHECK (max_files_per_run IS NULL OR max_files_per_run >= 0)", "", "", "", "Max PDF files allowed in a single QC run; NULL inherits Standard."),
    ("org_ui", "domain_settings", "max_file_size_mb", "integer", "CHECK (max_file_size_mb IS NULL OR max_file_size_mb >= 0)", "", "", "", "Max individual PDF file size in MB; NULL inherits Standard."),
    ("org_ui", "domain_settings", "max_users", "integer", "CHECK (max_users IS NULL OR max_users >= -1)", "", "", "", "Max active users for domain (-1 = unlimited); NULL inherits Standard."),
    ("org_ui", "domain_settings", "created_from", "varchar(20)", "NOT NULL, DEFAULT 'admin', CHECK (created_from IN ('system', 'admin', 'signup'))", "", "", "", "Origin of the domain record (system seed, admin, or auto-created on signup)."),
    ("org_ui", "domain_settings", "is_new", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_domain_settings_is_new (BTREE, WHERE is_new = true)", "Flags newly auto-registered domains awaiting admin review."),
    ("org_ui", "domain_settings", "notes", "text", "", "", "", "", "Internal admin notes about this domain policy."),
    ("org_ui", "domain_settings", "last_activity_at", "timestamptz", "", "", "", "idx_domain_settings_last_activity (BTREE)", "Timestamp of most recent signup or QC run for this domain."),
    ("org_ui", "domain_settings", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_domain_settings_is_deleted (BTREE)", "Soft delete flag."),
    ("org_ui", "domain_settings", "created_by", "varchar(255)", "NOT NULL, DEFAULT 'system'", "", "", "", "Actor email or system identifier who created the domain policy."),
    ("org_ui", "domain_settings", "updated_by", "varchar(255)", "", "", "", "", "Actor email or system identifier who last updated the domain policy."),
    ("org_ui", "domain_settings", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("org_ui", "domain_settings", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 5. org_ui.email_exceptions
    ("org_ui", "email_exceptions", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_email_exceptions (UNIQUE, BTREE)", "Unique identifier for the email exception."),
    ("org_ui", "email_exceptions", "email", "varchar(255)", "NOT NULL, CHECK (email = lower(email))", "", "", "uq_email_exceptions_email_active (UNIQUE, BTREE, WHERE is_deleted = false)", "Whitelisted email address allowed to bypass a blocked domain."),
    ("org_ui", "email_exceptions", "reason", "text", "NOT NULL", "", "", "", "Business justification for allowing this email."),
    ("org_ui", "email_exceptions", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_email_exceptions_is_deleted (BTREE)", "Soft delete flag."),
    ("org_ui", "email_exceptions", "created_by", "varchar(255)", "NOT NULL", "", "", "", "Admin email who added the exception."),
    ("org_ui", "email_exceptions", "updated_by", "varchar(255)", "", "", "", "", "Admin email who last updated the exception."),
    ("org_ui", "email_exceptions", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("org_ui", "email_exceptions", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 6. org_ui.users
    ("org_ui", "users", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_users (UNIQUE, BTREE)", "Unique identifier for the user."),
    ("org_ui", "users", "email", "varchar(255)", "NOT NULL, CHECK (email = lower(email))", "", "", "uq_users_email_active (UNIQUE, BTREE, WHERE is_deleted = false)", "Primary work email address used for sign-in."),
    ("org_ui", "users", "password_hash", "text", "NOT NULL", "", "", "", "Argon2/bcrypt hashed password."),
    ("org_ui", "users", "domain", "varchar(255)", "NOT NULL, CHECK (domain = lower(domain))", "", "", "idx_users_domain (BTREE)", "Email domain extracted at signup; maps to org_ui.domain_settings.domain."),
    ("org_ui", "users", "full_name", "varchar(150)", "NOT NULL", "", "", "", "User full name."),
    ("org_ui", "users", "company_name", "varchar(200)", "NOT NULL", "", "", "", "Organization or company name."),
    ("org_ui", "users", "designation", "varchar(150)", "", "", "", "", "Optional job title / designation."),
    ("org_ui", "users", "phone", "varchar(30)", "", "", "", "", "Optional contact phone number."),
    ("org_ui", "users", "status", "varchar(30)", "NOT NULL, DEFAULT 'pending_email', CHECK (status IN ('pending_email', 'pending_approval', 'active', 'rejected', 'suspended'))", "", "", "idx_users_status (BTREE)", "Account lifecycle status."),
    ("org_ui", "users", "email_verified_at", "timestamptz", "", "", "", "", "Timestamp when user verified their email address."),
    ("org_ui", "users", "approved_by", "varchar(255)", "", "", "", "", "Admin email or system identifier who approved the account."),
    ("org_ui", "users", "approved_at", "timestamptz", "", "", "", "", "Timestamp when account was approved."),
    ("org_ui", "users", "rejection_reason", "text", "", "", "", "", "Optional reason provided when an admin rejects a signup."),
    ("org_ui", "users", "failed_logins", "smallint", "NOT NULL, DEFAULT 0, CHECK (failed_logins >= 0)", "", "", "", "Consecutive failed sign-in counter for lockout enforcement."),
    ("org_ui", "users", "locked_until", "timestamptz", "", "", "", "", "Temporary account lockout expiration timestamp."),
    ("org_ui", "users", "last_login_at", "timestamptz", "", "", "", "idx_users_last_login_at (BTREE)", "Most recent successful sign-in timestamp."),
    ("org_ui", "users", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_users_is_deleted (BTREE)", "Soft delete flag."),
    ("org_ui", "users", "created_by", "varchar(255)", "NOT NULL, DEFAULT 'self_signup'", "", "", "", "Actor email or 'self_signup' who created the user record."),
    ("org_ui", "users", "updated_by", "varchar(255)", "", "", "", "", "Actor email or system identifier who last updated the user."),
    ("org_ui", "users", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "idx_users_created_at (BTREE)", "Account creation timestamp."),
    ("org_ui", "users", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 7. org_ui.user_roles
    ("org_ui", "user_roles", "user_id", "uuid", "NOT NULL", "COMPOSITE_PK", "org_ui.users(id) ON DELETE CASCADE", "pk_user_roles (UNIQUE, BTREE on user_id, role_id)", "Reference to user."),
    ("org_ui", "user_roles", "role_id", "uuid", "NOT NULL", "COMPOSITE_PK", "org_ui.roles(id) ON DELETE RESTRICT", "idx_user_roles_role_id (BTREE)", "Reference to assigned role."),
    ("org_ui", "user_roles", "created_by", "varchar(255)", "NOT NULL, DEFAULT 'system'", "", "", "", "Admin email or system identifier who assigned the role."),
    ("org_ui", "user_roles", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Role assignment timestamp."),

    # 8. org_ui.user_permission_overrides
    ("org_ui", "user_permission_overrides", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_user_permission_overrides (UNIQUE, BTREE)", "Unique identifier for the user override record."),
    ("org_ui", "user_permission_overrides", "user_id", "uuid", "NOT NULL, UNIQUE", "", "org_ui.users(id) ON DELETE CASCADE", "uq_user_permission_overrides_user_id (UNIQUE, BTREE)", "One-to-one reference to the user."),
    ("org_ui", "user_permission_overrides", "custom_daily_limit", "integer", "CHECK (custom_daily_limit IS NULL OR custom_daily_limit >= 0)", "", "", "", "Per-user daily QC run limit override; NULL uses domain policy."),
    ("org_ui", "user_permission_overrides", "custom_weekly_limit", "integer", "CHECK (custom_weekly_limit IS NULL OR custom_weekly_limit >= 0)", "", "", "", "Per-user weekly QC run limit override; NULL uses domain policy."),
    ("org_ui", "user_permission_overrides", "custom_monthly_limit", "integer", "CHECK (custom_monthly_limit IS NULL OR custom_monthly_limit >= 0)", "", "", "", "Per-user monthly QC run limit override; NULL uses domain policy."),
    ("org_ui", "user_permission_overrides", "custom_max_files", "integer", "CHECK (custom_max_files IS NULL OR custom_max_files >= 0)", "", "", "", "Per-user max files per run override; NULL uses domain policy."),
    ("org_ui", "user_permission_overrides", "can_create_checklist_override", "boolean", "", "", "", "", "Per-user checklist creation permission override; NULL uses domain policy."),
    ("org_ui", "user_permission_overrides", "created_by", "varchar(255)", "NOT NULL", "", "", "", "Admin email who created the override."),
    ("org_ui", "user_permission_overrides", "updated_by", "varchar(255)", "", "", "", "", "Admin email who last modified the override."),
    ("org_ui", "user_permission_overrides", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("org_ui", "user_permission_overrides", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 9. org_ui.auth_tokens
    ("org_ui", "auth_tokens", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_auth_tokens (UNIQUE, BTREE)", "Unique identifier for the token record."),
    ("org_ui", "auth_tokens", "user_id", "uuid", "NOT NULL", "", "org_ui.users(id) ON DELETE CASCADE", "idx_auth_tokens_user_type (BTREE on user_id, token_type)", "Owner of the token."),
    ("org_ui", "auth_tokens", "token_type", "varchar(30)", "NOT NULL, CHECK (token_type IN ('email_verification', 'password_reset_otp', 'refresh_token'))", "", "", "", "Purpose of the token."),
    ("org_ui", "auth_tokens", "token_hash", "varchar(128)", "NOT NULL, UNIQUE", "", "", "uq_auth_tokens_token_hash (UNIQUE, BTREE)", "SHA-256 hash of the raw token or OTP (raw secret is never stored)."),
    ("org_ui", "auth_tokens", "expires_at", "timestamptz", "NOT NULL", "", "", "idx_auth_tokens_expires_at (BTREE)", "Token expiration timestamp."),
    ("org_ui", "auth_tokens", "used_at", "timestamptz", "", "", "", "", "Timestamp when a single-use token/OTP was consumed."),
    ("org_ui", "auth_tokens", "revoked_at", "timestamptz", "", "", "", "", "Timestamp when a refresh token was explicitly revoked on sign-out."),
    ("org_ui", "auth_tokens", "ip_address", "inet", "", "", "", "", "Client IP address from which the token was requested."),
    ("org_ui", "auth_tokens", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Token issuance timestamp."),

    # 10. org_ui.platform_settings
    ("org_ui", "platform_settings", "id", "smallint", "NOT NULL, DEFAULT 1, CHECK (id = 1)", "PK", "", "pk_org_ui_platform_settings (UNIQUE, BTREE)", "Singleton row key enforced to 1."),
    ("org_ui", "platform_settings", "confidence_threshold", "smallint", "NOT NULL, DEFAULT 70, CHECK (confidence_threshold BETWEEN 1 AND 100)", "", "", "", "Minimum AI confidence percentage; below this, items are marked flagged."),
    ("org_ui", "platform_settings", "job_timeout_minutes", "smallint", "NOT NULL, DEFAULT 15, CHECK (job_timeout_minutes > 0)", "", "", "", "Celery QC worker job timeout in minutes."),
    ("org_ui", "platform_settings", "verification_link_hours", "smallint", "NOT NULL, DEFAULT 24, CHECK (verification_link_hours > 0)", "", "", "", "Email verification link validity in hours."),
    ("org_ui", "platform_settings", "otp_expiry_minutes", "smallint", "NOT NULL, DEFAULT 10, CHECK (otp_expiry_minutes > 0)", "", "", "", "Password reset OTP validity in minutes."),
    ("org_ui", "platform_settings", "max_failed_logins", "smallint", "NOT NULL, DEFAULT 5, CHECK (max_failed_logins > 0)", "", "", "", "Failed sign-in attempts allowed before temporary lockout."),
    ("org_ui", "platform_settings", "lockout_minutes", "smallint", "NOT NULL, DEFAULT 15, CHECK (lockout_minutes > 0)", "", "", "", "Duration of temporary account lockout in minutes."),
    ("org_ui", "platform_settings", "admin_notification_mode", "varchar(20)", "NOT NULL, DEFAULT 'instant', CHECK (admin_notification_mode IN ('instant', 'daily_summary'))", "", "", "", "How Super Admins are notified about pending approvals."),
    ("org_ui", "platform_settings", "timezone", "varchar(64)", "NOT NULL, DEFAULT 'Asia/Kolkata'", "", "", "", "Default platform display and quota-reset timezone."),
    ("org_ui", "platform_settings", "file_retention_days", "integer", "NOT NULL, DEFAULT 30, CHECK (file_retention_days > 0)", "", "", "", "Days to retain uploaded PDF files in object storage."),
    ("org_ui", "platform_settings", "report_retention_months", "integer", "NOT NULL, DEFAULT 12, CHECK (report_retention_months > 0)", "", "", "", "Months to retain generated QC PDF reports."),
    ("org_ui", "platform_settings", "updated_by", "varchar(255)", "NOT NULL, DEFAULT 'system'", "", "", "", "Admin email who last updated platform settings."),
    ("org_ui", "platform_settings", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 11. org_ui.audit_logs
    ("org_ui", "audit_logs", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_audit_logs (UNIQUE, BTREE)", "Unique identifier for the audit log entry."),
    ("org_ui", "audit_logs", "actor_id", "uuid", "", "", "org_ui.users(id) ON DELETE SET NULL", "idx_audit_logs_actor_id (BTREE)", "User who performed the action (NULL for system events)."),
    ("org_ui", "audit_logs", "actor_email", "varchar(255)", "NOT NULL", "", "", "idx_audit_logs_actor_email (BTREE)", "Snapshot of actor email at event time."),
    ("org_ui", "audit_logs", "actor_role", "varchar(50)", "NOT NULL", "", "", "", "Snapshot of actor role at event time."),
    ("org_ui", "audit_logs", "action", "varchar(100)", "NOT NULL", "", "", "idx_audit_logs_action (BTREE)", "Action code (e.g., user_approved, domain_updated, qc_run_submitted)."),
    ("org_ui", "audit_logs", "entity", "varchar(100)", "NOT NULL", "", "", "idx_audit_logs_entity (BTREE on entity, entity_id)", "Target entity/table name."),
    ("org_ui", "audit_logs", "entity_id", "varchar(255)", "NOT NULL", "", "", "", "Identifier of the affected record."),
    ("org_ui", "audit_logs", "old_value", "text", "", "", "", "", "Previous state summary or JSON snapshot before change."),
    ("org_ui", "audit_logs", "new_value", "text", "", "", "", "", "New state summary or JSON snapshot after change."),
    ("org_ui", "audit_logs", "ip_address", "inet", "", "", "", "", "Client IP address recorded for the action."),
    ("org_ui", "audit_logs", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "idx_audit_logs_created_at (BTREE DESC)", "Immutable event timestamp."),

    # 12. org_ui.error_logs
    ("org_ui", "error_logs", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_org_ui_error_logs (UNIQUE, BTREE)", "Unique identifier for the error log entry."),
    ("org_ui", "error_logs", "code", "varchar(100)", "NOT NULL", "", "", "idx_error_logs_code (BTREE)", "Machine-readable error code (e.g., qc_engine_timeout, upload_mime_rejected)."),
    ("org_ui", "error_logs", "severity", "varchar(20)", "NOT NULL, CHECK (severity IN ('critical', 'error', 'warning'))", "", "", "idx_error_logs_severity_created (BTREE on severity, created_at DESC)", "Error severity level."),
    ("org_ui", "error_logs", "source", "varchar(30)", "NOT NULL, CHECK (source IN ('qc_engine', 'auth', 'upload', 'api', 'system'))", "", "", "idx_error_logs_source (BTREE)", "Subsystem that emitted the error."),
    ("org_ui", "error_logs", "message", "text", "NOT NULL", "", "", "", "Short human-readable error summary."),
    ("org_ui", "error_logs", "details", "text", "", "", "", "", "Detailed diagnostic context, stack trace, or worker info."),
    ("org_ui", "error_logs", "actor_email", "varchar(255)", "", "", "", "idx_error_logs_actor_email (BTREE)", "Email of the user associated with the error, if any."),
    ("org_ui", "error_logs", "domain", "varchar(255)", "", "", "", "idx_error_logs_domain (BTREE)", "Domain associated with the error, if any."),
    ("org_ui", "error_logs", "entity_id", "varchar(255)", "", "", "", "", "Related run ID, user ID, or filename."),
    ("org_ui", "error_logs", "endpoint", "varchar(255)", "", "", "", "", "API route or system job identifier where the error occurred."),
    ("org_ui", "error_logs", "ip_address", "inet", "", "", "", "", "Client or worker IP address."),
    ("org_ui", "error_logs", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "idx_error_logs_created_at (BTREE DESC)", "Immutable error occurrence timestamp."),

    # =========================================================================
    # SCHEMA: main
    # =========================================================================
    # 13. main.projects
    ("main", "projects", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_projects (UNIQUE, BTREE)", "Unique identifier for the project."),
    ("main", "projects", "name", "varchar(200)", "NOT NULL", "", "", "idx_projects_name (BTREE)", "Project display name."),
    ("main", "projects", "description", "text", "", "", "", "", "Summary of the CAD QC workflow covered by this project."),
    ("main", "projects", "scope", "varchar(20)", "NOT NULL, CHECK (scope IN ('standard', 'domain'))", "", "", "idx_projects_scope_domain (BTREE on scope, domain)", "Visibility scope: standard (global) or domain-specific."),
    ("main", "projects", "domain", "varchar(255)", "CHECK ((scope = 'standard' AND domain IS NULL) OR (scope = 'domain' AND domain IS NOT NULL))", "", "", "", "Owner domain when scope = 'domain'; NULL for standard projects."),
    ("main", "projects", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_projects_is_deleted (BTREE)", "Soft delete flag."),
    ("main", "projects", "created_by", "varchar(255)", "NOT NULL", "", "", "", "Actor email who created the project."),
    ("main", "projects", "updated_by", "varchar(255)", "", "", "", "", "Actor email who last updated the project."),
    ("main", "projects", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("main", "projects", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 14. main.checklists
    ("main", "checklists", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_checklists (UNIQUE, BTREE)", "Unique identifier for the checklist."),
    ("main", "checklists", "project_id", "uuid", "NOT NULL", "", "main.projects(id) ON DELETE CASCADE", "idx_checklists_project_id (BTREE)", "Parent project this checklist belongs to."),
    ("main", "checklists", "name", "varchar(200)", "NOT NULL", "", "", "", "Checklist display name."),
    ("main", "checklists", "description", "text", "", "", "", "", "Description of the standards/checks in this checklist."),
    ("main", "checklists", "scope", "varchar(20)", "NOT NULL, CHECK (scope IN ('standard', 'domain'))", "", "", "idx_checklists_scope_domain (BTREE on scope, domain)", "Visibility scope synced with parent project."),
    ("main", "checklists", "domain", "varchar(255)", "CHECK ((scope = 'standard' AND domain IS NULL) OR (scope = 'domain' AND domain IS NOT NULL))", "", "", "", "Owner domain when scope = 'domain'; NULL for standard checklists."),
    ("main", "checklists", "version", "integer", "NOT NULL, DEFAULT 1, CHECK (version >= 1)", "", "", "", "Incremented version number on each checklist revision."),
    ("main", "checklists", "status", "varchar(20)", "NOT NULL, DEFAULT 'draft', CHECK (status IN ('draft', 'published'))", "", "", "idx_checklists_status (BTREE)", "Publication status controlling whether users can run QC with it."),
    ("main", "checklists", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_checklists_is_deleted (BTREE)", "Soft delete flag."),
    ("main", "checklists", "created_by", "varchar(255)", "NOT NULL", "", "", "", "Actor email who created the checklist."),
    ("main", "checklists", "updated_by", "varchar(255)", "", "", "", "", "Actor email who last updated the checklist."),
    ("main", "checklists", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("main", "checklists", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 15. main.checklist_items
    ("main", "checklist_items", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_checklist_items (UNIQUE, BTREE)", "Unique identifier for the checklist item."),
    ("main", "checklist_items", "checklist_id", "uuid", "NOT NULL", "", "main.checklists(id) ON DELETE CASCADE", "idx_checklist_items_checklist_sort (BTREE on checklist_id, sort_order)", "Parent checklist."),
    ("main", "checklist_items", "section", "varchar(100)", "NOT NULL", "", "", "", "Logical section grouping (e.g., Title Block, BOM, Dimensions & GD&T)."),
    ("main", "checklist_items", "title", "varchar(300)", "NOT NULL", "", "", "", "Short check rule title."),
    ("main", "checklist_items", "severity", "varchar(20)", "NOT NULL, DEFAULT 'major', CHECK (severity IN ('critical', 'major', 'minor'))", "", "", "", "Severity classification of the check."),
    ("main", "checklist_items", "expected", "text", "NOT NULL", "", "", "", "Expected PASS/FLAGGED evaluation criteria for the QC engine."),
    ("main", "checklist_items", "cad_fetchers", "text[]", "NOT NULL, DEFAULT '{}'", "", "", "idx_checklist_items_cad_fetchers (GIN)", "Array of CAD data extractors required (e.g., Title block, BOM table)."),
    ("main", "checklist_items", "description", "text", "", "", "", "", "Detailed explanation of the check rule."),
    ("main", "checklist_items", "sort_order", "integer", "NOT NULL, DEFAULT 1, CHECK (sort_order >= 1)", "", "", "", "Display and execution order within the checklist."),
    ("main", "checklist_items", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_checklist_items_is_deleted (BTREE)", "Soft delete flag."),
    ("main", "checklist_items", "created_by", "varchar(255)", "NOT NULL", "", "", "", "Actor email who created the item."),
    ("main", "checklist_items", "updated_by", "varchar(255)", "", "", "", "", "Actor email who last updated the item."),
    ("main", "checklist_items", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Record creation timestamp."),
    ("main", "checklist_items", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 16. main.sample_pdfs
    ("main", "sample_pdfs", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_sample_pdfs (UNIQUE, BTREE)", "Unique identifier for the sample PDF."),
    ("main", "sample_pdfs", "project_id", "uuid", "NOT NULL", "", "main.projects(id) ON DELETE CASCADE", "idx_sample_pdfs_project_id (BTREE)", "Associated project."),
    ("main", "sample_pdfs", "checklist_id", "uuid", "NOT NULL", "", "main.checklists(id) ON DELETE CASCADE", "idx_sample_pdfs_checklist_id (BTREE)", "Recommended checklist for this sample drawing."),
    ("main", "sample_pdfs", "file_name", "varchar(255)", "NOT NULL", "", "", "", "Original sample PDF filename."),
    ("main", "sample_pdfs", "storage_key", "text", "NOT NULL", "", "", "uq_sample_pdfs_storage_key_active (UNIQUE, BTREE, WHERE is_deleted = false)", "Object storage (S3/MinIO) key for the sample PDF."),
    ("main", "sample_pdfs", "category", "varchar(100)", "NOT NULL", "", "", "", "Drawing category (e.g., Mechanical Assembly, Sheet Metal, Machined Part)."),
    ("main", "sample_pdfs", "size_mb", "numeric(8,2)", "NOT NULL, CHECK (size_mb > 0)", "", "", "", "File size in megabytes."),
    ("main", "sample_pdfs", "pages", "integer", "NOT NULL, CHECK (pages >= 1)", "", "", "", "Number of sheets/pages in the PDF."),
    ("main", "sample_pdfs", "description", "text", "", "", "", "", "Short summary of the sample drawing contents."),
    ("main", "sample_pdfs", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_sample_pdfs_is_deleted (BTREE)", "Soft delete flag."),
    ("main", "sample_pdfs", "created_by", "varchar(255)", "NOT NULL", "", "", "", "Admin email who uploaded the sample PDF."),
    ("main", "sample_pdfs", "updated_by", "varchar(255)", "", "", "", "", "Admin email who last updated the sample PDF metadata."),
    ("main", "sample_pdfs", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Upload timestamp."),
    ("main", "sample_pdfs", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last modification timestamp."),

    # 17. main.qc_runs
    ("main", "qc_runs", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_qc_runs (UNIQUE, BTREE)", "Unique identifier for the QC run."),
    ("main", "qc_runs", "project_id", "uuid", "NOT NULL", "", "main.projects(id) ON DELETE RESTRICT", "idx_qc_runs_project_id (BTREE)", "Project under which the run was executed."),
    ("main", "qc_runs", "user_id", "uuid", "NOT NULL", "", "org_ui.users(id) ON DELETE RESTRICT", "idx_qc_runs_user_quota (BTREE on user_id, created_at DESC WHERE counts_toward_quota = true AND is_deleted = false)", "User who submitted the QC run; indexed for daily/weekly/monthly quota checks."),
    ("main", "qc_runs", "domain", "varchar(255)", "NOT NULL", "", "", "idx_qc_runs_domain_created (BTREE on domain, created_at DESC)", "Snapshot of user domain for domain-level analytics and quotas."),
    ("main", "qc_runs", "checklist_id", "uuid", "NOT NULL", "", "main.checklists(id) ON DELETE RESTRICT", "idx_qc_runs_checklist_id (BTREE)", "Checklist evaluated during this run."),
    ("main", "qc_runs", "checklist_version", "integer", "NOT NULL, CHECK (checklist_version >= 1)", "", "", "", "Checklist version snapshot at run submission time."),
    ("main", "qc_runs", "status", "varchar(20)", "NOT NULL, DEFAULT 'queued', CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled'))", "", "", "idx_qc_runs_status (BTREE)", "Current job execution status."),
    ("main", "qc_runs", "counts_toward_quota", "boolean", "NOT NULL, DEFAULT true", "", "", "", "True if run consumes quota; set to false when refunded on failure/cancellation."),
    ("main", "qc_runs", "total_items", "integer", "NOT NULL, DEFAULT 0, CHECK (total_items >= 0)", "", "", "", "Total checklist items selected for this run."),
    ("main", "qc_runs", "passed_count", "integer", "NOT NULL, DEFAULT 0, CHECK (passed_count >= 0)", "", "", "", "Count of items evaluated as pass."),
    ("main", "qc_runs", "failed_count", "integer", "NOT NULL, DEFAULT 0, CHECK (failed_count >= 0)", "", "", "", "Count of items evaluated as fail."),
    ("main", "qc_runs", "flagged_count", "integer", "NOT NULL, DEFAULT 0, CHECK (flagged_count >= 0)", "", "", "", "Count of items flagged for manual review."),
    ("main", "qc_runs", "report_storage_key", "text", "", "", "", "", "Object storage (S3/MinIO) key for the generated PDF QC report."),
    ("main", "qc_runs", "error_message", "text", "", "", "", "", "Failure reason if status = 'failed'."),
    ("main", "qc_runs", "celery_task_id", "varchar(100)", "", "", "", "idx_qc_runs_celery_task_id (BTREE)", "Background Celery task ID for tracking/cancellation."),
    ("main", "qc_runs", "started_at", "timestamptz", "", "", "", "", "Timestamp when worker began processing."),
    ("main", "qc_runs", "completed_at", "timestamptz", "", "", "", "", "Timestamp when run finished (completed, failed, or cancelled)."),
    ("main", "qc_runs", "is_deleted", "boolean", "NOT NULL, DEFAULT false", "", "", "idx_qc_runs_is_deleted (BTREE)", "Soft delete flag."),
    ("main", "qc_runs", "created_by", "varchar(255)", "NOT NULL", "", "", "", "User email who initiated the QC run."),
    ("main", "qc_runs", "updated_by", "varchar(255)", "", "", "", "", "Actor email or 'qc_worker' who last updated the run."),
    ("main", "qc_runs", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "idx_qc_runs_created_at (BTREE DESC)", "Run submission timestamp."),
    ("main", "qc_runs", "updated_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Last status update timestamp."),

    # 18. main.qc_run_files
    ("main", "qc_run_files", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_qc_run_files (UNIQUE, BTREE)", "Unique identifier for the uploaded run file."),
    ("main", "qc_run_files", "qc_run_id", "uuid", "NOT NULL", "", "main.qc_runs(id) ON DELETE CASCADE", "idx_qc_run_files_qc_run_id (BTREE)", "Parent QC run."),
    ("main", "qc_run_files", "file_name", "varchar(255)", "NOT NULL", "", "", "", "Original uploaded PDF filename."),
    ("main", "qc_run_files", "storage_key", "text", "NOT NULL", "", "", "", "Object storage (S3/MinIO) key for the uploaded PDF."),
    ("main", "qc_run_files", "size_mb", "numeric(8,2)", "NOT NULL, CHECK (size_mb > 0)", "", "", "", "File size in megabytes."),
    ("main", "qc_run_files", "mime_type", "varchar(100)", "NOT NULL, DEFAULT 'application/pdf', CHECK (mime_type = 'application/pdf')", "", "", "", "Verified MIME type (restricted to application/pdf)."),
    ("main", "qc_run_files", "scan_status", "varchar(20)", "NOT NULL, DEFAULT 'scanning', CHECK (scan_status IN ('scanning', 'clean', 'infected'))", "", "", "", "Malware/security scan status before QC processing."),
    ("main", "qc_run_files", "created_by", "varchar(255)", "NOT NULL", "", "", "", "User email who uploaded the file."),
    ("main", "qc_run_files", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "File upload timestamp."),

    # 19. main.qc_run_item_results
    ("main", "qc_run_item_results", "id", "uuid", "NOT NULL, DEFAULT gen_random_uuid()", "PK", "", "pk_main_qc_run_item_results (UNIQUE, BTREE)", "Unique identifier for the item result."),
    ("main", "qc_run_item_results", "qc_run_id", "uuid", "NOT NULL", "", "main.qc_runs(id) ON DELETE CASCADE", "idx_qc_run_item_results_run_id (BTREE)", "Parent QC run."),
    ("main", "qc_run_item_results", "checklist_item_id", "uuid", "", "", "main.checklist_items(id) ON DELETE SET NULL", "idx_qc_run_item_results_item_id (BTREE)", "Reference to checklist item (nullable if item is later hard-deleted)."),
    ("main", "qc_run_item_results", "section_snapshot", "varchar(100)", "NOT NULL", "", "", "", "Snapshot of checklist item section at run time."),
    ("main", "qc_run_item_results", "title_snapshot", "varchar(300)", "NOT NULL", "", "", "", "Snapshot of checklist item title at run time."),
    ("main", "qc_run_item_results", "result", "varchar(20)", "NOT NULL, CHECK (result IN ('pass', 'fail', 'flagged'))", "", "", "idx_qc_run_item_results_result (BTREE)", "Evaluation outcome for this check item."),
    ("main", "qc_run_item_results", "confidence", "smallint", "NOT NULL, CHECK (confidence BETWEEN 0 AND 100)", "", "", "", "Engine confidence score (0-100%)."),
    ("main", "qc_run_item_results", "remarks", "text", "", "", "", "", "Detailed engine finding or manual review note."),
    ("main", "qc_run_item_results", "created_at", "timestamptz", "NOT NULL, DEFAULT now()", "", "", "", "Evaluation result creation timestamp."),
]


def generate_excel(output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "db_schema_spec"

    # Styling
    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Calibri", size=10, color="0F172A")
    mono_font = Font(name="Consolas", size=10, color="0F172A")
    pk_font = Font(name="Calibri", size=10, bold=True, color="1D4ED8")

    # Alternating subtle fills per table block for readability
    table_fills = [
        PatternFill(start_color="FFFFFF", end_color="FFFFFF", fill_type="solid"),
        PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid"),
    ]
    schema_org_fill = PatternFill(start_color="EFF6FF", end_color="EFF6FF", fill_type="solid")
    schema_main_fill = PatternFill(start_color="F0FDF4", end_color="F0FDF4", fill_type="solid")

    thin_side = Side(style="thin", color="CBD5E1")
    table_top_side = Side(style="medium", color="94A3B8")
    cell_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    # Header row
    ws.append(HEADERS)
    ws.row_dimensions[1].height = 26
    for col_idx in range(1, len(HEADERS) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        cell.border = cell_border

    # Data rows
    prev_table_key = None
    table_block_idx = -1
    for row_idx, row_data in enumerate(ROWS, start=2):
        ws.append(list(row_data))
        table_key = (row_data[0], row_data[1])
        is_new_table = table_key != prev_table_key
        if is_new_table:
            table_block_idx += 1
            prev_table_key = table_key

        row_fill = table_fills[table_block_idx % 2]
        row_border = Border(
            left=thin_side,
            right=thin_side,
            top=table_top_side if is_new_table and row_idx > 2 else thin_side,
            bottom=thin_side,
        )

        for col_idx in range(1, len(HEADERS) + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            cell.border = row_border
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

            if col_idx == 1:
                cell.fill = schema_org_fill if row_data[0] == "org_ui" else schema_main_fill
                cell.font = Font(name="Consolas", size=10, bold=True, color="1E3A8A" if row_data[0] == "org_ui" else "166534")
            elif col_idx in (2, 3, 4):
                cell.fill = row_fill
                cell.font = mono_font
            elif col_idx == 6:
                cell.fill = row_fill
                cell.font = pk_font
                cell.alignment = Alignment(horizontal="center", vertical="top")
            else:
                cell.fill = row_fill
                cell.font = body_font

    # Column widths tuned for readability
    col_widths = {
        1: 15,  # schema_name
        2: 28,  # table_name
        3: 30,  # column_name
        4: 18,  # data_type
        5: 44,  # constraints
        6: 16,  # primary_key
        7: 38,  # foreign_key
        8: 48,  # index
        9: 52,  # description
    }
    for col_idx, width in col_widths.items():
        ws.column_dimensions[get_column_letter(col_idx)].width = width

    # Freeze top header row and enable auto-filter
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(HEADERS))}{len(ROWS) + 1}"

    wb.save(output_path)

    tables = []
    for r in ROWS:
        key = f"{r[0]}.{r[1]}"
        if key not in tables:
            tables.append(key)
    print(f"Generated {output_path} successfully.")
    print(f"Total tables: {len(tables)} | Total column rows: {len(ROWS)}")


if __name__ == "__main__":
    generate_excel(Path("docs/self_demo_db_schema.xlsx"))
