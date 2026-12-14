import json


def j(obj) -> str:
    """Clean pretty-printed JSON string for Excel cells."""
    return json.dumps(obj, indent=2)


def ok_obj(message: str, data: dict, status: int = 200) -> str:
    return j({"status": status, "message": message, "data": data})


def ok_list(message: str, data: list, extra: dict | None = None, status: int = 200) -> str:
    body = {"status": status, "message": message, "data": data}
    if extra:
        body.update(extra)
    return j(body)


def ok_msg(message: str, status: int = 200) -> str:
    return j({"status": status, "message": message})


ADMIN_PORTAL_APIS = [
    # Module A: Dashboard (3 APIs)
    {
        "module": "Dashboard",
        "name": "Get Dashboard KPI Summary",
        "method": "GET",
        "path": "/api/v1/admin/dashboard/summary",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: date_preset (ALL|TODAY|THIS_WEEK|THIS_MONTH|CUSTOM), from_date, to_date",
        "request": "None",
        "response": ok_obj(
            "Dashboard summary fetched successfully.",
            {
                "active_users": 3,
                "total_users": 6,
                "pending_activation": 2,
                "completed_runs": 2,
                "failed_runs": 1,
                "total_runs_all_time": 3,
                "checks_flagged_pct": 22,
                "confidence_threshold": 70
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required\n422 Invalid date range",
        "notes": "Runs and flagged percentage respect the date filter; active_users, total_users, and pending_activation reflect current account totals."
    },
    {
        "module": "Dashboard",
        "name": "Get Recent Signups & Pending Activation",
        "method": "GET",
        "path": "/api/v1/admin/dashboard/recent-signups",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: date_preset, from_date, to_date, limit (default=6), pending_limit (default=4)",
        "request": "None",
        "response": ok_obj(
            "Recent signups fetched successfully.",
            {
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
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Returns date-scoped signups sorted by created_at DESC plus top pending activation accounts."
    },
    {
        "module": "Dashboard",
        "name": "Get Recent Activities",
        "method": "GET",
        "path": "/api/v1/admin/dashboard/recent-activities",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: date_preset, from_date, to_date, limit (default=8)",
        "request": "None",
        "response": ok_list(
            "Recent activities fetched successfully.",
            [
                {
                    "id": "log_1",
                    "actor_email": "admin@technosoft.com",
                    "actor_role": "SUPER_ADMIN",
                    "action": "DOMAIN_UPDATED",
                    "entity": "domain_settings",
                    "entity_id": "abc.com",
                    "new_value": "status:BLOCKED",
                    "created_at": "2026-12-11T11:25:00Z"
                },
                {
                    "id": "log_2",
                    "actor_email": "ananya.sharma@abc.com",
                    "actor_role": "USER",
                    "action": "QC_RUN_COMPLETED",
                    "entity": "qc_runs",
                    "entity_id": "run_789",
                    "new_value": "COMPLETED",
                    "created_at": "2026-12-11T10:05:00Z"
                }
            ]
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Date-scoped audit feed for the Admin Dashboard Recent activities panel (newest first). Full history remains on GET /api/v1/admin/audit-logs."
    },

    # Module B: Users & Access (4 APIs - CSV export handled on FE)
    {
        "module": "Users & Access",
        "name": "List Users (Pending & All)",
        "method": "GET",
        "path": "/api/v1/admin/users",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: tab (pending|all, default=pending), search, status (ALL|PENDING_EMAIL|ACTIVE|SUSPENDED|REJECTED), page, page_size",
        "request": "None",
        "response": ok_list(
            "Users fetched successfully.",
            [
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
                    "run_count": 19,
                    "last_login_at": "2026-12-10T10:15:00Z",
                    "created_at": "2026-12-02T09:00:00Z"
                }
            ],
            extra={
                "counts": {"pending": 2, "all": 6},
                "pagination": {"total": 6, "page": 1, "page_size": 10, "total_pages": 1}
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "search matches full_name, email, company_name, or domain (case-insensitive ILIKE). CSV export is handled on the frontend using this response."
    },
    {
        "module": "Users & Access",
        "name": "Get User Detail & Effective Policy",
        "method": "GET",
        "path": "/api/v1/admin/users/{user_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: user_id",
        "request": "None",
        "response": ok_obj(
            "User details fetched successfully.",
            {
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
                    "can_create_checklist": True,
                    "max_projects": 20,
                    "max_checklists_per_project": 15,
                    "max_items_per_checklist": 100
                }
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required\n404 User not found",
        "notes": "Powers both read-only pending user details and the Manage user role/overrides drawer."
    },
    {
        "module": "Users & Access",
        "name": "Update User Account Status",
        "method": "PATCH",
        "path": "/api/v1/admin/users/{user_id}/status",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: user_id",
        "request": j({
            "status": "SUSPENDED"
        }),
        "response": ok_obj(
            "User status updated to SUSPENDED.",
            {
                "id": "u_user_1",
                "email": "ananya.sharma@abc.com",
                "status": "SUSPENDED"
            }
        ),
        "errors": "400 Cannot suspend own account / invalid status transition\n404 User not found",
        "notes": "Supports ACTIVE <-> SUSPENDED. On SUSPENDED, revokes active refresh tokens and sends suspension email. Logs USER_STATUS_CHANGED."
    },
    {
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
        "response": ok_obj(
            "User role and quota overrides updated successfully.",
            {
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
                    "can_create_checklist": True,
                    "max_projects": 20,
                    "max_checklists_per_project": 15,
                    "max_items_per_checklist": 100
                }
            }
        ),
        "errors": "400 Cannot change own role / negative quota value\n404 User not found",
        "notes": "Null override fields inherit from domain_settings (and then Standard '*'). Logs USER_PERMISSIONS_UPDATED."
    },

    # Module C: Domains & Settings (12 APIs)
    {
        "module": "Domains & Settings",
        "name": "List Domain Policies",
        "method": "GET",
        "path": "/api/v1/admin/domains",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: page, page_size, search (optional)",
        "request": "None",
        "response": ok_list(
            "Domain policies fetched successfully.",
            [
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
                    "max_projects": 20,
                    "max_checklists_per_project": 15,
                    "max_items_per_checklist": 100,
                    "has_overrides": True,
                    "is_new": False,
                    "user_count": 5,
                    "runs_this_month": 48,
                    "last_activity_at": "2026-12-10T10:15:00Z"
                }
            ],
            extra={"pagination": {"total": 7, "page": 1, "page_size": 10, "total_pages": 1}}
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Excludes Standard '*' row. Null fields indicate inheritance from Standard Configuration (*)."
    },
    {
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
            "max_projects": 20,
            "max_checklists_per_project": 15,
            "max_items_per_checklist": 100,
            "notes": "Enterprise prospect"
        }),
        "response": ok_obj(
            "Domain policy created successfully.",
            {
                "id": "dom_01J...",
                "domain": "acme.com",
                "status": "ALLOWED",
                "created_from": "ADMIN",
                "has_overrides": True,
                "user_count": 0,
                "runs_this_month": 0,
                "last_activity_at": "2026-12-11T11:20:00Z"
            },
            status=201
        ),
        "errors": "409 Domain already configured\n422 Invalid domain format or negative limits",
        "notes": "Any field passed as null inherits Standard (*). max_users=-1 means unlimited users. max_projects / max_checklists_per_project / max_items_per_checklist use the same -1=unlimited contract. Logs DOMAIN_CREATED."
    },
    {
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
            "max_projects": None,
            "max_checklists_per_project": None,
            "max_items_per_checklist": None,
            "notes": "Blocked by admin"
        }),
        "response": ok_obj(
            "Domain policy updated successfully.",
            {
                "id": "dom_xyz",
                "domain": "xyz.com",
                "status": "BLOCKED",
                "suspended_users_count": 2,
                "is_new": False,
                "last_activity_at": "2026-12-11T11:25:00Z"
            }
        ),
        "errors": "400 Cannot edit '*' via this endpoint\n404 Domain not found\n422 Validation error",
        "notes": "Clears is_new flag. If status is set to BLOCKED, automatically suspends all non-SUPER_ADMIN users on this domain and revokes their sessions. Logs DOMAIN_UPDATED."
    },
    {
        "module": "Domains & Settings",
        "name": "Reset Domain to Standard (*)",
        "method": "POST",
        "path": "/api/v1/admin/domains/{domain_id}/reset",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: domain_id",
        "request": "None",
        "response": ok_obj(
            "Domain reset to inherit Standard Configuration (*).",
            {
                "id": "dom_abc",
                "domain": "abc.com",
                "has_overrides": False
            }
        ),
        "errors": "400 Cannot reset Standard '*'\n404 Domain not found",
        "notes": "Sets all override columns to NULL and is_new=false. Logs DOMAIN_RESET_TO_STANDARD."
    },
    {
        "module": "Domains & Settings",
        "name": "Delete Domain Policy",
        "method": "DELETE",
        "path": "/api/v1/admin/domains/{domain_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: domain_id",
        "request": "None",
        "response": ok_msg("Domain policy deleted. Existing users now inherit Standard Configuration (*)."),
        "errors": "400 Cannot delete Standard '*'\n404 Domain not found",
        "notes": "Users remain active and automatically fall back to Standard (*). Logs DOMAIN_DELETED."
    },
    {
        "module": "Domains & Settings",
        "name": "Get Standard Configuration (*)",
        "method": "GET",
        "path": "/api/v1/admin/settings/standard",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": ok_obj(
            "Standard configuration fetched successfully.",
            {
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
                "max_projects": 10,
                "max_checklists_per_project": 10,
                "max_items_per_checklist": 50,
                "updated_at": "2026-12-10T09:00:00Z"
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Returns the global fallback policy row (domain='*')."
    },
    {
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
            "max_users": 10,
            "max_projects": 10,
            "max_checklists_per_project": 10,
            "max_items_per_checklist": 50
        }),
        "response": ok_obj(
            "Standard configuration saved successfully.",
            {
                "domain": "*",
                "updated_at": "2026-12-11T11:30:00Z"
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required\n422 All fields required (no nulls allowed on '*')",
        "notes": "Immediately affects all domains with null override fields. Logs DOMAIN_UPDATED."
    },
    {
        "module": "Domains & Settings",
        "name": "List Email Exceptions",
        "method": "GET",
        "path": "/api/v1/admin/exceptions",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: page, page_size",
        "request": "None",
        "response": ok_list(
            "Email exceptions fetched successfully.",
            [
                {
                    "id": "exc_1",
                    "email": "vip.consultant@gmail.com",
                    "reason": "External CAD standards advisor approved by VP Sales",
                    "created_by": "admin@technosoft.com",
                    "created_at": "2026-12-05T10:00:00Z"
                }
            ],
            extra={"pagination": {"total": 1, "page": 1, "page_size": 10, "total_pages": 1}}
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Addresses listed here bypass blocked domain rules during signup."
    },
    {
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
        "response": ok_obj(
            "Email exception added successfully.",
            {
                "id": "exc_01J...",
                "email": "partner.engineer@gmail.com",
                "reason": "Contract partner engineer approved by Sales",
                "created_by": "admin@technosoft.com",
                "created_at": "2026-12-11T11:35:00Z"
            },
            status=201
        ),
        "errors": "409 Email already in exception list\n422 Invalid email or empty reason",
        "notes": "Normalizes email to lowercase. Logs EMAIL_EXCEPTION_ADDED."
    },
    {
        "module": "Domains & Settings",
        "name": "Remove Email Exception",
        "method": "DELETE",
        "path": "/api/v1/admin/exceptions/{exception_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: exception_id",
        "request": "None",
        "response": ok_msg("Email exception removed successfully."),
        "errors": "404 Exception not found",
        "notes": "Logs EMAIL_EXCEPTION_REMOVED."
    },
    {
        "module": "Domains & Settings",
        "name": "Get Platform Rules",
        "method": "GET",
        "path": "/api/v1/admin/settings/platform",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": ok_obj(
            "Platform settings fetched successfully.",
            {
                "max_failed_logins": 5,
                "lockout_minutes": 15,
                "verification_link_hours": 24,
                "otp_expiry_minutes": 10,
                "confidence_threshold": 70,
                "job_timeout_minutes": 15,
                "report_retention_days": 30,
                "timezone": "Asia/Kolkata"
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Singleton row in platform_settings. Uploaded PDFs are not retained; report_retention_days controls generated QC report retention (default 30)."
    },
    {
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
            "report_retention_days": 30,
            "timezone": "Asia/Kolkata"
        }),
        "response": ok_obj(
            "Platform settings saved successfully.",
            {
                "updated_at": "2026-12-11T11:40:00Z"
            }
        ),
        "errors": "422 Out-of-range numeric values or invalid IANA timezone",
        "notes": "Validates bounds (confidence_threshold 50-99, max_failed_logins 3-10, IANA tz via zoneinfo). Logs PLATFORM_SETTINGS_UPDATED."
    },

    # Module D: Projects & Checklists (10 APIs)
    {
        "module": "Projects & Checklists",
        "name": "List All Projects",
        "method": "GET",
        "path": "/api/v1/admin/projects",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: scope (optional: STANDARD|DOMAIN), domain (optional)",
        "request": "None",
        "response": ok_list(
            "Projects fetched successfully.",
            [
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
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Sorted by scope ASC, name ASC."
    },
    {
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
        "response": ok_obj(
            "Project created successfully.",
            {
                "id": "proj_01J...",
                "name": "Piping & P&ID QC",
                "description": "Isometric piping drawing verification.",
                "scope": "STANDARD",
                "domain": None,
                "created_at": "2026-12-11T11:45:00Z"
            },
            status=201
        ),
        "errors": "422 Domain required when scope=DOMAIN",
        "notes": "Logs PROJECT_CREATED."
    },
    {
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
        "response": ok_obj(
            "Project updated successfully.",
            {
                "id": "proj_std_mech",
                "name": "Mechanical Assembly QC (ISO 128)",
                "scope": "DOMAIN",
                "domain": "abc.com",
                "updated_at": "2026-12-11T11:50:00Z"
            }
        ),
        "errors": "404 Project not found\n422 Domain required when scope=DOMAIN",
        "notes": "Automatically syncs scope & domain on all child checklists in the same DB transaction. Logs PROJECT_UPDATED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Delete Project",
        "method": "DELETE",
        "path": "/api/v1/admin/projects/{project_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": "None",
        "response": ok_msg("Project, its checklists, and sample drawings were deleted."),
        "errors": "404 Project not found",
        "notes": "Cascade deletes child checklists & sample_pdfs while keeping historical qc_runs intact. Logs PROJECT_DELETED."
    },
    {
        "module": "Projects & Checklists",
        "name": "List Checklists by Project",
        "method": "GET",
        "path": "/api/v1/admin/projects/{project_id}/checklists",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id | Query: page, page_size",
        "request": "None",
        "response": ok_list(
            "Project checklists fetched successfully.",
            [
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
            extra={"pagination": {"total": 1, "page": 1, "page_size": 10, "total_pages": 1}}
        ),
        "errors": "404 Project not found",
        "notes": "Returns both DRAFT and PUBLISHED checklists for admin management."
    },
    {
        "module": "Projects & Checklists",
        "name": "Get Checklist Detail & Items",
        "method": "GET",
        "path": "/api/v1/admin/checklists/{checklist_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": "None",
        "response": ok_obj(
            "Checklist fetched successfully.",
            {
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
            }
        ),
        "errors": "404 Checklist not found",
        "notes": "Loads all ordered check items into the master-detail Checklist Builder modal."
    },
    {
        "module": "Projects & Checklists",
        "name": "Create Checklist",
        "method": "POST",
        "path": "/api/v1/admin/projects/{project_id}/checklists",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": j({
            "name": "Sheet Metal PDF Checklist",
            "description": "Flat pattern and bend table checks.",
            "status": "DRAFT"
        }),
        "response": ok_obj(
            "Checklist created successfully.",
            {
                "id": "cl_01J...",
                "project_id": "proj_std_sheet",
                "name": "Sheet Metal PDF Checklist",
                "version": 1,
                "status": "DRAFT",
                "items_count": 0,
                "created_at": "2026-12-11T11:55:00Z"
            },
            status=201
        ),
        "errors": "404 Project not found\n422 Validation error",
        "notes": "Creates checklist shell only (no items). Inherits scope and domain from parent project. Add items via Check Item APIs. Logs CHECKLIST_CREATED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Update Checklist Details",
        "method": "PUT",
        "path": "/api/v1/admin/checklists/{checklist_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": j({
            "name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "description": "Updated summary.",
            "status": "PUBLISHED"
        }),
        "response": ok_obj(
            "Checklist details updated successfully.",
            {
                "id": "cl_std_1",
                "version": 3,
                "status": "PUBLISHED",
                "items_count": 8,
                "updated_at": "2026-12-11T12:00:00Z"
            }
        ),
        "errors": "404 Checklist not found\n422 Validation error",
        "notes": "Updates name/description/status only. Does not replace check items. Version increments by +1. Logs CHECKLIST_UPDATED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Create Check Item",
        "method": "POST",
        "path": "/api/v1/admin/checklists/{checklist_id}/items",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": j({
            "section": "Title Block",
            "title": "Verify title block present on every sheet.",
            "severity": "major",
            "expected": "PASS if PART NO and REV populated.",
            "cad_fetchers": ["Title block", "Sheets"],
            "sort_order": 1
        }),
        "response": ok_obj(
            "Check item created successfully.",
            {
                "id": "ci_01J...",
                "checklist_id": "cl_std_1",
                "section": "Title Block",
                "title": "Verify title block present on every sheet.",
                "severity": "major",
                "sort_order": 1,
                "checklist_version": 4
            },
            status=201
        ),
        "errors": "404 Checklist not found\n422 Validation error\n403 Item limit exceeded (max_items_per_checklist)",
        "notes": "Appends one item under the checklist. Bumps parent checklist version. Logs CHECK_ITEM_CREATED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Update Check Item",
        "method": "PUT",
        "path": "/api/v1/admin/checklists/{checklist_id}/items/{item_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id, item_id",
        "request": j({
            "section": "Title Block",
            "title": "Verify title block present on every sheet.",
            "severity": "critical",
            "expected": "PASS if PART NO and REV populated.",
            "cad_fetchers": ["Title block", "Sheets"],
            "sort_order": 1
        }),
        "response": ok_obj(
            "Check item updated successfully.",
            {
                "id": "ci_101",
                "checklist_id": "cl_std_1",
                "severity": "critical",
                "checklist_version": 5,
                "updated_at": "2026-12-11T12:02:00Z"
            }
        ),
        "errors": "404 Checklist or item not found\n422 Validation error",
        "notes": "Updates a single item. Bumps parent checklist version. Logs CHECK_ITEM_UPDATED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Delete Check Item",
        "method": "DELETE",
        "path": "/api/v1/admin/checklists/{checklist_id}/items/{item_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id, item_id",
        "request": "None",
        "response": ok_msg("Check item deleted successfully."),
        "errors": "404 Checklist or item not found",
        "notes": "Removes one item. Bumps parent checklist version. Past QC runs keep item snapshots. Logs CHECK_ITEM_DELETED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Toggle Checklist Publish Status",
        "method": "PATCH",
        "path": "/api/v1/admin/checklists/{checklist_id}/status",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": j({
            "status": "DRAFT"
        }),
        "response": ok_obj(
            "Checklist status updated successfully.",
            {
                "id": "cl_std_1",
                "status": "DRAFT",
                "updated_at": "2026-12-11T12:05:00Z"
            }
        ),
        "errors": "404 Checklist not found\n422 Invalid status",
        "notes": "Toggles PUBLISHED <-> DRAFT without bumping version. Logs CHECKLIST_STATUS_CHANGED."
    },
    {
        "module": "Projects & Checklists",
        "name": "Delete Checklist",
        "method": "DELETE",
        "path": "/api/v1/admin/checklists/{checklist_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": "None",
        "response": ok_msg("Checklist deleted successfully."),
        "errors": "404 Checklist not found",
        "notes": "Preserves historical run snapshots. Logs CHECKLIST_DELETED."
    },

    # Module E: Sample Drawings (4 APIs)
    {
        "module": "Sample Drawings",
        "name": "List Sample PDFs",
        "method": "GET",
        "path": "/api/v1/admin/sample-pdfs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: project_id (optional), checklist_id (optional), page, page_size",
        "request": "None",
        "response": ok_list(
            "Sample PDFs fetched successfully.",
            [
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
            extra={"pagination": {"total": 3, "page": 1, "page_size": 10, "total_pages": 1}}
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Supports cascading Project -> Checklist hierarchy filtering."
    },
    {
        "module": "Sample Drawings",
        "name": "Upload Sample PDF",
        "method": "POST",
        "path": "/api/v1/admin/sample-pdfs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Content-Type: multipart/form-data",
        "request": "FormData fields:\n- file: <.pdf binary>\n- project_id: string\n- checklist_id: string\n- category: string\n- pages: integer (>=1)\n- description: string (optional)",
        "response": ok_obj(
            "Sample PDF uploaded successfully.",
            {
                "id": "pdf_01J...",
                "project_id": "proj_std_mech",
                "checklist_id": "cl_std_1",
                "file_name": "Valve_Body_RevB.pdf",
                "category": "Mechanical",
                "size_mb": 3.14,
                "pages": 2,
                "uploaded_by": "admin@technosoft.com",
                "uploaded_at": "2026-12-11T12:10:00Z"
            },
            status=201
        ),
        "errors": "400 Non-PDF file rejected\n404 Project/Checklist not found\n422 Invalid pages or missing fields",
        "notes": "Validates PDF magic bytes, stores in S3/MinIO samples bucket, inserts row in sample_pdfs. Logs SAMPLE_PDF_UPLOADED."
    },
    {
        "module": "Sample Drawings",
        "name": "Get Sample PDF Preview URL",
        "method": "GET",
        "path": "/api/v1/admin/sample-pdfs/{sample_id}/preview-url",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: sample_id",
        "request": "None",
        "response": ok_obj(
            "Sample preview URL generated successfully.",
            {
                "id": "pdf_1",
                "file_name": "Gearbox_Housing_Assembly_RevC.pdf",
                "preview_url": "https://s3.amazonaws.com/cad-qc-samples/pdf_1.pdf?X-Amz-Expires=300",
                "expires_in_seconds": 300,
                "pages": 3,
                "size_mb": 4.2
            }
        ),
        "errors": "404 Sample PDF not found",
        "notes": "Generates 5-minute TTL signed URL for inline PDF viewer."
    },
    {
        "module": "Sample Drawings",
        "name": "Delete Sample PDF",
        "method": "DELETE",
        "path": "/api/v1/admin/sample-pdfs/{sample_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: sample_id",
        "request": "None",
        "response": ok_msg("Sample PDF deleted successfully."),
        "errors": "404 Sample PDF not found",
        "notes": "Deletes object from S3/MinIO and DB row. Past runs keep their file metadata snapshot. Logs SAMPLE_PDF_DELETED."
    },

    # Module F: QC Runs Monitoring (3 APIs)
    {
        "module": "QC Runs Monitoring",
        "name": "List All QC Runs & KPIs",
        "method": "GET",
        "path": "/api/v1/admin/qc-runs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, status (ALL|QUEUED|PROCESSING|COMPLETED|FAILED|CANCELLED), domain, date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": ok_list(
            "QC runs fetched successfully.",
            [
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
            extra={
                "kpis": {
                    "runs_in_range": 3,
                    "total_all_time": 3,
                    "in_progress": 0,
                    "failed_refunded": 1,
                    "checks_flagged_pct": 22
                },
                "pagination": {"total": 3, "page": 1, "page_size": 10, "total_pages": 1}
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "search matches run id, user_email, or checklist_name. Sorted by created_at DESC."
    },
    {
        "module": "QC Runs Monitoring",
        "name": "Get Admin QC Run Detail",
        "method": "GET",
        "path": "/api/v1/admin/qc-runs/{run_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": ok_obj(
            "QC run detail fetched successfully.",
            {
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
            }
        ),
        "errors": "404 Run not found",
        "notes": "Super Admin can inspect any user's run across all domains."
    },
    {
        "module": "QC Runs Monitoring",
        "name": "Cancel Run & Refund Quota",
        "method": "POST",
        "path": "/api/v1/admin/qc-runs/{run_id}/cancel",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": ok_obj(
            "Run cancelled and user quota credit refunded.",
            {
                "run_id": "run_801",
                "status": "CANCELLED",
                "counts_toward_quota": False
            }
        ),
        "errors": "400 Run is not QUEUED or PROCESSING\n404 Run not found",
        "notes": "Super Admin can cancel both QUEUED and PROCESSING runs, revoking Celery worker task and refunding quota. Logs QC_RUN_CANCELLED."
    },

    # Module G: Audit Logs (1 API - CSV export handled on FE)
    {
        "module": "Audit Logs",
        "name": "List Audit Logs",
        "method": "GET",
        "path": "/api/v1/admin/audit-logs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, entity, actor_role (ALL|SUPER_ADMIN|USER), date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": ok_list(
            "Audit logs fetched successfully.",
            [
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
            extra={"pagination": {"total": 125, "page": 1, "page_size": 10, "total_pages": 13}}
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "Append-only compliance table (no PUT/PATCH/DELETE APIs). Sorted by created_at DESC. CSV export is handled on the frontend."
    },

    # Module H: Error Logs (2 APIs - CSV export handled on FE)
    {
        "module": "Error Logs",
        "name": "List Error Logs & Severity KPIs",
        "method": "GET",
        "path": "/api/v1/admin/error-logs",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: search, severity (ALL|CRITICAL|ERROR|WARNING), source (ALL|QC_ENGINE|UPLOAD|AUTH|API|SYSTEM), domain, date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": ok_list(
            "Error logs fetched successfully.",
            [
                {
                    "id": "err_101",
                    "code": "QC_ENGINE_TIMEOUT",
                    "severity": "CRITICAL",
                    "source": "QC_ENGINE",
                    "message": "QC Engine failed after 3 retries while parsing Corrupted_Scan_Drawing.pdf",
                    "actor_email": "vikram.patel@xyz.com",
                    "domain": "xyz.com",
                    "endpoint": "POST /api/v1/user/qc-runs",
                    "entity_id": "run_799",
                    "ip": "117.204.45.12",
                    "created_at": "2026-12-10T09:14:22Z"
                }
            ],
            extra={
                "kpis": {
                    "errors_in_range": 6,
                    "total_all_time": 6,
                    "critical": 1,
                    "error": 2,
                    "warning": 3
                },
                "pagination": {"total": 6, "page": 1, "page_size": 10, "total_pages": 1}
            }
        ),
        "errors": "401 Unauthorized\n403 Super Admin required",
        "notes": "search matches code, message, actor_email, entity_id, or endpoint. CSV export is handled on the frontend."
    },
    {
        "module": "Error Logs",
        "name": "Get Error Log Diagnostic Detail",
        "method": "GET",
        "path": "/api/v1/admin/error-logs/{error_id}",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Path: error_id",
        "request": "None",
        "response": ok_obj(
            "Error log detail fetched successfully.",
            {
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
            }
        ),
        "errors": "404 Error log not found",
        "notes": "Returns full diagnostic stack/context for troubleshooting."
    },
]
