import enum


class UserRole(str, enum.Enum):
    SUPERADMIN = "SUPERADMIN"
    PARTNER = "PARTNER"
    COACH = "COACH"
    STUDENT = "STUDENT"


class RiskLevel(str, enum.Enum):
    GREEN = "GREEN"
    YELLOW = "YELLOW"
    RED = "RED"


class MembershipStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"


class SlotMode(str, enum.Enum):
    BAGS_ONLY = "BAGS_ONLY"
    HEADCOUNT = "HEADCOUNT"
    HYBRID = "HYBRID"


class ProgramTrack(str, enum.Enum):
    """Las dos disciplinas que ofrece el gimnasio (mas la variante infantil
    de boxeo) -- un alumno puede estar inscrito en BOX, BETS o ambas, y cada
    clase/plantilla de horario pertenece a una sola. BETS es "Estudio
    Funcional" (fuerza/resistencia), independiente del boxeo."""

    BOX = "BOX"
    BETS = "BETS"
    BOX_KIDS = "BOX_KIDS"


class BookingStatus(str, enum.Enum):
    CONFIRMED = "CONFIRMED"
    WAITLISTED = "WAITLISTED"
    CANCELLED = "CANCELLED"
    ATTENDED = "ATTENDED"
    NO_SHOW = "NO_SHOW"


class PaymentMethod(str, enum.Enum):
    CASH = "CASH"
    NEQUI = "NEQUI"
    DAVIPLATA = "DAVIPLATA"
    BANK_TRANSFER = "BANK_TRANSFER"
    OTHER = "OTHER"


class PaymentStatus(str, enum.Enum):
    PENDING_REVIEW = "PENDING_REVIEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class PaymentSource(str, enum.Enum):
    MEMBERSHIP = "MEMBERSHIP"
    POS = "POS"
    EVENT_TICKET = "EVENT_TICKET"
    OTHER = "OTHER"


class TicketStatus(str, enum.Enum):
    RESERVED = "RESERVED"
    PAID = "PAID"
    SCANNED = "SCANNED"
    VOID = "VOID"


class LeadStatus(str, enum.Enum):
    NEW = "NEW"
    CONTACTED = "CONTACTED"
    QUOTED = "QUOTED"
    TRIAL_SCHEDULED = "TRIAL_SCHEDULED"
    WON = "WON"
    LOST = "LOST"


class LeadChannel(str, enum.Enum):
    WHATSAPP = "WHATSAPP"
    WEB_FORM = "WEB_FORM"
    MANUAL = "MANUAL"
    INSTAGRAM = "INSTAGRAM"
    REFERIDO = "REFERIDO"
    WALK_IN = "WALK_IN"


class PayrollRateType(str, enum.Enum):
    FIXED_PER_CLASS = "FIXED_PER_CLASS"
    PER_STUDENT_ATTENDED = "PER_STUDENT_ATTENDED"
    OCCUPANCY_BONUS = "OCCUPANCY_BONUS"


class JobQueueStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SENT = "SENT"
    FAILED = "FAILED"


class JobQueueType(str, enum.Enum):
    WHATSAPP_TEXT = "WHATSAPP_TEXT"
    WHATSAPP_MEDIA = "WHATSAPP_MEDIA"
