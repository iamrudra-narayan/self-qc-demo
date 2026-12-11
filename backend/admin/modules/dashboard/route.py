from fastapi import APIRouter

from admin.modules.dashboard.service import AdminDashboardService

router = APIRouter()
service = AdminDashboardService()

# Summary KPIs, recent signups and domain health endpoints are added in the API phase.
