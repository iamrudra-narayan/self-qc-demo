from fastapi import APIRouter

from app.modules.qc_runs.service import QcRunsService

router = APIRouter()
service = QcRunsService()

# QC run submission, status, results and report endpoints are added in the API phase.
