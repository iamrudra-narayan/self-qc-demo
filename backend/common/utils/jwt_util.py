from datetime import datetime, timedelta, timezone
from typing import Annotated, Any

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pydantic import BaseModel, Field

from common.config import settings
from common.constants.MessageConstant import MessageConstant, MessageConstants
from common.constants.common_enum import RoleCode
from common.utils.custom_exception import CustomException

ACCESS_TOKEN_TYPE = "access"
REFRESH_TOKEN_TYPE = "refresh"

# auto_error=False lets us return the project's standard error envelope.
# Using HTTPBearer also makes Swagger show the Authorize button automatically.
bearer_scheme = HTTPBearer(auto_error=False, description="JWT access token")


class CurrentUser(BaseModel):
    """Identity extracted from a verified access token."""

    id: str
    email: str
    roles: list[str] = Field(default_factory=list)

    @property
    def is_super_admin(self) -> bool:
        return RoleCode.SUPER_ADMIN.value in self.roles


def _encode(claims: dict[str, Any], expires_delta: timedelta, token_type: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        **claims,
        "type": token_type,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def create_access_token(claims: dict[str, Any], expires_delta: timedelta | None = None) -> str:
    """`claims` must contain `sub` (user id) and may contain `email` and `roles`."""
    lifetime = expires_delta or timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    return _encode(claims, lifetime, ACCESS_TOKEN_TYPE)


def create_refresh_token(claims: dict[str, Any], expires_delta: timedelta | None = None) -> str:
    lifetime = expires_delta or timedelta(minutes=settings.JWT_REFRESH_TOKEN_EXPIRE_MINUTES)
    return _encode(claims, lifetime, REFRESH_TOKEN_TYPE)


def create_token_pair(claims: dict[str, Any]) -> dict[str, str]:
    return {
        "access_token": create_access_token(claims),
        "refresh_token": create_refresh_token(claims),
        "token_type": "bearer",
    }


def decode_token(
    token: str,
    expected_type: str,
    error_constant: MessageConstant = MessageConstants.INVALID_TOKEN,
) -> dict[str, Any]:
    """Verify signature, expiry and token type. Raises CustomException on any failure."""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise CustomException(error_constant) from exc

    if payload.get("type") != expected_type or not payload.get("sub"):
        raise CustomException(error_constant)
    return payload


def verify_refresh_token(token: str) -> dict[str, Any]:
    return decode_token(token, REFRESH_TOKEN_TYPE, MessageConstants.INVALID_REFRESH_TOKEN)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> CurrentUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise CustomException(MessageConstants.UNAUTHORIZED)

    payload = decode_token(credentials.credentials, ACCESS_TOKEN_TYPE)
    return CurrentUser(
        id=str(payload["sub"]),
        email=str(payload.get("email", "")),
        roles=list(payload.get("roles", [])),
    )


async def require_super_admin(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> CurrentUser:
    if not current_user.is_super_admin:
        raise CustomException(MessageConstants.SUPER_ADMIN_REQUIRED)
    return current_user


CurrentUserDep = Annotated[CurrentUser, Depends(get_current_user)]
SuperAdminDep = Annotated[CurrentUser, Depends(require_super_admin)]
