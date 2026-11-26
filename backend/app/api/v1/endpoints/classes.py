from datetime import datetime
import uuid

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip
from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.models.enums import ProgramTrack
from app.schemas.classes import (
    ClassSessionCreate,
    ClassSessionResponse,
    ClassTemplateCreate,
    ClassTemplateResponse,
    GenerateSessionsRequest,
    GenerateSessionsResponse,
    ScheduleComplianceEntry,
)
from app.schemas.me import RosterEntry
from app.services.me import class_roster
from app.services.classes import (
    create_class_session,
    create_class_template,
    deactivate_class_template,
    generate_sessions_from_templates,
    get_schedule_compliance,
    list_class_sessions,
    list_class_templates,
)

router = APIRouter()


@router.post("", response_model=ClassSessionResponse)
async def create_session_route(
    request: Request,
    body: ClassSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.COACH)),
) -> ClassSessionResponse:
    session = await create_class_session(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=client_ip(request),
    )
    return ClassSessionResponse.model_validate(session)


@router.get("", response_model=list[ClassSessionResponse])
async def list_sessions_route(
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    coach_id: uuid.UUID | None = None,
    program: ProgramTrack | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(
        require_roles(UserRole.SUPERADMIN, UserRole.COACH, UserRole.STUDENT)
    ),
) -> list[ClassSessionResponse]:
    rows = await list_class_sessions(
        db,
        tenant_id=current_user.tenant_id,
        date_from=date_from,
        date_to=date_to,
        coach_id=coach_id,
        program=program,
    )
    return [
        ClassSessionResponse.model_validate(row["session"]).model_copy(
            update={"coach_name": row["coach_name"], "confirmed_count": row["confirmed_count"], "waitlist_count": row["waitlist_count"]}
        )
        for row in rows
    ]


@router.post("/templates", response_model=ClassTemplateResponse)
async def create_template_route(
    request: Request,
    body: ClassTemplateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> ClassTemplateResponse:
    template = await create_class_template(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=client_ip(request),
    )
    return ClassTemplateResponse.model_validate(template)


@router.get("/templates", response_model=list[ClassTemplateResponse])
async def list_templates_route(
    program: ProgramTrack | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.COACH)),
) -> list[ClassTemplateResponse]:
    templates = await list_class_templates(db, tenant_id=current_user.tenant_id, program=program)
    return [ClassTemplateResponse.model_validate(t) for t in templates]


@router.get("/schedule-compliance", response_model=list[ScheduleComplianceEntry])
async def schedule_compliance_route(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.COACH)),
) -> list[ScheduleComplianceEntry]:
    # Regla de negocio: cada programa (BOX/BETS/BOX_KIDS) debe tener el mes
    # siguiente publicado 2 dias antes de que cierre el mes actual. Este
    # endpoint es lo que alimenta el aviso urgente en el panel del dueno/coach.
    rows = await get_schedule_compliance(db, tenant_id=current_user.tenant_id)
    return [ScheduleComplianceEntry.model_validate(r) for r in rows]


@router.post("/templates/{template_id}/deactivate", response_model=ClassTemplateResponse)
async def deactivate_template_route(
    template_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> ClassTemplateResponse:
    template = await deactivate_class_template(
        db, tenant_id=current_user.tenant_id, template_id=template_id, actor_user_id=current_user.id
    )
    return ClassTemplateResponse.model_validate(template)


@router.post("/templates/generate", response_model=GenerateSessionsResponse)
async def generate_sessions_route(
    body: GenerateSessionsRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> GenerateSessionsResponse:
    # Idempotent -- safe to call from a manual "generar horario" button in
    # the panel AND from a daily Railway Cron hitting this same endpoint,
    # without ever double-booking a date.
    created, skipped = await generate_sessions_from_templates(
        db, tenant_id=current_user.tenant_id, weeks_ahead=body.weeks_ahead, actor_user_id=current_user.id
    )
    return GenerateSessionsResponse(created_count=created, skipped_existing_count=skipped)


@router.get("/{class_id}/roster", response_model=list[RosterEntry])
async def get_class_roster(
    class_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.COACH)),
) -> list[RosterEntry]:
    rows = await class_roster(
        db, tenant_id=current_user.tenant_id, class_id=class_id, viewer_id=current_user.id, viewer_role=current_user.role
    )
    return [RosterEntry(**row) for row in rows]
