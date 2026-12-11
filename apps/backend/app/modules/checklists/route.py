from fastapi import APIRouter

from app.modules.checklists.service import ChecklistsService

router = APIRouter()
service = ChecklistsService()

# User checklist endpoints are added in the API phase.
