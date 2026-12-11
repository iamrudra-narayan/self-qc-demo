from db.database import DBHelper


class ProfileService:
    """Current user's profile and password management."""

    def __init__(self) -> None:
        self.db = DBHelper
