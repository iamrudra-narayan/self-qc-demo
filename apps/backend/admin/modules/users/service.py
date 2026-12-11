from db.database import DBHelper


class AdminUsersService:
    """Super Admin user management: approvals, status, roles and permission overrides."""

    def __init__(self) -> None:
        self.db = DBHelper
