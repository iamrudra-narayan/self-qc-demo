import json


def j(obj) -> str:
    """Compact pretty-printed JSON string for Excel cells."""
    return json.dumps(obj, indent=2)


COMMON_AUTH_APIS = [
    {
        "id": "CMN-01",
        "portal": "Common",
        "module": "Auth - Signup & Verification",
        "name": "Check Work Email Domain",
        "method": "POST",
        "path": "/api/v1/auth/check-email-domain",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "priya.nair@mechcorp.com"
        }),
        "response": "200 OK\n" + j({
            "allowed": True,
            "domain": "mechcorp.com",
            "reason": "New work domain 'mechcorp.com' - will use Standard Configuration (*).",
            "is_exception": False,
            "is_new_domain": True
        }),
        "errors": "400 Invalid email format\n422 Validation error",
        "ui": "SignUpPage.tsx (Live work email validation)",
        "notes": "Checks email_exceptions first, then domain_settings (BLOCKED vs ALLOWED). Personal domains (gmail.com, yahoo.com) return allowed=false unless in email_exceptions."
    },
    {
        "id": "CMN-02",
        "portal": "Common",
        "module": "Auth - Signup & Verification",
        "name": "User Signup (Request Access)",
        "method": "POST",
        "path": "/api/v1/auth/signup",
        "auth": "Public",
        "params": "None",
        "request": j({
            "full_name": "Priya Nair",
            "email": "priya.nair@mechcorp.com",
            "company_name": "MechCorp Industries",
            "password": "Password@123",
            "captcha_token": "recaptcha_v3_token_here",
            "terms_accepted": True
        }),
        "response": "201 Created\n" + j({
            "user_id": "u_01J...",
            "email": "priya.nair@mechcorp.com",
            "domain": "mechcorp.com",
            "status": "PENDING_EMAIL",
            "verification_expires_in_hours": 24,
            "message": "Account created. Verification link sent to work email."
        }),
        "errors": "400 Blocked domain / weak password / terms not accepted\n409 Email already registered\n422 Validation error\n429 Rate limit exceeded",
        "ui": "SignUpPage.tsx (Continue button)",
        "notes": "Hashes password (Argon2/bcrypt). Auto-inserts new domain_settings row (created_from='SIGNUP', nullable overrides) if domain unseen. Stores SHA-256 hash of verification token in auth_tokens. Logs USER_SIGNUP."
    },
    {
        "id": "CMN-03",
        "portal": "Common",
        "module": "Auth - Signup & Verification",
        "name": "Verify Email Activation Link",
        "method": "POST",
        "path": "/api/v1/auth/verify-email",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "priya.nair@mechcorp.com",
            "token": "vrf_raw_token_from_email_link"
        }),
        "response": "200 OK\n" + j({
            "email": "priya.nair@mechcorp.com",
            "status": "ACTIVE",
            "email_verified_at": "2026-12-11T10:15:00Z",
            "message": "Email verified and account activated. You can sign in now."
        }),
        "errors": "400 Invalid or expired token\n404 Account not found\n409 Account already verified",
        "ui": "VerifyEmailPage.tsx (Confirm email address)",
        "notes": "Compares SHA-256(token) against auth_tokens. Marks token used, updates users.status='ACTIVE', sets email_verified_at. Logs EMAIL_VERIFIED."
    },
    {
        "id": "CMN-04",
        "portal": "Common",
        "module": "Auth - Signup & Verification",
        "name": "Resend Email Verification Link",
        "method": "POST",
        "path": "/api/v1/auth/resend-verification",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "priya.nair@mechcorp.com"
        }),
        "response": "200 OK\n" + j({
            "message": "Verification email resent.",
            "resends_remaining_this_hour": 2
        }),
        "errors": "400 Account already active\n429 Max 3 resends per hour exceeded",
        "ui": "VerifyEmailPage.tsx (Resend email button)",
        "notes": "Invalidates previous unused verification tokens for the user, generates new token (SHA-256 stored), enforces max 3 resends/hour per email."
    },
    {
        "id": "CMN-05",
        "portal": "Common",
        "module": "Auth - Session",
        "name": "Sign In (Login)",
        "method": "POST",
        "path": "/api/v1/auth/login",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "ananya.sharma@abc.com",
            "password": "Password@123"
        }),
        "response": "200 OK\n" + j({
            "access_token": "eyJhbGciOiJIUzI1NiIs...",
            "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
            "token_type": "bearer",
            "expires_in": 900,
            "user": {
                "id": "u_user_1",
                "email": "ananya.sharma@abc.com",
                "full_name": "Ananya Sharma",
                "role": "USER",
                "domain": "abc.com",
                "status": "ACTIVE"
            }
        }),
        "errors": "401 Invalid credentials (returns attempts_remaining)\n403 Pending email / Suspended / Rejected\n423 Account temporarily locked (returns locked_until)",
        "ui": "SignInPage.tsx (Sign in form)",
        "notes": "Enforces platform_settings.max_failed_logins and lockout_minutes. Resets failed_logins on success, updates last_login_at, stores hashed refresh token in sessions table. Logs USER_LOGIN."
    },
    {
        "id": "CMN-06",
        "portal": "Common",
        "module": "Auth - Session",
        "name": "Refresh Access Token",
        "method": "POST",
        "path": "/api/v1/auth/refresh",
        "auth": "Public (Refresh Token)",
        "params": "None",
        "request": j({
            "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
        }),
        "response": "200 OK\n" + j({
            "access_token": "eyJhbGciOiJIUzI1NiIs...",
            "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
            "token_type": "bearer",
            "expires_in": 900
        }),
        "errors": "401 Invalid, expired, or revoked refresh token\n403 User suspended",
        "ui": "HTTP Interceptor (Silent token refresh)",
        "notes": "Rotates refresh token on every call and revokes the previous token to prevent replay attacks."
    },
    {
        "id": "CMN-07",
        "portal": "Common",
        "module": "Auth - Session",
        "name": "Sign Out (Logout)",
        "method": "POST",
        "path": "/api/v1/auth/logout",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
        }),
        "response": "200 OK\n" + j({
            "message": "Signed out successfully."
        }),
        "errors": "401 Unauthorized",
        "ui": "PortalLayout.tsx (Sidebar Sign out button)",
        "notes": "Revokes the refresh token in DB so it cannot be reused. Logs USER_LOGOUT."
    },
    {
        "id": "CMN-08",
        "portal": "Common",
        "module": "Auth - Forgot Password",
        "name": "Send Password Reset OTP",
        "method": "POST",
        "path": "/api/v1/auth/forgot-password/send-otp",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "ananya.sharma@abc.com"
        }),
        "response": "200 OK\n" + j({
            "message": "If the email is registered, a 6-digit code has been sent.",
            "otp_expiry_seconds": 600
        }),
        "errors": "422 Invalid email format\n429 Too many OTP requests",
        "ui": "ForgotPasswordPage.tsx (Step 1: Send code)",
        "notes": "Generic response prevents account enumeration. Generates 6-digit OTP, stores hashed OTP with platform_settings.otp_expiry_minutes TTL."
    },
    {
        "id": "CMN-09",
        "portal": "Common",
        "module": "Auth - Forgot Password",
        "name": "Resend Password Reset OTP",
        "method": "POST",
        "path": "/api/v1/auth/forgot-password/resend-otp",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "ananya.sharma@abc.com"
        }),
        "response": "200 OK\n" + j({
            "message": "A new 6-digit code has been sent.",
            "otp_expiry_seconds": 600,
            "cooldown_seconds": 60
        }),
        "errors": "429 Cooldown active or hourly resend limit reached",
        "ui": "ForgotPasswordPage.tsx (Step 2: Send a new code)",
        "notes": "Invalidates previous OTP for this email, issues fresh 6-digit OTP, enforces cooldown (e.g. 60s) and max resends/hour."
    },
    {
        "id": "CMN-10",
        "portal": "Common",
        "module": "Auth - Forgot Password",
        "name": "Verify Password Reset OTP",
        "method": "POST",
        "path": "/api/v1/auth/forgot-password/verify-otp",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "ananya.sharma@abc.com",
            "otp": "739204"
        }),
        "response": "200 OK\n" + j({
            "verified": True,
            "reset_token": "rst_short_lived_token_15m",
            "expires_in_seconds": 900
        }),
        "errors": "400 Invalid or expired OTP\n429 Max OTP verification attempts exceeded",
        "ui": "ForgotPasswordPage.tsx (Step 2: Verify code)",
        "notes": "Marks OTP as consumed on success and returns a single-use reset_token valid for 15 minutes."
    },
    {
        "id": "CMN-11",
        "portal": "Common",
        "module": "Auth - Forgot Password",
        "name": "Reset Password",
        "method": "POST",
        "path": "/api/v1/auth/forgot-password/reset",
        "auth": "Public",
        "params": "None",
        "request": j({
            "email": "ananya.sharma@abc.com",
            "reset_token": "rst_short_lived_token_15m",
            "new_password": "NewPassword@123"
        }),
        "response": "200 OK\n" + j({
            "message": "Password updated. All other sessions have been signed out."
        }),
        "errors": "400 Invalid/expired reset_token or weak password\n422 Validation error",
        "ui": "ForgotPasswordPage.tsx (Step 3: Update password)",
        "notes": "Updates password hash, clears account lockout/failed_logins, revokes ALL active refresh tokens for the user. Logs PASSWORD_RESET."
    },
    {
        "id": "CMN-12",
        "portal": "Common",
        "module": "Auth - Session",
        "name": "Get Current Session User (/me)",
        "method": "GET",
        "path": "/api/v1/auth/me",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "user": {
                "id": "u_admin_1",
                "email": "admin@technosoft.com",
                "full_name": "Rohan Muduli",
                "company_name": "Technosoft Engineering",
                "role": "SUPER_ADMIN",
                "domain": "technosoft.com",
                "status": "ACTIVE"
            },
            "effective_policy": {
                "blocked": False,
                "can_create_checklist": True,
                "unlimited_runs": True,
                "daily_limit": 5,
                "weekly_limit": 30,
                "monthly_limit": 100,
                "max_files_per_run": 20,
                "max_file_size_mb": 100,
                "max_users": -1
            },
            "badges": {
                "pending_users_count": 2
            }
        }),
        "errors": "401 Unauthorized\n403 Account suspended",
        "ui": "PortalLayout.tsx (App boot, sidebar badge, domain pill)",
        "notes": "Single bootstrap endpoint called on page reload to hydrate user session, effective domain policy, and Super Admin pending user count."
    },
]

