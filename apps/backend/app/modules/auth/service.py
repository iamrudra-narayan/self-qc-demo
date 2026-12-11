from db.database import DBHelper


class AuthService:
    """Business logic for the auth module (signup, verification, login, tokens, OTP)."""

    def __init__(self) -> None:
        self.db = DBHelper
