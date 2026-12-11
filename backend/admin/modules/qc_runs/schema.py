"""Pydantic schemas for the admin QC runs module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class AdminQcRunsBaseSchema(StrictBaseModel):
    """Base class for admin QC run schemas."""
