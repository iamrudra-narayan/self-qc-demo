"""Pydantic schemas for the admin error logs module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class AdminErrorLogsBaseSchema(StrictBaseModel):
    """Base class for admin error log schemas."""
