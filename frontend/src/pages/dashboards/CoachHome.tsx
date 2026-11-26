import { useCallback, useState } from 'react'
import { CalendarClock, CalendarX, Clock, Phone, Users, Wallet } from 'lucide-react'
import Card from '../../components/ui/Card'
import IconChip from '../../components/ui/IconChip'
import RiskBadge from '../../components/ui/RiskBadge'
import LoadError from '../../components/ui/LoadError'
import Skeleton from '../../components/ui/Skeleton'
import RealRosterModal, { type RosterClass } from '../../components/class/RealRosterModal'
import { useResource } from '../../hooks/useResource'
import { api } from '../../lib/api'
import type { ApiClassSession, CoachMe } from '../../lib/apiTypes'
import { centsToPesos } from '../../lib/apiTypes'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })

/** Panel del coach con datos reales: GET /classes (suyas, proximos 7 dias), GET /coaches/me y roster con check-in. */
export default function CoachHome({ userId, firstName }: { userId: string; firstName: string }) {
  const [roster, setRoster] = useState<RosterClass | null>(null)

  const loadClasses = useCallback(() => {
    const from = new Date()
    from.setHours(0, 0, 0, 0)
    const to = new Date(from.getTime() + 7 * 24 * 3600 * 1000)
    const q = new URLSearchParams({ date_from: from.toISOString(), date_to: to.toISOString(), coach_id: userId })
    return api.get<ApiClassSession[]>(`/classes?${q.toString()}`)
  }, [userId])
  const loadMe = useCallback(() => api.get<CoachMe>('/coaches/me'), [])
  const classes = useResource(loadClasses)
  const me = useResource(loadMe)

  const todayKey = new Date().toDateString()

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Buenos dias, {firstName} 👊</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={CalendarClock} color="blue" size="sm" />
            <p className="text-sm font-medium text-slate-900">Tus clases · proximos 7 dias</p>
          </div>
          {classes.isLoading && <Skeleton className="h-24 w-full" />}
          {classes.error && !classes.data && <LoadError what="tus clases" error={classes.error} onRetry={classes.reload} />}
          {classes.data && classes.data.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-6 text-center text-slate-500">
              <IconChip icon={CalendarX} color="slate" size="lg" />
              <p className="text-sm">No tienes clases programadas esta semana.</p>
            </div>
          )}
          {classes.data && classes.data.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {classes.data.map((c) => {
                const capacity = c.capacity_bags ?? c.capacity_headcount
                const isToday = new Date(c.starts_at).toDateString() === todayKey
                return (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {c.title}
                        {isToday && (
                          <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">Hoy</span>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs capitalize text-slate-500">
                        <Clock strokeWidth={1.75} size={12} aria-hidden="true" />
                        {dayLabel(c.starts_at)} · {timeLabel(c.starts_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setRoster({ id: c.id, title: c.title, confirmed: c.confirmed_count, capacity, waitlist: c.waitlist_count })
                      }
                      className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Users strokeWidth={1.75} size={14} aria-hidden="true" />
                      {c.confirmed_count}
                      {capacity ? `/${capacity}` : ''} · Ver lista
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={Wallet} color="teal" size="sm" />
            <p className="text-sm font-medium text-slate-900">Tu mes</p>
          </div>
          {me.error && !me.data && <LoadError what="tu resumen" error={me.error} onRetry={me.reload} />}
          {me.isLoading && <Skeleton className="h-20 w-full" />}
          {me.data && (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Clases dictadas</dt><dd className="font-semibold text-slate-900">{me.data.classes_this_month}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Asistencias</dt><dd className="font-semibold text-slate-900">{me.data.students_this_month}</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-2"><dt className="text-slate-500">Nomina estimada</dt><dd className="font-semibold text-slate-900">{money.format(centsToPesos(me.data.payroll_estimate_cents))}</dd></div>
            </dl>
          )}
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center gap-2.5">
          <IconChip icon={Users} color="red" size="sm" />
          <p className="text-sm font-medium text-slate-900">Alumnos tuyos en riesgo</p>
        </div>
        {me.data && me.data.students_at_risk.length === 0 && (
          <p className="py-4 text-sm text-slate-500">Ninguno de tus alumnos esta en riesgo. Buen trabajo.</p>
        )}
        {me.data && me.data.students_at_risk.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {me.data.students_at_risk.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{s.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {s.last_attendance_on ? `Ultima clase: ${s.last_attendance_on}` : 'Aun no ha asistido'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <RiskBadge level={s.risk} />
                  <a
                    href={`https://wa.me/${s.phone_e164.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Escribir a ${s.full_name} por WhatsApp`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    <Phone strokeWidth={1.75} size={16} aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <RealRosterModal classItem={roster} onClose={() => setRoster(null)} />
    </div>
  )
}
