import { useCallback, useMemo, useState } from 'react'
import { CalendarClock, CalendarX, CheckCircle2, Clock3, Users } from 'lucide-react'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import { SkeletonRow } from '../components/ui/Skeleton'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { useToast } from '../components/ui/Toast'
import { api, ApiError } from '../lib/api'
import { reserveErrorMessage, type ApiClassSession, type MyBooking } from '../lib/apiTypes'

const PROGRAM_LABEL: Record<ApiClassSession['program'], string> = { BOX: 'Boxeo', BETS: 'BETS', BOX_KIDS: 'Boxeo niños' }
const DAYS_AHEAD = 14

const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })

function loadClasses() {
  const q = new URLSearchParams({
    date_from: new Date().toISOString(),
    date_to: new Date(Date.now() + DAYS_AHEAD * 24 * 3600 * 1000).toISOString(),
  })
  return api.get<ApiClassSession[]>(`/classes?${q.toString()}`)
}

/** Reservas del alumno: elige una clase de la lista (ya no se pega un id) y cancela con aviso del credito. */
export default function BookingsPage() {
  const { showToast } = useToast()
  const classes = useResource(loadClasses)
  const loadMine = useCallback(() => api.get<MyBooking[]>('/bookings/me'), [])
  const mine = useResource(loadMine)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null)

  const bookingByClass = useMemo(() => new Map((mine.data ?? []).map((b) => [b.class_id, b])), [mine.data])

  const byDay = useMemo(() => {
    const map = new Map<string, ApiClassSession[]>()
    for (const c of classes.data ?? []) {
      const key = new Date(c.starts_at).toDateString()
      map.set(key, [...(map.get(key) ?? []), c])
    }
    return [...map.values()]
  }, [classes.data])

  async function reserve(c: ApiClassSession) {
    if (busyId) return
    setBusyId(c.id)
    try {
      const res = await api.post<{ status: 'CONFIRMED' | 'WAITLISTED' }>('/bookings', { class_session_id: c.id })
      showToast(res.status === 'CONFIRMED' ? 'Reserva confirmada.' : 'Estas en la lista de espera. Te avisaremos si se libera un cupo.', res.status === 'CONFIRMED' ? 'success' : 'info')
      mine.reload()
      classes.reload()
    } catch (err) {
      const detail = err instanceof ApiError ? (err.body as { detail?: string } | null)?.detail : undefined
      showToast(err instanceof ApiError ? reserveErrorMessage(err.status, detail) : 'No se pudo crear la reserva. Revisa tu conexion.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function cancel(b: MyBooking) {
    if (busyId) return
    setBusyId(b.id)
    try {
      await api.post(`/bookings/${b.id}/cancel`)
      showToast(b.cancel_refunds_credit ? 'Reserva cancelada. Tu clase fue devuelta.' : 'Reserva cancelada. Por estar dentro del plazo, la clase se descuenta.', 'info')
      setConfirmCancelId(null)
      mine.reload()
      classes.reload()
    } catch {
      showToast('No se pudo cancelar la reserva.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Reservas</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={CalendarClock} color="blue" size="sm" />
            <p className="text-sm font-medium text-slate-900">Clases de los proximos {DAYS_AHEAD} dias</p>
          </div>

          {classes.isLoading && !classes.data && (
            <div className="divide-y divide-slate-100">{Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}</div>
          )}
          {classes.error && !classes.data && <LoadError what="las clases" error={classes.error} onRetry={classes.reload} />}
          {classes.data && byDay.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
              <IconChip icon={CalendarX} color="slate" size="lg" />
              <p className="text-sm">Aun no hay clases publicadas para estos dias.</p>
            </div>
          )}

          <div className="space-y-5">
            {byDay.map((day) => (
              <section key={day[0].starts_at} aria-label={dayLabel(day[0].starts_at)}>
                <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{dayLabel(day[0].starts_at)}</h2>
                <ul className="divide-y divide-slate-100">
                  {day.map((c) => {
                    const capacity = c.capacity_bags ?? c.capacity_headcount ?? 0
                    const full = capacity > 0 && c.confirmed_count >= capacity
                    const booked = bookingByClass.get(c.id)
                    return (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900">
                            {timeLabel(c.starts_at)} · {c.title}
                          </p>
                          <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                            <span>{PROGRAM_LABEL[c.program]}</span>
                            {c.coach_name && <span>· {c.coach_name}</span>}
                            <span className="inline-flex items-center gap-1">
                              <Users size={12} strokeWidth={1.75} aria-hidden="true" />
                              {c.confirmed_count}/{capacity} {full && '· Llena'}
                            </span>
                          </p>
                        </div>
                        {booked ? (
                          <span className="flex items-center gap-1 rounded-full bg-[rgba(16,185,129,0.12)] px-2.5 py-1 text-xs font-medium text-[var(--risk-green)]">
                            <CheckCircle2 strokeWidth={1.75} size={12} aria-hidden="true" />
                            {booked.status === 'CONFIRMED' ? 'Reservada' : 'En lista de espera'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => reserve(c)}
                            disabled={busyId !== null}
                            aria-label={`${full ? 'Unirme a la lista de espera de' : 'Reservar'} ${c.title} a las ${timeLabel(c.starts_at)}, ${dayLabel(c.starts_at)}`}
                            className="min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            {busyId === c.id ? 'Reservando...' : full ? 'Lista de espera' : 'Reservar'}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2 self-start">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={Clock3} color="purple" size="sm" />
            <p className="text-sm font-medium text-slate-900">Mis reservas</p>
          </div>

          {mine.error && !mine.data && <LoadError what="tus reservas" error={mine.error} onRetry={mine.reload} />}
          {mine.isLoading && !mine.data && <SkeletonRow />}
          {mine.data && mine.data.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">No tienes reservas proximas. Elige una clase a la izquierda.</p>
          )}
          {mine.data && mine.data.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {mine.data.map((b) => (
                <li key={b.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{b.class_name}</p>
                      <p className="text-xs capitalize text-slate-500">{dayLabel(b.starts_at)} · {timeLabel(b.starts_at)}</p>
                      <p className="mt-1 text-xs font-medium text-slate-600">{b.status === 'CONFIRMED' ? 'Confirmada' : 'Lista de espera'}</p>
                    </div>
                    {confirmCancelId !== b.id && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(b.id)}
                        className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                  {confirmCancelId === b.id && (
                    <div role="alert" className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="mb-2">
                        {b.cancel_refunds_credit
                          ? 'Se cancela tu cupo y te devolvemos la clase.'
                          : `Faltan menos de ${b.cancellation_window_hours} horas: si cancelas ahora, la clase se descuenta de tu paquete.`}
                      </p>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => cancel(b)} disabled={busyId !== null} className="min-h-[44px] rounded-lg bg-[var(--risk-red)] px-3 font-medium text-white disabled:opacity-50">
                          {busyId === b.id ? 'Cancelando...' : 'Si, cancelar'}
                        </button>
                        <button type="button" onClick={() => setConfirmCancelId(null)} className="min-h-[44px] rounded-lg border border-slate-300 px-3 font-medium text-slate-700">
                          Mantener
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
