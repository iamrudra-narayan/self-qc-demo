from fastapi import APIRouter

from app.modules.lookups.service import LookupsService

router = APIRouter()
service = LookupsService()

# Lookup endpoints (cad-fetchers, sample-categories, domains, projects, checklists, enums, audit-entities) are added in the API phase.
