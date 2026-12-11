from db.database import DBHelper


class AdminQcRunsService:
    """Super Admin monitoring of all QC runs across users and domains."""

    def __init__(self) -> None:
        self.db = DBHelper
