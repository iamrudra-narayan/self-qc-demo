from fastapi import APIRouter

from app.modules.dashboard.service import UserDashboardService

router = APIRouter()
service = UserDashboardService()

# Quota, recent runs and activity endpoints are added in the API phase.
