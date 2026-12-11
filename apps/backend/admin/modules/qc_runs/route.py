from fastapi import APIRouter

from admin.modules.qc_runs.service import AdminQcRunsService

router = APIRouter()
service = AdminQcRunsService()

# QC run monitoring, detail and cancel endpoints are added in the API phase.
