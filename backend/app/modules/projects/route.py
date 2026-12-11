from fastapi import APIRouter

from app.modules.projects.service import ProjectsService

router = APIRouter()
service = ProjectsService()

# User project CRUD endpoints are added in the API phase.
