from db.database import DBHelper


class ChecklistsService:
    """User-facing checklists and their items (create, edit, publish rules)."""

    def __init__(self) -> None:
        self.db = DBHelper
