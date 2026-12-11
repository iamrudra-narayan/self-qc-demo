from fastapi import APIRouter

from admin.modules.projects.service import AdminProjectsService

router = APIRouter()
service = AdminProjectsService()

# Admin project and checklist management endpoints are added in the API phase.
