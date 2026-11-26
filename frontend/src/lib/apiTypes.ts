// Formas reales de las respuestas de la API (ver backend/app/schemas/me.py y finance.py).
import type { DemoDashboard, DemoFinanceSummary } from './demoData'

export interface MyBooking {
  id: string
  class_id: string
  class_name: string
  starts_at: string
  status: 'CONFIRMED' | 'WAITLISTED'
  coach_name: string
  /** false: cancelar ahora quema el credito (dentro de la ventana de cancelacion). */
  cancel_refunds_credit: boolean
  cancellation_window_hours: number
}

export interface MyPayment {
  id: string
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'
  method: string
  amount_cents: number
  plan_name: string | null
  created_at: string
  approved_at: string | null
  rejection_note: string | null
}

export interface StudentMe {
  full_name: string
  classes_remaining: number
  unlimited: boolean
  plan_name: string | null
  membership_expires_on: string | null
  membership_active: boolean
  last_attendance_on: string | null
  risk: 'GREEN' | 'YELLOW' | 'RED'
  enrolled_programs: string[]
  attended_last_30_days: number
  streak_weeks: number
}

export interface RosterEntry {
  booking_id: string
  student_id: string
  student_name: string
  status: 'CONFIRMED' | 'WAITLISTED' | 'ATTENDED'
  waitlist_position: number | null
  checked_in_at: string | null
}

export interface CoachMe {
  classes_this_month: number
  students_this_month: number
  payroll_estimate_cents: number
  students_at_risk: { id: string; full_name: string; phone_e164: string; risk: 'GREEN' | 'YELLOW' | 'RED'; last_attendance_on: string | null }[]
}

export interface ApiClassSession {
  id: string
  title: string
  coach_name: string
  starts_at: string
  program: 'BOX' | 'BETS' | 'BOX_KIDS'
  capacity_bags: number | null
  capacity_headcount: number | null
  confirmed_count: number
  waitlist_count: number
}

/** La API guarda el dinero en centavos de COP; la UI trabaja en pesos. */
export const centsToPesos = (cents: number): number => Math.round(cents / 100)

/** El resumen financiero llega en centavos: se convierte UNA vez, en el borde de la API. */
export function financeSummaryToPesos(raw: DemoFinanceSummary): DemoFinanceSummary {
  return {
    ...raw,
    monthly_revenue: centsToPesos(raw.monthly_revenue),
    monthly_expenses: centsToPesos(raw.monthly_expenses),
    payroll_total: centsToPesos(raw.payroll_total),
    net_profit: centsToPesos(raw.net_profit),
    revenue_by_day: raw.revenue_by_day.map(centsToPesos),
    payroll: raw.payroll.map((p) => ({ ...p, amount: centsToPesos(p.amount) })),
    pending_vouchers: raw.pending_vouchers.map((v) => ({
      ...v,
      amount: centsToPesos(v.amount),
      expected_amount: v.expected_amount == null ? null : centsToPesos(v.expected_amount),
    })),
    partners: raw.partners.map((p) => ({ ...p, amount: centsToPesos(p.amount) })),
  }
}

/** GET /dashboard/summary: ingresos y serie diaria llegan en centavos; el resto son conteos y porcentajes. */
export function dashboardToPesos(raw: DemoDashboard): DemoDashboard {
  return { ...raw, monthlyRevenue: centsToPesos(raw.monthlyRevenue), revenueByDay: raw.revenueByDay.map(centsToPesos) }
}

export interface ApiNotification {
  id: string
  kind: 'PAYMENT' | 'RISK' | 'LEAD' | 'BOOKING' | 'RATING' | 'CLASS_REMINDER' | 'MEMBERSHIP' | 'SCHEDULE'
  title: string
  description: string
  created_at: string
}

/** Mensaje en espanol para los errores de POST /bookings (ver services/bookings.py). */
export function reserveErrorMessage(status: number, detail?: string): string {
  const d = (detail ?? '').toLowerCase()
  if (status === 402 && d.includes('classes remaining')) return 'Ya no te quedan clases en tu paquete. Renueva para seguir reservando.'
  if (status === 402) return 'Tu membresia no esta vigente para esa fecha. Renueva para reservar.'
  if (status === 403) return 'Tu plan no incluye ese programa.'
  if (status === 409) return 'Ya tienes un cupo en esa clase.'
  if (status === 400) return 'Esa clase ya empezo.'
  return 'No se pudo crear la reserva. Intenta de nuevo.'
}
