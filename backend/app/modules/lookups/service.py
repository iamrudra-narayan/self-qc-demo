from db.database import DBHelper


class LookupsService:
    """Dropdown and master-data lookups used by the UI filters and forms."""

    def __init__(self) -> None:
        self.db = DBHelper
