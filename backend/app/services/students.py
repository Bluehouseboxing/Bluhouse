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
from app.models.membership import Membership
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
    expiry_by_student: dict[uuid.UUID, date] = {}
    if student_user_ids:
        expiry_rows = (
            await db.execute(
                select(Membership.student_id, func.max(Membership.expires_on))
                .where(
                    Membership.tenant_id == tenant_id,
                    Membership.student_id.in_(student_user_ids),
                )
                .group_by(Membership.student_id)
            )
        ).all()
        expiry_by_student = dict(expiry_rows)

    today = today_bogota()
    students: list[dict] = []
    for user, profile in rows:
        expires_on = expiry_by_student.get(user.id)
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
            }
        )
    return students
