import json


def j(obj) -> str:
    """Compact pretty-printed JSON string for Excel cells."""
    return json.dumps(obj, indent=2)


ADMIN_PORTAL_APIS = [
    # Module A: Dashboard (3 APIs)
    {
        "id": "ADM-01",
        "portal": "Admin Portal",
        "module": "Dashboard",
        "name": "Get Dashboard KPI Summary",
        "method": "GET",
        "path": "/api/v1/admin/dashboard/summary",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: date_preset (ALL|TODAY|THIS_WEEK|THIS_MONTH|CUSTOM), from_date, to_date",
        "request": "None",
        "response": "200 OK\n" + j({
            "active_users": 3,
            "total_users": 6,
            "pending_activation": 2,
            "completed_runs": 2,
            "failed_runs": 1,
            "total_runs_all_time": 3,
            "checks_flagged_pct": 22,
            "confidence_threshold": 70
        }),
        "errors": "401 Unauthorized\n403 Super Admin required\n422 Invalid date range",
        "ui": "AdminDashboard.tsx (4 KPI cards)",
        "notes": "Runs and flagged percentage respect the date filter; active_users, total_users, and pending_activation reflect current account totals."
    },
    {
        "id": "ADM-02",
        "portal": "Admin Portal",
        "module": "Dashboard",
        "name": "Get Recent Signups & Pending Activation",
        "method": "GET",
        "path": "/api/v1/admin/dashboard/recent-signups",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: date_preset, from_date, to_date, limit (default=6), pending_limit (default=4)",
        "request": "None",
        "response": "200 OK\n" + j({
            "recent_signups": [
                {
                    "id": "u_pending_2",
                    "full_name": "Daniel Kim",
                    "email": "daniel.kim@autodesign.io",
                    "company_name": "AutoDesign IO",
                    "domain": "autodesign.io",
                    "status": "PENDING_EMAIL",
                    "created_at": "2026-12-10T09:30:00Z"
                }
            ],
            "pending_activation_total": 2,
            "pending_activation_preview": [
                {
                    "id": "u_pending_1",
                    "full_name": "Priya Nair",
                    "email": "priya.nair@mechcorp.com",
                    "status": "PENDING_EMAIL"
                }
            ]
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminDashboard.tsx (Recent signup users table + Pending activation card)",
        "notes": "Returns date-scoped signups sorted by created_at DESC plus top pending activation accounts."
    },
    {
        "id": "ADM-03",
        "portal": "Admin Portal",
        "module": "Dashboard",
        "name": "Get Domain Health Overview",
        "method": "GET",
        "path": "/api/v1/admin/dashboard/domain-health",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: limit (default=6)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "dom_technosoft",
                    "domain": "technosoft.com",
                    "status": "ALLOWED",
                    "user_count": 8,
                    "runs_this_month": 142,
                    "last_activity_at": "2026-12-10T11:30:00Z"
                },
                {
                    "id": "dom_abc",
                    "domain": "abc.com",
                    "status": "ALLOWED",
                    "user_count": 5,
                    "runs_this_month": 48,
                    "last_activity_at": "2026-12-10T10:15:00Z"
                }
            ]
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminDashboard.tsx (Domain health sidebar widget)",
        "notes": "Excludes Standard '*' row. Sorted by user_count DESC."
    },

    # Module B: Users & Access (5 APIs)
    {
        "id": "ADM-04",
        "portal": "Admin Portal",
        "module": "Users & Access",
        "name": "List Users (Pending & All)",
        "method": "GET",
        "path": "/api/v1/admin/users",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: tab (pending|all, default=pending), search, status (ALL|PENDING_EMAIL|ACTIVE|SUSPENDED|REJECTED), page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "counts": {"pending": 2, "all": 6},
            "items": [
                {
                    "id": "u_user_1",
                    "full_name": "Ananya Sharma",
                    "email": "ananya.sharma@abc.com",
                    "domain": "abc.com",
                    "company_name": "ABC Manufacturing Ltd",
                    "role": "USER",
                    "status": "ACTIVE",
                    "daily_used": 8,
                    "effective_daily_limit": 10,
                    "unlimited_runs": False,
                    "last_login_at": "2026-12-10T10:15:00Z",
                    "created_at": "2026-12-02T09:00:00Z"
                }
            ],
            "total": 6,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminUsersPage.tsx (Pending activation & All users tabs)",
        "notes": "search matches full_name, email, company_name, or domain (case-insensitive ILIKE)."
    },
    {
        "id": "ADM-05",
        "portal": "Admin Portal",
        "module": "Users & Access",
        "name": "Get User Detail & Effective Policy",
        "method": "GET",
        "path": "/api/v1/admin/users/{user_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: user_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "u_user_1",
            "full_name": "Ananya Sharma",
            "email": "ananya.sharma@abc.com",
            "domain": "abc.com",
            "company_name": "ABC Manufacturing Ltd",
            "designation": "Lead Mechanical Engineer",
            "phone": "+91 98201 11223",
            "role": "USER",
            "status": "ACTIVE",
            "run_count": 19,
            "email_verified_at": "2026-12-02T09:10:00Z",
            "created_at": "2026-12-02T09:00:00Z",
            "overrides": {
                "custom_daily_limit": None,
                "custom_weekly_limit": None,
                "custom_monthly_limit": None,
                "custom_max_files": None,
                "can_create_checklist_override": None
            },
            "effective_policy": {
                "blocked": False,
                "unlimited_runs": False,
                "daily_limit": 10,
                "weekly_limit": 50,
                "monthly_limit": 150,
                "max_files_per_run": 10,
                "can_create_checklist": True
            }
        }),
        "errors": "401 Unauthorized\n403 Super Admin required\n404 User not found",
        "ui": "AdminUsersPage.tsx (View SlideOver & Manage SlideOver)",
        "notes": "Powers both read-only pending user details and the Manage user role/overrides drawer."
    },
    {
        "id": "ADM-06",
        "portal": "Admin Portal",
        "module": "Users & Access",
        "name": "Update User Account Status",
        "method": "PATCH",
        "path": "/api/v1/admin/users/{user_id}/status",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: user_id",
        "request": j({
            "status": "SUSPENDED"
        }),
        "response": "200 OK\n" + j({
            "id": "u_user_1",
            "email": "ananya.sharma@abc.com",
            "status": "SUSPENDED",
            "message": "User status updated to SUSPENDED."
        }),
        "errors": "400 Cannot suspend own account / invalid status transition\n404 User not found",
        "ui": "AdminUsersPage.tsx (Manage SlideOver -> Suspend / Reactivate button)",
        "notes": "Supports ACTIVE <-> SUSPENDED. On SUSPENDED, revokes active refresh tokens and sends suspension email. Logs USER_STATUS_CHANGED."
    },
    {
        "id": "ADM-07",
        "portal": "Admin Portal",
        "module": "Users & Access",
        "name": "Update User Role & Quota Overrides",
        "method": "PATCH",
        "path": "/api/v1/admin/users/{user_id}/permissions",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: user_id",
        "request": j({
            "role": "USER",
            "overrides": {
                "custom_daily_limit": 15,
                "custom_weekly_limit": None,
                "custom_monthly_limit": None,
                "custom_max_files": 12,
                "can_create_checklist_override": True
            }
        }),
        "response": "200 OK\n" + j({
            "id": "u_user_1",
            "role": "USER",
            "overrides": {
                "custom_daily_limit": 15,
                "custom_weekly_limit": None,
                "custom_monthly_limit": None,
                "custom_max_files": 12,
                "can_create_checklist_override": True
            },
            "effective_policy": {
                "blocked": False,
                "unlimited_runs": False,
                "daily_limit": 15,
                "weekly_limit": 50,
                "monthly_limit": 150,
                "max_files_per_run": 12,
                "can_create_checklist": True
            }
        }),
        "errors": "400 Cannot change own role / negative quota value\n404 User not found",
        "ui": "AdminUsersPage.tsx (Manage SlideOver -> Save changes)",
        "notes": "Null override fields inherit from domain_settings (and then Standard '*'). Logs USER_PERMISSIONS_UPDATED."
    },
    {
        "id": "ADM-08",
        "portal": "Admin Portal",
        "module": "Users & Access",
        "name": "Export Users CSV",
        "method": "GET",
        "path": "/api/v1/admin/users/export",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: tab (pending|all), search, status",
        "request": "None",
        "response": "200 OK (text/csv)\nContent-Disposition: attachment; filename=\"users-all-2026-12-11.csv\"\nColumns: Name, Email, Domain, Company, Role, Status, Total runs, Created",
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminUsersPage.tsx (Export CSV button)",
        "notes": "Streams filtered CSV rows using FastAPI StreamingResponse. Logs USERS_EXPORTED in audit_logs."
    },

    # Module C: Domains & Settings (12 APIs)
    {
        "id": "ADM-09",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "List Domain Policies",
        "method": "GET",
        "path": "/api/v1/admin/domains",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: page, page_size, search (optional)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "dom_abc",
                    "domain": "abc.com",
                    "status": "ALLOWED",
                    "checklist_creation_enabled": True,
                    "run_mode": "LIMITED",
                    "daily_limit": 10,
                    "weekly_limit": 50,
                    "monthly_limit": 150,
                    "max_files_per_run": 10,
                    "max_file_size_mb": 50,
                    "max_users": 25,
                    "has_overrides": True,
                    "is_new": False,
                    "user_count": 5,
                    "runs_this_month": 48,
                    "last_activity_at": "2026-12-10T10:15:00Z"
                }
            ],
            "total": 7,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminSettingsPage.tsx (Domains tab table)",
        "notes": "Excludes Standard '*' row. Null fields indicate inheritance from Standard Configuration (*)."
    },
    {
        "id": "ADM-10",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Create Domain Policy",
        "method": "POST",
        "path": "/api/v1/admin/domains",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "domain": "acme.com",
            "status": "ALLOWED",
            "checklist_creation_enabled": True,
            "run_mode": "LIMITED",
            "daily_limit": 10,
            "weekly_limit": 50,
            "monthly_limit": 150,
            "max_files_per_run": 10,
            "max_file_size_mb": 50,
            "max_users": 25,
            "notes": "Enterprise prospect"
        }),
        "response": "201 Created\n" + j({
            "id": "dom_01J...",
            "domain": "acme.com",
            "status": "ALLOWED",
            "created_from": "ADMIN",
            "has_overrides": True,
            "user_count": 0,
            "runs_this_month": 0,
            "last_activity_at": "2026-12-11T11:20:00Z"
        }),
        "errors": "409 Domain already configured\n422 Invalid domain format or negative limits",
        "ui": "AdminSettingsPage.tsx (Domains tab -> Add domain SlideOver)",
        "notes": "Any field passed as null inherits Standard (*). max_users=-1 means unlimited users. Logs DOMAIN_CREATED."
    },
    {
        "id": "ADM-11",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Update Domain Policy",
        "method": "PUT",
        "path": "/api/v1/admin/domains/{domain_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: domain_id",
        "request": j({
            "status": "BLOCKED",
            "checklist_creation_enabled": None,
            "run_mode": None,
            "daily_limit": None,
            "weekly_limit": None,
            "monthly_limit": None,
            "max_files_per_run": None,
            "max_file_size_mb": None,
            "max_users": None,
            "notes": "Blocked by admin"
        }),
        "response": "200 OK\n" + j({
            "id": "dom_xyz",
            "domain": "xyz.com",
            "status": "BLOCKED",
            "suspended_users_count": 2,
            "is_new": False,
            "last_activity_at": "2026-12-11T11:25:00Z"
        }),
        "errors": "400 Cannot edit '*' via this endpoint\n404 Domain not found\n422 Validation error",
        "ui": "AdminSettingsPage.tsx (Domains tab -> Edit SlideOver)",
        "notes": "Clears is_new flag. If status is set to BLOCKED, automatically suspends all non-SUPER_ADMIN users on this domain and revokes their sessions. Logs DOMAIN_UPDATED."
    },
    {
        "id": "ADM-12",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Reset Domain to Standard (*)",
        "method": "POST",
        "path": "/api/v1/admin/domains/{domain_id}/reset",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: domain_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "dom_abc",
            "domain": "abc.com",
            "has_overrides": False,
            "message": "Domain reset to inherit Standard Configuration (*)."
        }),
        "errors": "400 Cannot reset Standard '*'\n404 Domain not found",
        "ui": "AdminSettingsPage.tsx (Domains tab -> Reset action)",
        "notes": "Sets all override columns to NULL and is_new=false. Logs DOMAIN_RESET_TO_STANDARD."
    },
    {
        "id": "ADM-13",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Delete Domain Policy",
        "method": "DELETE",
        "path": "/api/v1/admin/domains/{domain_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: domain_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Domain policy deleted. Existing users now inherit Standard Configuration (*)."
        }),
        "errors": "400 Cannot delete Standard '*'\n404 Domain not found",
        "ui": "AdminSettingsPage.tsx (Domains tab -> Delete confirmation)",
        "notes": "Users remain active and automatically fall back to Standard (*). Logs DOMAIN_DELETED."
    },
    {
        "id": "ADM-14",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Get Standard Configuration (*)",
        "method": "GET",
        "path": "/api/v1/admin/settings/standard",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "dom_standard",
            "domain": "*",
            "status": "ALLOWED",
            "checklist_creation_enabled": False,
            "run_mode": "LIMITED",
            "daily_limit": 5,
            "weekly_limit": 30,
            "monthly_limit": 100,
            "max_files_per_run": 5,
            "max_file_size_mb": 25,
            "max_users": 10,
            "updated_at": "2026-12-10T09:00:00Z"
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminSettingsPage.tsx (Standard configuration tab)",
        "notes": "Returns the global fallback policy row (domain='*')."
    },
    {
        "id": "ADM-15",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Update Standard Configuration (*)",
        "method": "PUT",
        "path": "/api/v1/admin/settings/standard",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "status": "ALLOWED",
            "checklist_creation_enabled": False,
            "run_mode": "LIMITED",
            "daily_limit": 5,
            "weekly_limit": 30,
            "monthly_limit": 100,
            "max_files_per_run": 5,
            "max_file_size_mb": 25,
            "max_users": 10
        }),
        "response": "200 OK\n" + j({
            "domain": "*",
            "updated_at": "2026-12-11T11:30:00Z",
            "message": "Standard configuration saved."
        }),
        "errors": "401 Unauthorized\n403 Super Admin required\n422 All fields required (no nulls allowed on '*')",
        "ui": "AdminSettingsPage.tsx (Standard configuration -> Save button)",
        "notes": "Immediately affects all domains with null override fields. Logs DOMAIN_UPDATED."
    },
    {
        "id": "ADM-16",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "List Email Exceptions",
        "method": "GET",
        "path": "/api/v1/admin/exceptions",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "exc_1",
                    "email": "vip.consultant@gmail.com",
                    "reason": "External CAD standards advisor approved by VP Sales",
                    "created_by": "admin@technosoft.com",
                    "created_at": "2026-12-05T10:00:00Z"
                }
            ],
            "total": 1,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminSettingsPage.tsx (Email exceptions tab)",
        "notes": "Addresses listed here bypass blocked domain rules during signup."
    },
    {
        "id": "ADM-17",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Add Email Exception",
        "method": "POST",
        "path": "/api/v1/admin/exceptions",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "email": "partner.engineer@gmail.com",
            "reason": "Contract partner engineer approved by Sales"
        }),
        "response": "201 Created\n" + j({
            "id": "exc_01J...",
            "email": "partner.engineer@gmail.com",
            "reason": "Contract partner engineer approved by Sales",
            "created_by": "admin@technosoft.com",
            "created_at": "2026-12-11T11:35:00Z"
        }),
        "errors": "409 Email already in exception list\n422 Invalid email or empty reason",
        "ui": "AdminSettingsPage.tsx (Email exceptions -> Add exception form)",
        "notes": "Normalizes email to lowercase. Logs EMAIL_EXCEPTION_ADDED."
    },
    {
        "id": "ADM-18",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Remove Email Exception",
        "method": "DELETE",
        "path": "/api/v1/admin/exceptions/{exception_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: exception_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Email exception removed."
        }),
        "errors": "404 Exception not found",
        "ui": "AdminSettingsPage.tsx (Email exceptions -> Remove button)",
        "notes": "Logs EMAIL_EXCEPTION_REMOVED."
    },
    {
        "id": "ADM-19",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Get Platform Rules",
        "method": "GET",
        "path": "/api/v1/admin/settings/platform",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "max_failed_logins": 5,
            "lockout_minutes": 15,
            "verification_link_hours": 24,
            "otp_expiry_minutes": 10,
            "confidence_threshold": 70,
            "job_timeout_minutes": 15,
            "admin_notification_mode": "INSTANT",
            "file_retention_days": 30,
            "report_retention_months": 12,
            "timezone": "Asia/Kolkata"
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminSettingsPage.tsx (Platform rules tab)",
        "notes": "Singleton row in system_settings table."
    },
    {
        "id": "ADM-20",
        "portal": "Admin Portal",
        "module": "Domains & Settings",
        "name": "Update Platform Rules",
        "method": "PUT",
        "path": "/api/v1/admin/settings/platform",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "max_failed_logins": 5,
            "lockout_minutes": 15,
            "verification_link_hours": 24,
            "otp_expiry_minutes": 10,
            "confidence_threshold": 75,
            "job_timeout_minutes": 20,
            "admin_notification_mode": "DAILY_SUMMARY",
            "file_retention_days": 30,
            "report_retention_months": 12,
            "timezone": "Asia/Kolkata"
        }),
        "response": "200 OK\n" + j({
            "message": "Platform-wide settings saved.",
            "updated_at": "2026-12-11T11:40:00Z"
        }),
        "errors": "422 Out-of-range numeric values or invalid IANA timezone",
        "ui": "AdminSettingsPage.tsx (Platform rules -> Save platform rules)",
        "notes": "Validates bounds (e.g., confidence_threshold 50-99, max_failed_logins 3-10, IANA tz via zoneinfo). Logs PLATFORM_SETTINGS_UPDATED."
    },

    # Module D: Projects, Checklists & Samples (14 APIs)
    {
        "id": "ADM-21",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "List All Projects",
        "method": "GET",
        "path": "/api/v1/admin/projects",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: scope (optional: STANDARD|DOMAIN), domain (optional)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "proj_std_mech",
                    "name": "Mechanical Assembly QC",
                    "description": "Standard ISO 128 quality control workflows.",
                    "scope": "STANDARD",
                    "domain": None,
                    "checklist_count": 1,
                    "created_by_email": "admin@technosoft.com",
                    "updated_at": "2026-12-01T14:00:00Z"
                }
            ]
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminChecklistsPage.tsx (Level 1: Left Projects panel)",
        "notes": "Sorted by scope ASC, name ASC."
    },
    {
        "id": "ADM-22",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Create Project",
        "method": "POST",
        "path": "/api/v1/admin/projects",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "name": "Piping & P&ID QC",
            "description": "Isometric piping drawing verification.",
            "scope": "STANDARD",
            "domain": None
        }),
        "response": "201 Created\n" + j({
            "id": "proj_01J...",
            "name": "Piping & P&ID QC",
            "description": "Isometric piping drawing verification.",
            "scope": "STANDARD",
            "domain": None,
            "created_at": "2026-12-11T11:45:00Z"
        }),
        "errors": "422 Domain required when scope=DOMAIN",
        "ui": "AdminChecklistsPage.tsx (New project modal)",
        "notes": "Logs PROJECT_CREATED."
    },
    {
        "id": "ADM-23",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Update Project",
        "method": "PUT",
        "path": "/api/v1/admin/projects/{project_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": j({
            "name": "Mechanical Assembly QC (ISO 128)",
            "description": "Updated summary.",
            "scope": "DOMAIN",
            "domain": "abc.com"
        }),
        "response": "200 OK\n" + j({
            "id": "proj_std_mech",
            "name": "Mechanical Assembly QC (ISO 128)",
            "scope": "DOMAIN",
            "domain": "abc.com",
            "updated_at": "2026-12-11T11:50:00Z"
        }),
        "errors": "404 Project not found\n422 Domain required when scope=DOMAIN",
        "ui": "AdminChecklistsPage.tsx (Edit project modal)",
        "notes": "Automatically syncs scope & domain on all child checklists in the same DB transaction. Logs PROJECT_UPDATED."
    },
    {
        "id": "ADM-24",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Delete Project",
        "method": "DELETE",
        "path": "/api/v1/admin/projects/{project_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Project, its checklists, and sample drawings were deleted."
        }),
        "errors": "404 Project not found",
        "ui": "AdminChecklistsPage.tsx (Delete project confirmation)",
        "notes": "Cascade deletes child checklists & sample_pdfs while keeping historical qc_runs intact. Logs PROJECT_DELETED."
    },
    {
        "id": "ADM-25",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "List Checklists by Project",
        "method": "GET",
        "path": "/api/v1/admin/projects/{project_id}/checklists",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id | Query: page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "cl_std_1",
                    "project_id": "proj_std_mech",
                    "name": "Standard Mechanical CAD Drawing QC (ISO 128)",
                    "description": "Core checks for Title Block, BOM, Dimensions & Notes.",
                    "items_count": 8,
                    "version": 2,
                    "status": "PUBLISHED",
                    "updated_at": "2026-12-01T14:00:00Z"
                }
            ],
            "total": 1,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "404 Project not found",
        "ui": "AdminChecklistsPage.tsx (Level 2: Checklists table)",
        "notes": "Returns both DRAFT and PUBLISHED checklists for admin management."
    },
    {
        "id": "ADM-26",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Get Checklist Detail & Items",
        "method": "GET",
        "path": "/api/v1/admin/checklists/{checklist_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "cl_std_1",
            "project_id": "proj_std_mech",
            "name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "description": "Core checks.",
            "scope": "STANDARD",
            "domain": None,
            "version": 2,
            "status": "PUBLISHED",
            "items": [
                {
                    "id": "ci_101",
                    "section": "Title Block",
                    "title": "Verify title block present on every sheet.",
                    "severity": "major",
                    "expected": "PASS if title block has PART NO and REV.",
                    "cad_fetchers": ["Title block", "Sheets", "Document info"],
                    "sort_order": 1
                }
            ]
        }),
        "errors": "404 Checklist not found",
        "ui": "ChecklistBuilderModal.tsx (mode='ADMIN', Edit checks)",
        "notes": "Loads all ordered check items into the master-detail Checklist Builder modal."
    },
    {
        "id": "ADM-27",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Create Checklist with Items",
        "method": "POST",
        "path": "/api/v1/admin/projects/{project_id}/checklists",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": j({
            "name": "Sheet Metal PDF Checklist",
            "description": "Flat pattern & bend table checks.",
            "status": "PUBLISHED",
            "items": [
                {
                    "section": "Bend Details",
                    "title": "Bend radius & angle table present",
                    "severity": "major",
                    "expected": "PASS if all bends list direction, angle, and radius.",
                    "cad_fetchers": ["Bend table", "Sheets"],
                    "sort_order": 1
                }
            ]
        }),
        "response": "201 Created\n" + j({
            "id": "cl_01J...",
            "project_id": "proj_std_sheet",
            "name": "Sheet Metal PDF Checklist",
            "version": 1,
            "status": "PUBLISHED",
            "items_count": 1,
            "created_at": "2026-12-11T11:55:00Z"
        }),
        "errors": "404 Project not found\n422 At least 1 check item required",
        "ui": "ChecklistBuilderModal.tsx (mode='ADMIN', Create checklist)",
        "notes": "Inherits scope & domain from parent project. Inserts checklist + checklist_items atomically. Logs CHECKLIST_CREATED."
    },
    {
        "id": "ADM-28",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Update Checklist & Items",
        "method": "PUT",
        "path": "/api/v1/admin/checklists/{checklist_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": j({
            "name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "description": "Updated checks.",
            "status": "PUBLISHED",
            "items": [
                {
                    "id": "ci_101",
                    "section": "Title Block",
                    "title": "Verify title block present on every sheet.",
                    "severity": "major",
                    "expected": "PASS if PART NO and REV populated.",
                    "cad_fetchers": ["Title block", "Sheets"],
                    "sort_order": 1
                }
            ]
        }),
        "response": "200 OK\n" + j({
            "id": "cl_std_1",
            "version": 3,
            "status": "PUBLISHED",
            "items_count": 1,
            "updated_at": "2026-12-11T12:00:00Z"
        }),
        "errors": "404 Checklist not found\n422 At least 1 check item required",
        "ui": "ChecklistBuilderModal.tsx (mode='ADMIN', Save as vN+1)",
        "notes": "Auto-increments version by +1. Past QC runs retain snapshot of their original checklist version. Logs CHECKLIST_UPDATED."
    },
    {
        "id": "ADM-29",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Toggle Checklist Publish Status",
        "method": "PATCH",
        "path": "/api/v1/admin/checklists/{checklist_id}/status",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": j({
            "status": "DRAFT"
        }),
        "response": "200 OK\n" + j({
            "id": "cl_std_1",
            "status": "DRAFT",
            "updated_at": "2026-12-11T12:05:00Z"
        }),
        "errors": "404 Checklist not found\n422 Invalid status",
        "ui": "AdminChecklistsPage.tsx (Publish / Unpublish action)",
        "notes": "Toggles PUBLISHED <-> DRAFT without bumping version. Logs CHECKLIST_STATUS_CHANGED."
    },
    {
        "id": "ADM-30",
        "portal": "Admin Portal",
        "module": "Projects & Checklists",
        "name": "Delete Checklist",
        "method": "DELETE",
        "path": "/api/v1/admin/checklists/{checklist_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Checklist deleted."
        }),
        "errors": "404 Checklist not found",
        "ui": "AdminChecklistsPage.tsx (Delete checklist confirmation)",
        "notes": "Preserves historical run snapshots. Logs CHECKLIST_DELETED."
    },
    {
        "id": "ADM-31",
        "portal": "Admin Portal",
        "module": "Sample Drawings",
        "name": "List Sample PDFs",
        "method": "GET",
        "path": "/api/v1/admin/sample-pdfs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: project_id (optional), checklist_id (optional), page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "pdf_1",
                    "project_id": "proj_std_mech",
                    "project_name": "Mechanical Assembly QC",
                    "checklist_id": "cl_std_1",
                    "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
                    "file_name": "Gearbox_Housing_Assembly_RevC.pdf",
                    "category": "Mechanical Assembly",
                    "size_mb": 4.2,
                    "pages": 3,
                    "uploaded_by": "admin@technosoft.com",
                    "uploaded_at": "2026-11-18T10:00:00Z",
                    "description": "3-sheet ISO 128 assembly drawing."
                }
            ],
            "total": 3,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminChecklistsPage.tsx (Sample drawings tab)",
        "notes": "Supports cascading Project -> Checklist hierarchy filtering."
    },
    {
        "id": "ADM-32",
        "portal": "Admin Portal",
        "module": "Sample Drawings",
        "name": "Upload Sample PDF",
        "method": "POST",
        "path": "/api/v1/admin/sample-pdfs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Content-Type: multipart/form-data",
        "request": "FormData fields:\n- file: <.pdf binary>\n- project_id: string\n- checklist_id: string\n- category: string\n- pages: integer (>=1)\n- description: string (optional)",
        "response": "201 Created\n" + j({
            "id": "pdf_01J...",
            "project_id": "proj_std_mech",
            "checklist_id": "cl_std_1",
            "file_name": "Valve_Body_RevB.pdf",
            "category": "Mechanical",
            "size_mb": 3.14,
            "pages": 2,
            "uploaded_by": "admin@technosoft.com",
            "uploaded_at": "2026-12-11T12:10:00Z"
        }),
        "errors": "400 Non-PDF file rejected\n404 Project/Checklist not found\n422 Invalid pages or missing fields",
        "ui": "AdminChecklistsPage.tsx (Upload sample drawing modal)",
        "notes": "Validates PDF magic bytes, stores in S3/MinIO samples bucket, inserts row in sample_pdfs. Logs SAMPLE_PDF_UPLOADED."
    },
    {
        "id": "ADM-33",
        "portal": "Admin Portal",
        "module": "Sample Drawings",
        "name": "Get Sample PDF Preview URL",
        "method": "GET",
        "path": "/api/v1/admin/sample-pdfs/{sample_id}/preview-url",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: sample_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "pdf_1",
            "file_name": "Gearbox_Housing_Assembly_RevC.pdf",
            "preview_url": "https://s3.amazonaws.com/cad-qc-samples/pdf_1.pdf?X-Amz-Expires=300",
            "expires_in_seconds": 300,
            "pages": 3,
            "size_mb": 4.2
        }),
        "errors": "404 Sample PDF not found",
        "ui": "AdminChecklistsPage.tsx (Sample drawings -> Preview modal)",
        "notes": "Generates 5-minute TTL signed URL for inline PDF viewer."
    },
    {
        "id": "ADM-34",
        "portal": "Admin Portal",
        "module": "Sample Drawings",
        "name": "Delete Sample PDF",
        "method": "DELETE",
        "path": "/api/v1/admin/sample-pdfs/{sample_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: sample_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Sample PDF deleted."
        }),
        "errors": "404 Sample PDF not found",
        "ui": "AdminChecklistsPage.tsx (Sample drawings -> Delete confirmation)",
        "notes": "Deletes object from S3/MinIO and DB row. Past runs keep their file metadata snapshot. Logs SAMPLE_PDF_DELETED."
    },

    # Module E: QC Runs Monitoring (3 APIs)
    {
        "id": "ADM-35",
        "portal": "Admin Portal",
        "module": "QC Runs Monitoring",
        "name": "List All QC Runs & KPIs",
        "method": "GET",
        "path": "/api/v1/admin/qc-runs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, status (ALL|QUEUED|PROCESSING|COMPLETED|FAILED|CANCELLED), domain, date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "kpis": {
                "runs_in_range": 3,
                "total_all_time": 3,
                "in_progress": 0,
                "failed_refunded": 1,
                "checks_flagged_pct": 22
            },
            "items": [
                {
                    "id": "run_789",
                    "user_name": "Ananya Sharma",
                    "user_email": "ananya.sharma@abc.com",
                    "domain": "abc.com",
                    "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
                    "checklist_version": 2,
                    "files_count": 2,
                    "status": "COMPLETED",
                    "summary": {"total": 6, "passed": 4, "failed": 1, "flagged": 1},
                    "created_at": "2026-12-10T09:50:00Z"
                }
            ],
            "total": 3,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminRunsPage.tsx (KPI strip + Runs monitoring table)",
        "notes": "search matches run id, user_email, or checklist_name. Sorted by created_at DESC."
    },
    {
        "id": "ADM-36",
        "portal": "Admin Portal",
        "module": "QC Runs Monitoring",
        "name": "Get Admin QC Run Detail",
        "method": "GET",
        "path": "/api/v1/admin/qc-runs/{run_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "run_789",
            "user_name": "Ananya Sharma",
            "user_email": "ananya.sharma@abc.com",
            "domain": "abc.com",
            "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "checklist_version": 2,
            "status": "COMPLETED",
            "counts_toward_quota": True,
            "error": None,
            "files": [
                {"id": "rf_1", "file_name": "Gearbox_Housing_Assembly_RevC.pdf", "size_mb": 4.2}
            ],
            "summary": {"total": 6, "passed": 4, "failed": 1, "flagged": 1},
            "item_results": [
                {
                    "item_id": "ci_101",
                    "section": "Title Block",
                    "title": "Drawing number & revision present",
                    "result": "PASS",
                    "confidence": 96,
                    "remarks": "Found DRG-4490 Rev C."
                }
            ],
            "created_at": "2026-12-10T09:50:00Z",
            "completed_at": "2026-12-10T09:51:40Z"
        }),
        "errors": "404 Run not found",
        "ui": "AdminRunsPage.tsx (View Run SlideOver)",
        "notes": "Super Admin can inspect any user's run across all domains."
    },
    {
        "id": "ADM-37",
        "portal": "Admin Portal",
        "module": "QC Runs Monitoring",
        "name": "Cancel Run & Refund Quota",
        "method": "POST",
        "path": "/api/v1/admin/qc-runs/{run_id}/cancel",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "run_id": "run_801",
            "status": "CANCELLED",
            "counts_toward_quota": False,
            "message": "Run cancelled and user quota credit refunded."
        }),
        "errors": "400 Run is not QUEUED or PROCESSING\n404 Run not found",
        "ui": "AdminRunsPage.tsx (SlideOver -> Cancel run and refund button)",
        "notes": "Super Admin can cancel both QUEUED and PROCESSING runs, revoking Celery worker task and refunding quota. Logs QC_RUN_CANCELLED."
    },

    # Module F: Audit Logs (2 APIs)
    {
        "id": "ADM-38",
        "portal": "Admin Portal",
        "module": "Audit Logs",
        "name": "List Audit Logs",
        "method": "GET",
        "path": "/api/v1/admin/audit-logs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, entity, actor_role (ALL|SUPER_ADMIN|USER), date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "log_1",
                    "actor_id": "u_admin_1",
                    "actor_email": "admin@technosoft.com",
                    "actor_role": "SUPER_ADMIN",
                    "action": "DOMAIN_UPDATED",
                    "entity": "domain_settings",
                    "entity_id": "abc.com",
                    "old_value": "dailyLimit: 5, checklistCreation: false",
                    "new_value": "dailyLimit: 10, checklistCreation: true",
                    "ip": "103.42.88.14",
                    "created_at": "2026-12-10T10:30:00Z"
                }
            ],
            "total": 125,
            "page": 1,
            "page_size": 10,
            "total_pages": 13
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminAuditLogsPage.tsx (Audit log table)",
        "notes": "Append-only compliance table (no PUT/PATCH/DELETE APIs). Sorted by created_at DESC."
    },
    {
        "id": "ADM-39",
        "portal": "Admin Portal",
        "module": "Audit Logs",
        "name": "Export Audit Logs CSV",
        "method": "GET",
        "path": "/api/v1/admin/audit-logs/export",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, entity, actor_role, date_preset, from_date, to_date",
        "request": "None",
        "response": "200 OK (text/csv)\nContent-Disposition: attachment; filename=\"audit-log-2026-12-11.csv\"\nColumns: Time, Actor, Role, Action, Entity, Entity ID, Old value, New value, IP",
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminAuditLogsPage.tsx (Export CSV button)",
        "notes": "Streams filtered CSV and records AUDIT_LOG_EXPORTED."
    },

    # Module G: Error Logs (3 APIs)
    {
        "id": "ADM-40",
        "portal": "Admin Portal",
        "module": "Error Logs",
        "name": "List Error Logs & Severity KPIs",
        "method": "GET",
        "path": "/api/v1/admin/error-logs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, severity (ALL|CRITICAL|ERROR|WARNING), source (ALL|QC_ENGINE|UPLOAD|AUTH|API|SYSTEM), domain, date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "kpis": {
                "errors_in_range": 6,
                "total_all_time": 6,
                "critical": 1,
                "error": 2,
                "warning": 3
            },
            "items": [
                {
                    "id": "err_101",
                    "code": "QC_ENGINE_TIMEOUT",
                    "severity": "CRITICAL",
                    "source": "QC_ENGINE",
                    "message": "QC Engine failed after 3 retries while parsing Corrupted_Scan_Drawing.pdf",
                    "actor_email": "vikram.patel@xyz.com",
                    "domain": "xyz.com",
                    "endpoint": "POST /api/v1/user/qc-runs",
                    "created_at": "2026-12-10T09:14:22Z"
                }
            ],
            "total": 6,
            "page": 1,
            "page_size": 10,
            "total_pages": 1
        }),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminErrorLogsPage.tsx (KPI cards + Error log table)",
        "notes": "search matches code, message, actor_email, entity_id, or endpoint."
    },
    {
        "id": "ADM-41",
        "portal": "Admin Portal",
        "module": "Error Logs",
        "name": "Get Error Log Diagnostic Detail",
        "method": "GET",
        "path": "/api/v1/admin/error-logs/{error_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: error_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "err_101",
            "code": "QC_ENGINE_TIMEOUT",
            "severity": "CRITICAL",
            "source": "QC_ENGINE",
            "message": "QC Engine failed after 3 retries while parsing Corrupted_Scan_Drawing.pdf",
            "details": "Worker celery@qc-worker-02 timed out after 900s on OCR pass (page 4). Quota credit automatically refunded.",
            "actor_email": "vikram.patel@xyz.com",
            "domain": "xyz.com",
            "entity_id": "run_799",
            "endpoint": "POST /api/v1/user/qc-runs",
            "ip": "117.204.45.12",
            "created_at": "2026-12-10T09:14:22Z"
        }),
        "errors": "404 Error log not found",
        "ui": "AdminErrorLogsPage.tsx (Inspect SlideOver)",
        "notes": "Returns full diagnostic stack/context for troubleshooting."
    },
    {
        "id": "ADM-42",
        "portal": "Admin Portal",
        "module": "Error Logs",
        "name": "Export Error Logs CSV",
        "method": "GET",
        "path": "/api/v1/admin/error-logs/export",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, severity, source, domain, date_preset, from_date, to_date",
        "request": "None",
        "response": "200 OK (text/csv)\nContent-Disposition: attachment; filename=\"error-log-2026-12-11.csv\"\nColumns: Time, Severity, Source, Code, Message, User, Domain, Endpoint, Entity, IP",
        "errors": "401 Unauthorized\n403 Super Admin required",
        "ui": "AdminErrorLogsPage.tsx (Export CSV button)",
        "notes": "Streams filtered CSV and records ERROR_LOG_EXPORTED in audit_logs."
    },
]
