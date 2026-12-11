from db.database import DBHelper


class QcRunsService:
    """User QC runs: upload, queueing, status, cancel, results and reports."""

    def __init__(self) -> None:
        self.db = DBHelper
