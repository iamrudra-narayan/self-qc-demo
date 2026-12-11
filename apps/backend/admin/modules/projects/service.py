from db.database import DBHelper


class AdminProjectsService:
    """Super Admin management of projects and checklists (including publish status)."""

    def __init__(self) -> None:
        self.db = DBHelper
