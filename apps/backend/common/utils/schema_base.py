from pydantic import BaseModel, ConfigDict


class StrictBaseModel(BaseModel):
    """Shared base for all module schemas: rejects unknown fields and trims strings."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
