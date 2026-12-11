from fastapi import APIRouter

from admin.modules.audit_logs.service import AdminAuditLogsService

router = APIRouter()
service = AdminAuditLogsService()

# Audit log listing and export endpoints are added in the API phase.
