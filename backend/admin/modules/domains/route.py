from fastapi import APIRouter

from admin.modules.domains.service import AdminDomainsService

router = APIRouter()
service = AdminDomainsService()

# Domain policies, standard settings, email exceptions and platform settings endpoints are added in the API phase.
