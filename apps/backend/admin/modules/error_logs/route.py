from fastapi import APIRouter

from admin.modules.error_logs.service import AdminErrorLogsService

router = APIRouter()
service = AdminErrorLogsService()

# Error log listing, detail and export endpoints are added in the API phase.
