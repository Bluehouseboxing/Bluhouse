"""Real data for the Alumnos risk-radar page.

Field names are deliberately shaped to match the frontend's DemoStudent
interface exactly, so StudentsPage.tsx can switch from demo data to this
endpoint with zero adapter code.
"""

import uuid
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone import today_bogota
from app.models.enums import UserRole
from app.models.membership import Membership, MembershipPlan
from app.models.user import StudentProfile, User


async def list_students(db: AsyncSession, *, tenant_id: uuid.UUID) -> list[dict]:
    rows = (
        await db.execute(
            select(User, StudentProfile)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(
                User.tenant_id == tenant_id,
                User.role == UserRole.STUDENT,
                User.is_active.is_(True),
            )
            .order_by(User.full_name)
        )
    ).all()

    student_user_ids = [user.id for user, _ in rows]
    # Ultima membresia de cada alumno (la de mayor vencimiento) con su plan: da el vencimiento, el nombre del
    # plan y si es ilimitado (classes_remaining = 0 en un plan ilimitado NO significa "sin clases").
    latest: dict[uuid.UUID, tuple[date, str, bool]] = {}
    if student_user_ids:
        rows_m = (
            await db.execute(
                select(Membership.student_id, Membership.expires_on, MembershipPlan.name, MembershipPlan.classes_included)
                .join(MembershipPlan, MembershipPlan.id == Membership.plan_id)
                .where(Membership.tenant_id == tenant_id, Membership.student_id.in_(student_user_ids))
                .distinct(Membership.student_id)
                .order_by(Membership.student_id, Membership.expires_on.desc())
            )
        ).all()
        latest = {sid: (exp, name, included is None) for sid, exp, name, included in rows_m}

    today = today_bogota()
    students: list[dict] = []
    for user, profile in rows:
        expires_on, plan_name, unlimited = latest.get(user.id, (None, None, False))
        students.append(
            {
                "id": str(user.id),
                "full_name": user.full_name,
                "phone_e164": user.phone_e164,
                "risk": profile.risk_level.value,
                "classes_remaining": profile.classes_remaining,
                "membership_expires_at": (expires_on or today).isoformat(),
                "last_attendance_at": (profile.last_attendance_date or today).isoformat(),
                "enrolled_programs": [program.value for program in profile.enrolled_programs],
                "plan_name": plan_name,
                "unlimited": unlimited,
            }
        )
    return students
