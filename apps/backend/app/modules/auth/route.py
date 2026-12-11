from fastapi import APIRouter

from app.modules.auth.service import AuthService

router = APIRouter()
service = AuthService()

# Public endpoints (signup, verify-email, login, refresh, forgot-password) are added in the API phase.
