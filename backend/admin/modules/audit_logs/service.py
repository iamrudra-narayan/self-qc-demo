from db.database import DBHelper


class AdminAuditLogsService:
    """Read-only access to the immutable audit trail (org_ui.audit_logs)."""

    def __init__(self) -> None:
        self.db = DBHelper
