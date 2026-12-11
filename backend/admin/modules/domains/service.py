from db.database import DBHelper


class AdminDomainsService:
    """Domain access policies, standard configuration, email exceptions and platform settings."""

    def __init__(self) -> None:
        self.db = DBHelper
