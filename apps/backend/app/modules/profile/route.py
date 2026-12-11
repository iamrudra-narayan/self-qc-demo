from fastapi import APIRouter

from app.modules.profile.service import ProfileService

router = APIRouter()
service = ProfileService()

# Profile read/update and change-password endpoints are added in the API phase.
