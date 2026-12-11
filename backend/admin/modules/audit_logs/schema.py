"""Pydantic schemas for the admin audit logs module. Models are added in the API phase."""

from common.utils.schema_base import StrictBaseModel


class AdminAuditLogsBaseSchema(StrictBaseModel):
    """Base class for admin audit log schemas."""
