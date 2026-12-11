from db.database import DBHelper


class AdminSamplePdfsService:
    """Super Admin management of sample drawings used as QC references."""

    def __init__(self) -> None:
        self.db = DBHelper
