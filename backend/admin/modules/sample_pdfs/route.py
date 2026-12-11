from fastapi import APIRouter

from admin.modules.sample_pdfs.service import AdminSamplePdfsService

router = APIRouter()
service = AdminSamplePdfsService()

# Sample drawing upload, preview and delete endpoints are added in the API phase.