DROPDOWN_LOOKUP_APIS = [
    {
        "id": "DRP-01",
        "portal": "Dropdown",
        "module": "Master Lookups",
        "name": "Get CAD Fetcher Options",
        "method": "GET",
        "path": "/api/v1/lookups/cad-fetchers",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {"code": "TITLE_BLOCK", "label": "Title block"},
                {"code": "SHEETS", "label": "Sheets"},
                {"code": "DOCUMENT_INFO", "label": "Document info"},
                {"code": "BOM_TABLE", "label": "BOM table"},
                {"code": "DRAWING_VIEWS", "label": "Drawing views"},
                {"code": "DIMENSIONS_GDT", "label": "Dimensions & GD&T"},
                {"code": "CUT_LIST", "label": "Cut list"},
                {"code": "GENERAL_NOTES", "label": "General notes"},
                {"code": "REVISION_TABLE", "label": "Revision table"},
                {"code": "WELD_SYMBOLS", "label": "Weld symbols"},
                {"code": "SURFACE_FINISH", "label": "Surface finish"},
                {"code": "BEND_TABLE", "label": "Bend table"}
            ]
        }),
        "errors": "401 Unauthorized",
        "ui": "ChecklistBuilderModal.tsx (CAD Fetchers multi-select)",
        "notes": "Static/DB-backed master list for check item configuration."
    },
    {
        "id": "DRP-02",
        "portal": "Dropdown",
        "module": "Master Lookups",
        "name": "Get Sample Drawing Categories",
        "method": "GET",
        "path": "/api/v1/lookups/sample-categories",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": ["Mechanical", "Electrical", "Civil", "Piping", "Sheet metal", "Other"]
        }),
        "errors": "401 Unauthorized\n403 Forbidden",
        "ui": "AdminChecklistsPage.tsx (Upload Sample PDF modal)",
        "notes": "Predefined category options for sample PDF uploads."
    },
    {
        "id": "DRP-03",
        "portal": "Dropdown",
        "module": "Filter Dropdowns",
        "name": "Get Domains Dropdown",
        "method": "GET",
        "path": "/api/v1/lookups/domains",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "Query: include_blocked (bool, default=true)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {"id": "dom_abc", "domain": "abc.com", "status": "ALLOWED"},
                {"id": "dom_technosoft", "domain": "technosoft.com", "status": "ALLOWED"},
                {"id": "dom_xyz", "domain": "xyz.com", "status": "ALLOWED"}
            ]
        }),
        "errors": "401 Unauthorized\n403 Forbidden",
        "ui": "AdminChecklistsPage.tsx (Project modal), AdminRunsPage.tsx, AdminErrorLogsPage.tsx",
        "notes": "Excludes Standard '*' row. Lightweight id + domain list sorted alphabetically."
    },
    {
        "id": "DRP-04",
        "portal": "Dropdown",
        "module": "Filter Dropdowns",
        "name": "Get Projects Dropdown",
        "method": "GET",
        "path": "/api/v1/lookups/projects",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: scope (optional: STANDARD | DOMAIN)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {"id": "proj_std_mech", "name": "Mechanical Assembly QC", "scope": "STANDARD", "domain": None},
                {"id": "proj_dom_abc", "name": "Hydraulic Manifold Program", "scope": "DOMAIN", "domain": "abc.com"}
            ]
        }),
        "errors": "401 Unauthorized",
        "ui": "AdminChecklistsPage.tsx (Samples filter & upload modal)",
        "notes": "For USER role, automatically restricts results to STANDARD projects + user's own domain projects."
    },
    {
        "id": "DRP-05",
        "portal": "Dropdown",
        "module": "Filter Dropdowns",
        "name": "Get Checklists Dropdown (Cascading)",
        "method": "GET",
        "path": "/api/v1/lookups/checklists",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: project_id (optional), status (optional: PUBLISHED | DRAFT)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {"id": "cl_std_1", "project_id": "proj_std_mech", "name": "Standard Mechanical CAD Drawing QC (ISO 128)", "version": 2, "status": "PUBLISHED"}
            ]
        }),
        "errors": "401 Unauthorized",
        "ui": "AdminChecklistsPage.tsx (Samples filter & Upload modal cascading dropdown)",
        "notes": "When project_id is passed, returns checklists belonging to that project only."
    },
    {
        "id": "DRP-06",
        "portal": "Dropdown",
        "module": "Master Lookups",
        "name": "Get UI Filter Enums",
        "method": "GET",
        "path": "/api/v1/lookups/enums",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "user_statuses": ["PENDING_EMAIL", "ACTIVE", "SUSPENDED", "REJECTED"],
            "roles": ["USER", "SUPER_ADMIN"],
            "run_statuses": ["QUEUED", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED"],
            "error_severities": ["CRITICAL", "ERROR", "WARNING"],
            "error_sources": ["QC_ENGINE", "UPLOAD", "AUTH", "API", "SYSTEM"],
            "date_presets": ["ALL", "TODAY", "THIS_WEEK", "THIS_MONTH", "CUSTOM"],
            "checklist_scopes": ["STANDARD", "DOMAIN"],
            "checklist_statuses": ["PUBLISHED", "DRAFT"]
        }),
        "errors": "401 Unauthorized",
        "ui": "All filter bars & status dropdowns across Admin & User portals",
        "notes": "Single lightweight cacheable endpoint supplying all static enum dropdown values."
    },
    {
        "id": "DRP-07",
        "portal": "Dropdown",
        "module": "Filter Dropdowns",
        "name": "Get Audit Log Entity Types",
        "method": "GET",
        "path": "/api/v1/lookups/audit-entities",
        "auth": "Bearer (SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": ["auth", "users", "domain_settings", "email_exceptions", "system_settings", "projects", "checklists", "sample_pdfs", "qc_runs", "audit_logs", "error_logs"]
        }),
        "errors": "401 Unauthorized\n403 Forbidden",
        "ui": "AdminAuditLogsPage.tsx (Filter by entity dropdown)",
        "notes": "Returns distinct entity values present in audit_logs (or fixed known entities list)."
    },
]

