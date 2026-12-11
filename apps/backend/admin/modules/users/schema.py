"""Pydantic schemas for the admin users module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class AdminUsersBaseSchema(StrictBaseModel):
    """Base class for admin user schemas."""
