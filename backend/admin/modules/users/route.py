from fastapi import APIRouter

from admin.modules.users.service import AdminUsersService

router = APIRouter()
service = AdminUsersService()

# User list, approval/status, role and permission override endpoints are added in the API phase.