USER_PORTAL_APIS = [
    # Module A: User Dashboard (3 APIs)
    {
        "id": "USR-01",
        "portal": "User Portal",
        "module": "Dashboard",
        "name": "Get Live Run Quota",
        "method": "GET",
        "path": "/api/v1/user/dashboard/quota",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": "None",
        "response": "200 OK\n" + j({
            "domain": "abc.com",
            "unlimited_runs": False,
            "total_run_count": 19,
            "max_files_per_run": 10,
            "max_file_size_mb": 50,
            "daily": {"used": 8, "limit": 10, "remaining": 2, "resets_at": "2026-12-12T00:00:00+05:30"},
            "weekly": {"used": 32, "limit": 50, "remaining": 18, "resets_at": "2026-12-14T00:00:00+05:30"},
            "monthly": {"used": 76, "limit": 150, "remaining": 74, "resets_at": "2027-01-01T00:00:00+05:30"}
        }),
        "errors": "401 Unauthorized",
        "ui": "UserDashboard.tsx (Block 1: Live Run Quota meters)",
        "notes": "Always reflects current live period (independent of dashboard date filter). Computed using effective policy (Standard -> Domain -> User overrides) + qc_runs where counts_toward_quota=true."
    },
    {
        "id": "USR-02",
        "portal": "User Portal",
        "module": "Dashboard",
        "name": "Get Recent QC Runs",
        "method": "GET",
        "path": "/api/v1/user/dashboard/recent-runs",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: date_preset (ALL|TODAY|THIS_WEEK|THIS_MONTH|CUSTOM), from_date, to_date, limit (default=6)",
        "request": "None",
        "response": "200 OK\n" + j({
            "total_in_range": 2,
            "items": [
                {
                    "id": "run_789",
                    "project_id": "proj_std_mech",
                    "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
                    "status": "COMPLETED",
                    "summary": {"total": 6, "passed": 4, "failed": 1, "flagged": 1},
                    "created_at": "2026-12-10T09:50:00Z"
                }
            ]
        }),
        "errors": "401 Unauthorized\n422 Invalid date filter",
        "ui": "UserDashboard.tsx (Block 2: Recent runs table)",
        "notes": "Strictly filtered to current_user.id and sorted by created_at DESC."
    },
    {
        "id": "USR-03",
        "portal": "User Portal",
        "module": "Dashboard",
        "name": "Get Recent Activity Feed",
        "method": "GET",
        "path": "/api/v1/user/dashboard/activity",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: date_preset, from_date, to_date, limit (default=6)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "log_2",
                    "action": "PDF_REPORT_DOWNLOADED",
                    "entity": "qc_runs",
                    "entity_id": "run_789",
                    "detail": "Signed URL issued (5m TTL)",
                    "created_at": "2026-12-10T09:55:00Z"
                }
            ]
        }),
        "errors": "401 Unauthorized",
        "ui": "UserDashboard.tsx (Block 2: Activity sidebar)",
        "notes": "Reads audit_logs filtered by actor_id = current_user.id within the selected date range."
    },

    # Module B: Projects (5 APIs)
    {
        "id": "USR-04",
        "portal": "User Portal",
        "module": "Projects",
        "name": "List Visible Projects",
        "method": "GET",
        "path": "/api/v1/user/projects",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: search (optional)",
        "request": "None",
        "response": "200 OK\n" + j({
            "can_create_project": True,
            "standard_projects": [
                {
                    "id": "proj_std_mech",
                    "name": "Mechanical Assembly QC",
                    "description": "Standard ISO 128 quality control workflows.",
                    "scope": "STANDARD",
                    "domain": None,
                    "checklist_count": 1,
                    "my_run_count": 1,
                    "updated_at": "2026-12-01T14:00:00Z"
                }
            ],
            "domain_projects": [
                {
                    "id": "proj_dom_abc",
                    "name": "Hydraulic Manifold Program",
                    "description": "ABC Corp domain project for manifold blocks.",
                    "scope": "DOMAIN",
                    "domain": "abc.com",
                    "checklist_count": 1,
                    "my_run_count": 1,
                    "updated_at": "2026-12-09T14:21:15Z"
                }
            ]
        }),
        "errors": "401 Unauthorized",
        "ui": "UserProjectsPage.tsx (Standard & Domain project cards)",
        "notes": "Returns STANDARD projects + DOMAIN projects where domain == current_user.domain. checklist_count counts PUBLISHED checklists."
    },
    {
        "id": "USR-05",
        "portal": "User Portal",
        "module": "Projects",
        "name": "Get Project Detail",
        "method": "GET",
        "path": "/api/v1/user/projects/{project_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "proj_dom_abc",
            "name": "Hydraulic Manifold Program",
            "description": "ABC Corp domain project for manifold blocks.",
            "scope": "DOMAIN",
            "domain": "abc.com",
            "can_manage_checklists": True,
            "checklists_count": 1,
            "my_runs_count": 1,
            "created_by_email": "ananya.sharma@abc.com",
            "updated_at": "2026-12-09T14:21:15Z"
        }),
        "errors": "401 Unauthorized\n404 Project not found or belongs to another domain",
        "ui": "UserProjectDetailPage.tsx (Header & tab badges)",
        "notes": "Enforces tenant isolation: returns 404 if project is DOMAIN-scoped for a different domain."
    },
    {
        "id": "USR-06",
        "portal": "User Portal",
        "module": "Projects",
        "name": "Create Domain Project",
        "method": "POST",
        "path": "/api/v1/user/projects",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "name": "Hydraulic Manifold Program",
            "description": "ABC Corp domain project for manifold block drawings."
        }),
        "response": "201 Created\n" + j({
            "id": "proj_01J...",
            "name": "Hydraulic Manifold Program",
            "description": "ABC Corp domain project for manifold block drawings.",
            "scope": "DOMAIN",
            "domain": "abc.com",
            "created_by": "u_user_1",
            "created_by_email": "ananya.sharma@abc.com",
            "created_at": "2026-12-11T10:30:00Z",
            "updated_at": "2026-12-11T10:30:00Z"
        }),
        "errors": "401 Unauthorized\n403 Checklist/project creation disabled by policy\n422 Validation error",
        "ui": "UserProjectsPage.tsx (New project modal)",
        "notes": "Server forces scope='DOMAIN' and domain=current_user.domain. Checks effective_policy.can_create_checklist. Logs PROJECT_CREATED."
    },
    {
        "id": "USR-07",
        "portal": "User Portal",
        "module": "Projects",
        "name": "Update Domain Project",
        "method": "PUT",
        "path": "/api/v1/user/projects/{project_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": j({
            "name": "Hydraulic Manifold Program v2",
            "description": "Updated scope description."
        }),
        "response": "200 OK\n" + j({
            "id": "proj_dom_abc",
            "name": "Hydraulic Manifold Program v2",
            "description": "Updated scope description.",
            "scope": "DOMAIN",
            "domain": "abc.com",
            "updated_at": "2026-12-11T10:35:00Z"
        }),
        "errors": "401 Unauthorized\n403 Cannot edit STANDARD project or creation disabled\n404 Project not found",
        "ui": "UserProjectsPage.tsx (Edit project modal)",
        "notes": "Only DOMAIN projects belonging to current_user.domain can be updated. Logs PROJECT_UPDATED."
    },
    {
        "id": "USR-08",
        "portal": "User Portal",
        "module": "Projects",
        "name": "Delete Domain Project",
        "method": "DELETE",
        "path": "/api/v1/user/projects/{project_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Project and its checklists deleted."
        }),
        "errors": "401 Unauthorized\n403 Cannot delete STANDARD project\n404 Project not found",
        "ui": "UserProjectsPage.tsx (Delete project confirmation)",
        "notes": "Cascades delete to project's checklists & sample PDFs. Historical qc_runs remain intact (soft reference/snapshot). Logs PROJECT_DELETED."
    },

    # Module C: Project Checklists (5 APIs)
    {
        "id": "USR-09",
        "portal": "User Portal",
        "module": "Project Checklists",
        "name": "List Project Checklists",
        "method": "GET",
        "path": "/api/v1/user/projects/{project_id}/checklists",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: project_id | Query: search (optional)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "cl_dom_abc_1",
                    "project_id": "proj_dom_abc",
                    "name": "ABC Corp - Hydraulic Manifold QC",
                    "description": "Domain-specific checklist shared across abc.com engineers.",
                    "scope": "DOMAIN",
                    "domain": "abc.com",
                    "version": 1,
                    "status": "PUBLISHED",
                    "items_count": 3,
                    "updated_at": "2026-12-04T15:00:00Z"
                }
            ]
        }),
        "errors": "401 Unauthorized\n404 Project not found",
        "ui": "UserProjectDetailPage.tsx (Checklists tab) & RunQcPage.tsx (Step 1)",
        "notes": "For STANDARD projects returns only PUBLISHED checklists; for user's DOMAIN projects returns all checklists."
    },
    {
        "id": "USR-10",
        "portal": "User Portal",
        "module": "Project Checklists",
        "name": "Get Checklist Detail & Check Items",
        "method": "GET",
        "path": "/api/v1/user/checklists/{checklist_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "cl_dom_abc_1",
            "project_id": "proj_dom_abc",
            "name": "ABC Corp - Hydraulic Manifold QC",
            "description": "Domain-specific checklist.",
            "scope": "DOMAIN",
            "domain": "abc.com",
            "version": 1,
            "status": "PUBLISHED",
            "items": [
                {
                    "id": "ci_301",
                    "section": "Title Block",
                    "title": "ABC Part Numbering Convention",
                    "severity": "major",
                    "expected": "PASS if PART NO matches pattern ABC-HYD-XXXX.",
                    "cad_fetchers": ["Title block", "Document info"],
                    "sort_order": 1
                }
            ],
            "updated_at": "2026-12-04T15:00:00Z"
        }),
        "errors": "401 Unauthorized\n404 Checklist not found or unauthorized domain",
        "ui": "UserProjectDetailPage.tsx (View checks SlideOver), RunQcPage.tsx (Step 1 items), ChecklistBuilderModal.tsx",
        "notes": "Returns items sorted by sort_order ASC."
    },
    {
        "id": "USR-11",
        "portal": "User Portal",
        "module": "Project Checklists",
        "name": "Create Domain Checklist",
        "method": "POST",
        "path": "/api/v1/user/projects/{project_id}/checklists",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: project_id",
        "request": j({
            "name": "ABC Corp - Hydraulic Manifold QC",
            "description": "Checks for manifold blocks.",
            "items": [
                {
                    "section": "Title Block",
                    "title": "ABC Part Numbering Convention",
                    "severity": "major",
                    "expected": "PASS if PART NO matches pattern ABC-HYD-XXXX.",
                    "cad_fetchers": ["Title block", "Document info"],
                    "sort_order": 1
                }
            ]
        }),
        "response": "201 Created\n" + j({
            "id": "cl_01J...",
            "project_id": "proj_dom_abc",
            "name": "ABC Corp - Hydraulic Manifold QC",
            "scope": "DOMAIN",
            "domain": "abc.com",
            "version": 1,
            "status": "PUBLISHED",
            "items_count": 1,
            "created_at": "2026-12-11T10:40:00Z"
        }),
        "errors": "401 Unauthorized\n403 Creation disabled or project is not user's domain\n422 Must include at least 1 check item",
        "ui": "ChecklistBuilderModal.tsx (mode='USER', Publish checklist)",
        "notes": "User-created checklists default to status='PUBLISHED', version=1, and inherit scope/domain from parent project. Logs CHECKLIST_CREATED."
    },
    {
        "id": "USR-12",
        "portal": "User Portal",
        "module": "Project Checklists",
        "name": "Update Domain Checklist",
        "method": "PUT",
        "path": "/api/v1/user/checklists/{checklist_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": j({
            "name": "ABC Corp - Hydraulic Manifold QC",
            "description": "Updated description.",
            "items": [
                {
                    "id": "ci_301",
                    "section": "Title Block",
                    "title": "ABC Part Numbering Convention",
                    "severity": "major",
                    "expected": "PASS if PART NO matches pattern ABC-HYD-XXXX.",
                    "cad_fetchers": ["Title block", "Document info"],
                    "sort_order": 1
                }
            ]
        }),
        "response": "200 OK\n" + j({
            "id": "cl_dom_abc_1",
            "version": 2,
            "status": "PUBLISHED",
            "items_count": 1,
            "updated_at": "2026-12-11T10:45:00Z"
        }),
        "errors": "401 Unauthorized\n403 Cannot edit STANDARD checklist\n404 Checklist not found\n422 At least 1 item required",
        "ui": "ChecklistBuilderModal.tsx (mode='USER', Save as vN+1)",
        "notes": "Increments version by +1 inside a DB transaction. Replaces/syncs checklist_items. Past QC runs retain snapshot of previous version. Logs CHECKLIST_UPDATED."
    },
    {
        "id": "USR-13",
        "portal": "User Portal",
        "module": "Project Checklists",
        "name": "Delete Domain Checklist",
        "method": "DELETE",
        "path": "/api/v1/user/checklists/{checklist_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: checklist_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "message": "Checklist deleted."
        }),
        "errors": "401 Unauthorized\n403 Cannot delete STANDARD checklist\n404 Checklist not found",
        "ui": "UserProjectDetailPage.tsx (Delete checklist confirmation)",
        "notes": "Deletes checklist and its items while preserving historical qc_runs snapshots. Logs CHECKLIST_DELETED."
    },

    # Module D: Run QC, Uploads & Results (8 APIs)
    {
        "id": "USR-14",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "List Available Sample PDFs",
        "method": "GET",
        "path": "/api/v1/user/sample-pdfs",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: project_id (optional), checklist_id (optional)",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "pdf_1",
                    "project_id": "proj_std_mech",
                    "checklist_id": "cl_std_1",
                    "file_name": "Gearbox_Housing_Assembly_RevC.pdf",
                    "category": "Mechanical Assembly",
                    "size_mb": 4.2,
                    "pages": 3,
                    "description": "3-sheet ISO 128 mechanical assembly drawing."
                }
            ]
        }),
        "errors": "401 Unauthorized",
        "ui": "RunQcPage.tsx (Step 2: Sample drawings picker)",
        "notes": "Returns samples matching checklist_id (or falls back to project_id) so users can test QC without uploading local files."
    },
    {
        "id": "USR-15",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "Request Presigned PDF Upload URL",
        "method": "POST",
        "path": "/api/v1/user/uploads/presign",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "file_name": "Shaft_Pinion_Detail_RevA.pdf",
            "content_type": "application/pdf",
            "size_bytes": 1677721
        }),
        "response": "200 OK\n" + j({
            "file_id": "up_01J...",
            "upload_url": "https://s3.amazonaws.com/cad-qc-uploads/...",
            "expires_in_seconds": 300,
            "max_file_size_mb": 50
        }),
        "errors": "400 Only application/pdf allowed (logs UPLOAD_MIME_REJECTED)\n413 File exceeds effective max_file_size_mb (logs UPLOAD_SIZE_EXCEEDED)\n401 Unauthorized",
        "ui": "RunQcPage.tsx (Step 2: Drag & drop / Choose files / Choose folder)",
        "notes": "Validates MIME type & size against effective policy before issuing S3/MinIO PUT presigned URL. Records pending upload in uploaded_files table."
    },
    {
        "id": "USR-16",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "Submit New QC Run",
        "method": "POST",
        "path": "/api/v1/user/qc-runs",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "project_id": "proj_std_mech",
            "checklist_id": "cl_std_1",
            "selected_item_ids": ["ci_101", "ci_102", "ci_103", "ci_104"],
            "uploaded_file_ids": ["up_01J..."],
            "sample_pdf_ids": ["pdf_1"]
        }),
        "response": "202 Accepted\n" + j({
            "run_id": "run_801",
            "status": "QUEUED",
            "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "checklist_version": 2,
            "files_count": 2,
            "checks_count": 4,
            "counts_toward_quota": True,
            "created_at": "2026-12-11T11:00:00Z"
        }),
        "errors": "400 No files or no items selected / exceeds max_files_per_run\n403 Daily, weekly, or monthly quota exhausted\n404 Checklist or file not found",
        "ui": "RunQcPage.tsx (Step 3: Run QC check button)",
        "notes": "Atomically checks & reserves quota in PostgreSQL, snapshots selected checklist items, creates qc_runs row (QUEUED), and enqueues Celery task. Logs QC_RUN_SUBMITTED."
    },
    {
        "id": "USR-17",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "List My Run History",
        "method": "GET",
        "path": "/api/v1/user/qc-runs",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Query: project_id, status (ALL|COMPLETED|IN_FLIGHT|FAILED|CANCELLED), search, date_preset, from_date, to_date, page, page_size",
        "request": "None",
        "response": "200 OK\n" + j({
            "items": [
                {
                    "id": "run_789",
                    "project_id": "proj_std_mech",
                    "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
                    "checklist_version": 2,
                    "files_count": 2,
                    "status": "COMPLETED",
                    "summary": {"total": 6, "passed": 4, "failed": 1, "flagged": 1},
                    "created_at": "2026-12-10T09:50:00Z",
                    "completed_at": "2026-12-10T09:51:40Z"
                }
            ],
            "total": 12,
            "page": 1,
            "page_size": 10,
            "total_pages": 2
        }),
        "errors": "401 Unauthorized",
        "ui": "UserHistoryPage.tsx (Project History tab)",
        "notes": "status=IN_FLIGHT maps to ('QUEUED', 'PROCESSING'). Always scoped to user_id = current_user.id."
    },
    {
        "id": "USR-18",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "Get QC Run Result Detail",
        "method": "GET",
        "path": "/api/v1/user/qc-runs/{run_id}",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: run_id | Query: result_filter (optional: ALL|PASS|FAIL|FLAGGED)",
        "request": "None",
        "response": "200 OK\n" + j({
            "id": "run_789",
            "project_id": "proj_std_mech",
            "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "checklist_version": 2,
            "status": "COMPLETED",
            "confidence_threshold": 70,
            "counts_toward_quota": True,
            "error": None,
            "summary": {"total": 6, "passed": 4, "failed": 1, "flagged": 1, "pass_rate": 67},
            "files": [
                {"id": "rf_1", "file_name": "Gearbox_Housing_Assembly_RevC.pdf", "size_mb": 4.2, "scan_status": "CLEAN"}
            ],
            "item_results": [
                {
                    "item_id": "ci_101",
                    "section": "Title Block",
                    "title": "Drawing number & revision present",
                    "result": "PASS",
                    "confidence": 96,
                    "remarks": "Found DRG-4490 Rev C in bottom-right title block."
                }
            ],
            "created_at": "2026-12-10T09:50:00Z",
            "completed_at": "2026-12-10T09:51:40Z"
        }),
        "errors": "401 Unauthorized\n404 Run not found or belongs to another user",
        "ui": "QcResultPage.tsx (Run result dashboard & check results table)",
        "notes": "Strict ownership check: returns 404 (not 403) if run belongs to another user so IDs cannot be probed."
    },
    {
        "id": "USR-19",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "Poll QC Run Status",
        "method": "GET",
        "path": "/api/v1/user/qc-runs/{run_id}/status",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "run_id": "run_801",
            "status": "PROCESSING",
            "progress_pct": 60,
            "error": None,
            "completed_at": None
        }),
        "errors": "401 Unauthorized\n404 Run not found",
        "ui": "RunQcPage.tsx (Step 4: Live progress stepper)",
        "notes": "Lightweight endpoint polled every 2-3s until status reaches COMPLETED, FAILED, or CANCELLED. On FAILED after retries, Celery refunds quota automatically."
    },
    {
        "id": "USR-20",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "Cancel Queued QC Run",
        "method": "POST",
        "path": "/api/v1/user/qc-runs/{run_id}/cancel",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "run_id": "run_801",
            "status": "CANCELLED",
            "counts_toward_quota": False,
            "message": "Run cancelled and quota credit refunded."
        }),
        "errors": "400 Run is already PROCESSING, COMPLETED, or FAILED\n404 Run not found",
        "ui": "RunQcPage.tsx (Step 4: Cancel run button)",
        "notes": "Users can cancel only their own QUEUED runs. Revokes Celery task and sets counts_toward_quota=false. Logs QC_RUN_CANCELLED."
    },
    {
        "id": "USR-21",
        "portal": "User Portal",
        "module": "Run QC & Results",
        "name": "Get Inspection Report & Signed PDF URL",
        "method": "GET",
        "path": "/api/v1/user/qc-runs/{run_id}/report",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "Path: run_id",
        "request": "None",
        "response": "200 OK\n" + j({
            "run_id": "run_789",
            "report_url": "https://s3.amazonaws.com/cad-qc-reports/run_789.pdf?X-Amz-Expires=300",
            "url_expires_in_seconds": 300,
            "generated_at": "2026-12-10T09:51:45Z",
            "checklist_name": "Standard Mechanical CAD Drawing QC (ISO 128)",
            "checklist_version": 2,
            "domain": "abc.com",
            "summary": {"total": 6, "passed": 4, "failed": 1, "flagged": 1}
        }),
        "errors": "400 Report unavailable for non-COMPLETED run\n404 Run not found\n503 Storage signing error (logs REPORT_SIGN_FAILED)",
        "ui": "QcResultPage.tsx (View report modal / Print / Download)",
        "notes": "Generates 5-minute TTL signed URL from S3/MinIO. Logs PDF_REPORT_VIEWED in audit_logs."
    },

    # Module E: Profile & Security (3 APIs)
    {
        "id": "USR-22",
        "portal": "User Portal",
        "module": "Profile & Security",
        "name": "Get My Profile",
        "method": "GET",
        "path": "/api/v1/user/profile",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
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
            "approved_by": "Email verification",
            "created_at": "2026-12-02T09:00:00Z"
        }),
        "errors": "401 Unauthorized",
        "ui": "UserProfilePage.tsx (Personal info form & Account summary card)",
        "notes": "Returns full profile fields; email is immutable."
    },
    {
        "id": "USR-23",
        "portal": "User Portal",
        "module": "Profile & Security",
        "name": "Update My Profile",
        "method": "PATCH",
        "path": "/api/v1/user/profile",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "full_name": "Ananya Sharma",
            "company_name": "ABC Manufacturing Ltd",
            "designation": "Principal Mechanical Engineer",
            "phone": "+91 98201 11223"
        }),
        "response": "200 OK\n" + j({
            "id": "u_user_1",
            "full_name": "Ananya Sharma",
            "company_name": "ABC Manufacturing Ltd",
            "designation": "Principal Mechanical Engineer",
            "phone": "+91 98201 11223",
            "updated_at": "2026-12-11T11:15:00Z"
        }),
        "errors": "401 Unauthorized\n422 Full name and company name required",
        "ui": "UserProfilePage.tsx (Personal information -> Save changes)",
        "notes": "Email, role, domain, and status cannot be modified via this endpoint. Logs PROFILE_UPDATED."
    },
    {
        "id": "USR-24",
        "portal": "User Portal",
        "module": "Profile & Security",
        "name": "Change Password",
        "method": "POST",
        "path": "/api/v1/user/profile/change-password",
        "auth": "Bearer (USER / SUPER_ADMIN)",
        "params": "None",
        "request": j({
            "current_password": "OldPassword@123",
            "new_password": "NewPassword@456"
        }),
        "response": "200 OK\n" + j({
            "message": "Password changed successfully."
        }),
        "errors": "400 Current password incorrect / new password same as old / complexity rule failed\n401 Unauthorized",
        "ui": "UserProfilePage.tsx (Change password tab -> Update password)",
        "notes": "Enforces >=8 chars, upper+lower, number, and symbol. Updates password hash and logs PASSWORD_CHANGED."
    },
]
