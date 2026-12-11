from db.database import DBHelper


class UserDashboardService:
    """User dashboard: quota usage, recent QC runs and activity feed."""

    def __init__(self) -> None:
        self.db = DBHelper
