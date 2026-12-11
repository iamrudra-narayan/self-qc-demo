from db.database import DBHelper


class AdminErrorLogsService:
    """Read-only access to the immutable error log (org_ui.error_logs)."""

    def __init__(self) -> None:
        self.db = DBHelper
