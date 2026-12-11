"""Pydantic schemas for the auth module. Request/response models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class AuthBaseSchema(StrictBaseModel):
    """Base class for auth schemas."""
