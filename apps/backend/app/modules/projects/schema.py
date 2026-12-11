"""Pydantic schemas for the user projects module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class ProjectsBaseSchema(StrictBaseModel):
    """Base class for user project schemas."""
