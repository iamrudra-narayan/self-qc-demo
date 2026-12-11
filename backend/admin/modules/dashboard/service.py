from db.database import DBHelper


class AdminDashboardService:
    """Super Admin dashboard: platform KPIs, recent signups and domain health."""

    def __init__(self) -> None:
        self.db = DBHelper
