"""Pydantic schemas for the user checklists module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class ChecklistsBaseSchema(StrictBaseModel):
    """Base class for user checklist schemas."""
