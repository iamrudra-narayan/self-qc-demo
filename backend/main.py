import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from admin.modules.audit_logs import route as admin_audit_logs_routes
from admin.modules.dashboard import route as admin_dashboard_routes
from admin.modules.domains import route as admin_domains_routes
from admin.modules.error_logs import route as admin_error_logs_routes
from admin.modules.projects import route as admin_projects_routes
from admin.modules.qc_runs import route as admin_qc_runs_routes
from admin.modules.sample_pdfs import route as admin_sample_pdfs_routes
from admin.modules.users import route as admin_users_routes
from common.config import settings
from common.constants.MessageConstant import MessageConstant, MessageConstants
from app.modules.auth import route as auth_routes
from app.modules.checklists import route as checklists_routes
from app.modules.dashboard import route as dashboard_routes
from app.modules.lookups import route as lookups_routes
from app.modules.profile import route as profile_routes
from app.modules.projects import route as projects_routes
from app.modules.qc_runs import route as qc_runs_routes
from common.utils.common_response import CommonResponse
from common.utils.custom_exception import CustomException
from common.utils.jwt_util import get_current_user, require_super_admin
from common.utils.response import error, success
from db.database import DBHelper

logging.basicConfig(
    level=logging.WARNING if settings.is_production else logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("app")

HTTP_STATUS_MESSAGES: dict[int, MessageConstant] = {
    401: MessageConstants.UNAUTHORIZED,
    403: MessageConstants.FORBIDDEN,
    404: MessageConstants.RESOURCE_NOT_FOUND,
}


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # Startup: open the DB pool. A failure here does not stop the app; the pool is retried on first use.
    if DBHelper.is_configured():
        try:
            await DBHelper.init_pool()
        except Exception:
            logger.exception("Database pool could not be initialised at startup; will retry on first use.")
    else:
        logger.warning("PostgreSQL is not configured. Set POSTGRES_* variables in backend/.env.")

    yield

    # Shutdown: release all pooled connections.
    await DBHelper.close_pool()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Self-Demo QC portal API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Exception handlers: every error uses the standard response envelope ----------------------

@app.exception_handler(CustomException)
async def custom_exception_handler(_: Request, exc: CustomException) -> JSONResponse:
    return error(exc.message_constant, *exc.params)


@app.exception_handler(RequestValidationError)
async def request_validation_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0] if exc.errors() else {}
    location = ".".join(str(part) for part in first.get("loc", ()) if part != "body")
    reason = first.get("msg", "Invalid request.")
    detail = f"{location}: {reason}" if location else reason
    return error(MessageConstants.VALIDATION_ERROR, detail)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    message = HTTP_STATUS_MESSAGES.get(exc.status_code) or MessageConstant(
        m_code="9000", message=str(exc.detail), code=exc.status_code
    )
    return error(message)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
    return error(MessageConstants.SERVER_ERROR)


# --- Health ------------------------------------------------------------------------------------

@app.get("/", tags=["Health"], response_model=CommonResponse[dict])
async def health_check() -> JSONResponse:
    database_ok = await DBHelper.health_check()
    return success(
        MessageConstants.SERVICE_RUNNING,
        data={"database": "ok" if database_ok else "unavailable"},
    )


# --- App (user) routes -----------------------------------------------------------------------

app.include_router(auth_routes.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(
    lookups_routes.router,
    prefix="/api/v1/lookups",
    tags=["Lookups"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    dashboard_routes.router,
    prefix="/api/v1/user/dashboard",
    tags=["User - Dashboard"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    projects_routes.router,
    prefix="/api/v1/user/projects",
    tags=["User - Projects"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    checklists_routes.router,
    prefix="/api/v1/user/checklists",
    tags=["User - Checklists"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    qc_runs_routes.router,
    prefix="/api/v1/user/qc-runs",
    tags=["User - QC Runs"],
    dependencies=[Depends(get_current_user)],
)
app.include_router(
    profile_routes.router,
    prefix="/api/v1/user/profile",
    tags=["User - Profile"],
    dependencies=[Depends(get_current_user)],
)

# --- Admin routes (Super Admin only) ---------------------------------------------------------

app.include_router(
    admin_dashboard_routes.router,
    prefix="/api/v1/admin/dashboard",
    tags=["Admin - Dashboard"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_users_routes.router,
    prefix="/api/v1/admin/users",
    tags=["Admin - Users"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_domains_routes.router,
    prefix="/api/v1/admin/domains",
    tags=["Admin - Domains"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_projects_routes.router,
    prefix="/api/v1/admin/projects",
    tags=["Admin - Projects"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_sample_pdfs_routes.router,
    prefix="/api/v1/admin/sample-pdfs",
    tags=["Admin - Sample PDFs"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_qc_runs_routes.router,
    prefix="/api/v1/admin/qc-runs",
    tags=["Admin - QC Runs"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_audit_logs_routes.router,
    prefix="/api/v1/admin/audit-logs",
    tags=["Admin - Audit Logs"],
    dependencies=[Depends(require_super_admin)],
)
app.include_router(
    admin_error_logs_routes.router,
    prefix="/api/v1/admin/error-logs",
    tags=["Admin - Error Logs"],
    dependencies=[Depends(require_super_admin)],
)
