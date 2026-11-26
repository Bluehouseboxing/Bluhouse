import uuid

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip
from app.core.security import CurrentUser, UserRole, get_current_user, require_roles
from app.db.session import get_db
from app.schemas.bookings import BookingResponse, ReserveClassRequest
from app.schemas.me import MyBooking
from app.services.me import my_upcoming_bookings
from app.services.bookings import cancel_booking, check_in, reserve_class

router = APIRouter()


@router.get("/me", response_model=list[MyBooking])
async def my_bookings(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.STUDENT)),
) -> list[MyBooking]:
    rows = await my_upcoming_bookings(db, tenant_id=current_user.tenant_id, student_id=current_user.id)
    return [MyBooking(**row) for row in rows]


@router.post("", response_model=BookingResponse)
async def reserve(
    request: Request,
    body: ReserveClassRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.STUDENT)),
) -> BookingResponse:
    # current_user.id comes from the validated JWT only -- there is no
    # student_id field on ReserveClassRequest, so this endpoint can never
    # be used to book a class on someone else's behalf (anti-IDOR).
    booking = await reserve_class(
        db,
        tenant_id=current_user.tenant_id,
        student_id=current_user.id,
        class_session_id=body.class_session_id,
        actor_ip=client_ip(request),
    )
    return BookingResponse.model_validate(booking)


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
async def cancel(
    request: Request,
    booking_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.STUDENT)),
) -> BookingResponse:
    booking = await cancel_booking(
        db,
        tenant_id=current_user.tenant_id,
        student_id=current_user.id,
        booking_id=booking_id,
        actor_ip=client_ip(request),
    )
    return BookingResponse.model_validate(booking)


@router.post("/{booking_id}/check-in", response_model=BookingResponse)
async def check_in_route(
    request: Request,
    booking_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.COACH, UserRole.SUPERADMIN)),
) -> BookingResponse:
    booking = await check_in(
        db,
        tenant_id=current_user.tenant_id,
        coach_id=current_user.id,
        booking_id=booking_id,
        actor_ip=client_ip(request),
    )
    return BookingResponse.model_validate(booking)
