"""Pydantic schemas for the user QC runs module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class QcRunsBaseSchema(StrictBaseModel):
    """Base class for user QC run schemas."""
