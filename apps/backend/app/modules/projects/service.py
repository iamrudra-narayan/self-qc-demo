from db.database import DBHelper


class ProjectsService:
    """User-facing projects (standard and domain-scoped)."""

    def __init__(self) -> None:
        self.db = DBHelper
