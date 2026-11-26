from fastapi import APIRouter

from app.api.v1.endpoints import (
    audit,
    auth,
    bookings,
    classes,
    coaches,
    crm,
    dashboard,
    events,
    finance,
    membership_plans,
    notifications,
    onboarding,
    students,
    whatsapp,
)

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(classes.router, prefix="/classes", tags=["classes"])
api_router.include_router(bookings.router, prefix="/bookings", tags=["bookings"])
api_router.include_router(onboarding.router, prefix="/registro", tags=["onboarding"])
api_router.include_router(crm.router, prefix="/crm", tags=["crm"])
api_router.include_router(events.router, prefix="/events", tags=["events"])
api_router.include_router(finance.router, prefix="/finance", tags=["finance"])
api_router.include_router(membership_plans.router, prefix="/membership-plans", tags=["membership-plans"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(whatsapp.router, prefix="/whatsapp", tags=["whatsapp"])
api_router.include_router(students.router, prefix="/students", tags=["students"])
api_router.include_router(audit.router, prefix="/audit-logs", tags=["audit"])
api_router.include_router(coaches.router, prefix="/coaches", tags=["coaches"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
