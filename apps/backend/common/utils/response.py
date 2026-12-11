"""Standard JSON response helpers used across all routes.

Every response guarantees `status` (HTTP status code) and `message`:
- GET by ID:           {"status": 200, "message": "...", "data": {}}
- GET All:             {"status": 200, "message": "...", "data": []}
- POST/PUT/PATCH/DEL:  {"status": 200|201, "message": "..."} (+ "data": {} or [] when provided)
- Error:               {"status": 4xx|5xx, "message": "..."} (+ "data" when provided)
"""

from typing import Any

from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse

from common.constants.MessageConstant import MessageConstant, MessageConstants

_UNSET: Any = object()


def _build_body(
    status_code: int,
    message: str,
    data: Any = _UNSET,
    pagination: dict[str, Any] | None = None,
) -> dict[str, Any]:
    body: dict[str, Any] = {
        "status": status_code,
        "message": message,
    }
    if data is not _UNSET:
        body["data"] = jsonable_encoder(data)
    if pagination is not None:
        body["pagination"] = pagination
    return body


def success(
    message_constant: MessageConstant = MessageConstants.DATA_FETCHED,
    data: Any = None,
    *,
    status_code: int | None = None,
) -> JSONResponse:
    """General success response (POST, PUT, PATCH, DELETE). Omits `data` when None."""
    code = status_code or message_constant.code
    payload_data = data if data is not None else _UNSET
    return JSONResponse(
        status_code=code,
        content=_build_body(code, message_constant.message, data=payload_data),
    )


def created(
    message_constant: MessageConstant = MessageConstants.DATA_CREATED,
    data: Any = None,
) -> JSONResponse:
    """201 Created response for POST endpoints. Omits `data` when None."""
    return success(message_constant=message_constant, data=data, status_code=201)


def success_item(
    data: Any = None,
    message_constant: MessageConstant = MessageConstants.DATA_FETCHED,
) -> JSONResponse:
    """GET by ID response — always returns `data` as an object ({})."""
    return JSONResponse(
        status_code=message_constant.code,
        content=_build_body(
            message_constant.code,
            message_constant.message,
            data=data if data is not None else {},
        ),
    )


def success_list(
    data: list[Any] | None = None,
    message_constant: MessageConstant = MessageConstants.DATA_FETCHED,
) -> JSONResponse:
    """GET All response — always returns `data` as a list ([])."""
    return JSONResponse(
        status_code=message_constant.code,
        content=_build_body(
            message_constant.code,
            message_constant.message,
            data=data if data is not None else [],
        ),
    )


def success_with_pagination(
    data: list[Any] | None,
    total_count: int,
    page_no: int,
    page_size: int,
    message_constant: MessageConstant = MessageConstants.DATA_FETCHED,
) -> JSONResponse:
    """Paginated GET All response — returns `data` as a list ([]) with `pagination` meta."""
    pagination = {
        "total_count": total_count,
        "page_no": page_no,
        "page_size": page_size,
        "has_next": page_no * page_size < total_count,
        "has_previous": page_no > 1,
    }
    return JSONResponse(
        status_code=message_constant.code,
        content=_build_body(
            message_constant.code,
            message_constant.message,
            data=data if data is not None else [],
            pagination=pagination,
        ),
    )


def error(
    message_constant: MessageConstant,
    *params: Any,
    data: Any = None,
) -> JSONResponse:
    """Structured error response with `status` and formatted `message`."""
    formatted_message = (
        message_constant.message.format(*params) if params else message_constant.message
    )
    payload_data = data if data is not None else _UNSET
    return JSONResponse(
        status_code=message_constant.code,
        content=_build_body(message_constant.code, formatted_message, data=payload_data),
    )
