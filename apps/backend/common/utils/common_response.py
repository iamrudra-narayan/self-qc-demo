"""Pydantic models describing the standard response envelope (used for OpenAPI docs)."""

from typing import Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class CommonResponse(BaseModel, Generic[T]):
    """Standard envelope for single-item (GET by ID) and write (POST/PUT/PATCH/DELETE) responses."""

    status: int
    message: str
    data: T | None = None


class ListResponse(BaseModel, Generic[T]):
    """Standard envelope for GET All responses (`data` is always a list)."""

    status: int
    message: str
    data: list[T] = Field(default_factory=list)


class PaginationMeta(BaseModel):
    total_count: int
    page_no: int
    page_size: int
    has_next: bool
    has_previous: bool


class PaginatedResponse(ListResponse[T], Generic[T]):
    """Standard envelope for paginated GET All responses."""

    pagination: PaginationMeta
