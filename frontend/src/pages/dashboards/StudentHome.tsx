import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, Dumbbell, Flame } from 'lucide-react'
import EmptyState from '../../components/ui/EmptyState'
import { LadderArt } from '../../components/ui/illustrations'
import Card from '../../components/ui/Card'
import IconChip from '../../components/ui/IconChip'
import RiskBadge from '../../components/ui/RiskBadge'
import LoadError from '../../components/ui/LoadError'
import Skeleton from '../../components/ui/Skeleton'
import { useResource } from '../../hooks/useResource'
import { api } from '../../lib/api'
import { expiryLabel } from '../../lib/demoData'
import type { MyBooking, StudentMe } from '../../lib/apiTypes'

const when = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Panel del alumno con datos reales: GET /students/me y GET /bookings/me. */
export default function StudentHome({ firstName }: { firstName: string }) {
  const navigate = useNavigate()
  const loadMe = useCallback(() => api.get<StudentMe>('/students/me'), [])
  const loadBookings = useCallback(() => api.get<MyBooking[]>('/bookings/me'), [])
  const me = useResource(loadMe)
  const bookings = useResource(loadBookings)

  if (me.error && !me.data) {
    return (
      <div>
        <h1 className="mb-6 page-title">Hola, {firstName}</h1>
        <LoadError what="tu membresia" error={me.error} onRetry={me.reload} />
      </div>
    )
  }

  const student = me.data
  const next = bookings.data?.find((b) => b.status === 'CONFIRMED')
  const waitlisted = bookings.data?.filter((b) => b.status === 'WAITLISTED') ?? []

  return (
    <div>
      <h1 className="mb-6 page-title">Hola, {firstName}</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" accentColor={student ? `var(--risk-${student.risk.toLowerCase()})` : 'var(--brand-primary)'}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-900">Tu membresia</p>
            {student && <RiskBadge level={student.risk} />}
          </div>
          {!student && <Skeleton className="mb-4 h-16 w-2/3" />}
          {student && student.membership_active && student.membership_expires_on && (
            <>
              <p className="mb-1 text-2xl font-semibold text-slate-900">
                {student.unlimited ? 'Clases ilimitadas' : `Te quedan ${student.classes_remaining} clases`}
              </p>
              <p className="mb-4 text-sm text-slate-500">
                {student.plan_name} · {expiryLabel(student.membership_expires_on)}
              </p>
            </>
          )}
          {student && !student.membership_active && (
            <p className="mb-4 text-sm text-slate-600">
              No tienes una membresia activa. Escribenos por WhatsApp para renovar y volver a reservar.
            </p>
          )}
          <button
            type="button"
            onClick={() => navigate('/reservas')}
            disabled={!!student && !student.membership_active}
            className="min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reservar clase
          </button>
        </Card>

        <Card>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={Dumbbell} color="purple" size="sm" />
            <p className="text-sm font-medium text-slate-900">Tu constancia</p>
          </div>
          {!student && <Skeleton className="h-12 w-full" />}
          {student && (
            <>
              <p className="text-2xl font-semibold text-slate-900">{student.attended_last_30_days}</p>
              <p className="mb-3 text-xs text-slate-500">clases en los ultimos 30 dias</p>
              <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--risk-green)]">
                <Flame strokeWidth={1.75} size={14} aria-hidden="true" />
                {student.streak_weeks === 0
                  ? 'Reserva esta semana para arrancar tu racha'
                  : `${student.streak_weeks} ${student.streak_weeks === 1 ? 'semana seguida' : 'semanas seguidas'} entrenando`}
              </p>
            </>
          )}
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center gap-2.5">
          <IconChip icon={CalendarClock} color="blue" size="sm" />
          <p className="text-sm font-medium text-slate-900">Tus proximas clases</p>
        </div>
        {bookings.error && !bookings.data && <LoadError what="tus reservas" error={bookings.error} onRetry={bookings.reload} />}
        {bookings.isLoading && <Skeleton className="h-10 w-full" />}
        {bookings.data && bookings.data.length === 0 && (
          <EmptyState
            art={LadderArt}
            title="Aun no tienes clases reservadas"
            description="Elige tu proxima clase y asegura tu cupo."
            action={
              <button type="button" onClick={() => navigate('/reservas')} className="min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-5 text-sm font-medium text-white hover:opacity-90">
                Ver clases
              </button>
            }
          />
        )}
        {bookings.data && bookings.data.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {next && (
              <li className="py-3">
                <p className="text-sm font-semibold text-slate-900">{next.class_name}</p>
                <p className="text-xs text-slate-500">
                  {when(next.starts_at)}
                  {next.coach_name && ` · ${next.coach_name}`}
                </p>
              </li>
            )}
            {bookings.data
              .filter((b) => b !== next)
              .map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{b.class_name}</p>
                    <p className="text-xs text-slate-500">{when(b.starts_at)}</p>
                  </div>
                  {b.status === 'WAITLISTED' && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Lista de espera</span>
                  )}
                </li>
              ))}
          </ul>
        )}
        {waitlisted.length > 0 && <p className="mt-3 text-xs text-slate-500">Te avisaremos si se libera un cupo.</p>}
      </Card>
    </div>
  )
}
