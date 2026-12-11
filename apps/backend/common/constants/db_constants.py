class DBConstants:
    """Schema and table names. Mirrors `scripts/generate_db_schema_excel.py` (18 tables)."""

    ORG_UI_SCHEMA = "org_ui"
    MAIN_SCHEMA = "main"

    # --- org_ui schema (11 tables) -------------------------------------------
    ROLES_TABLE = "roles"
    PERMISSIONS_TABLE = "permissions"
    ROLE_PERMISSIONS_TABLE = "role_permissions"
    DOMAIN_SETTINGS_TABLE = "domain_settings"
    EMAIL_EXCEPTIONS_TABLE = "email_exceptions"
    USERS_TABLE = "users"
    USER_ROLES_TABLE = "user_roles"
    USER_PERMISSION_OVERRIDES_TABLE = "user_permission_overrides"
    PLATFORM_SETTINGS_TABLE = "platform_settings"
    AUDIT_LOGS_TABLE = "audit_logs"
    ERROR_LOGS_TABLE = "error_logs"

    # --- main schema (7 tables) ----------------------------------------------
    PROJECTS_TABLE = "projects"
    CHECKLISTS_TABLE = "checklists"
    CHECKLIST_ITEMS_TABLE = "checklist_items"
    SAMPLE_PDFS_TABLE = "sample_pdfs"
    QC_RUNS_TABLE = "qc_runs"
    QC_RUN_FILES_TABLE = "qc_run_files"
    QC_RUN_ITEM_RESULTS_TABLE = "qc_run_item_results"

    @staticmethod
    def qualified(schema: str, table: str) -> str:
        """Return a safely quoted `"schema"."table"` reference for raw SQL."""
        return f'"{schema}"."{table}"'
