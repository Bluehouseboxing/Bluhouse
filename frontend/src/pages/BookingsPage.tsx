import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarClock, CalendarX, CheckCircle2, Clock3 } from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import { SkeletonRow } from '../components/ui/Skeleton'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { useToast } from '../components/ui/Toast'
import { api, ApiError } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import { DEMO_BOOKINGS, type DemoBooking } from '../lib/demoData'

interface BookingResponse {
  id: string
  status: 'CONFIRMED' | 'WAITLISTED'
  class_id: string
}

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'success'; booking: BookingResponse }
  | { kind: 'error'; message: string }

async function fetchMyBookings(): Promise<DemoBooking[]> {
  return withDemoFallback(() => api.get<DemoBooking[]>('/bookings/me'), DEMO_BOOKINGS)
}

export default function BookingsPage() {
  const { showToast } = useToast()
  const [classId, setClassId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [state, setState] = useState<SubmitState>({ kind: 'idle' })
  const { data: upcoming, error: upcomingError, reload: reloadUpcoming } = useResource(fetchMyBookings)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setState({ kind: 'idle' })
    try {
      const booking = await api.post<BookingResponse>('/bookings', { class_session_id: classId })
      setState({ kind: 'success', booking })
      showToast(
        booking.status === 'CONFIRMED' ? 'Reserva confirmada.' : 'Agregado a la lista de espera.',
        booking.status === 'CONFIRMED' ? 'success' : 'info',
      )
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setState({ kind: 'error', message: 'Esa clase ya esta llena y no admite mas lista de espera.' })
        showToast('Esa clase ya esta llena y no admite mas lista de espera.', 'error')
      } else {
        setState({ kind: 'error', message: 'No se pudo crear la reserva.' })
        showToast('No se pudo crear la reserva.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCheckIn(bookingId: string) {
    try {
      await api.post(`/bookings/${bookingId}/check-in`)
      showToast('Check-in registrado.', 'success')
    } catch {
      showToast('No se pudo registrar el check-in.', 'error')
    }
  }

  async function handleCancel(bookingId: string) {
    try {
      await api.post(`/bookings/${bookingId}/cancel`)
      setState({ kind: 'idle' })
      showToast('Reserva cancelada.', 'info')
    } catch {
      showToast('No se pudo cancelar la reserva.', 'error')
    }
  }

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Reservas</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <p className="mb-4 text-sm font-medium text-slate-900">Nueva reserva</p>
          <form onSubmit={handleSubmit}>
            <label className="mb-1 block text-sm font-medium text-slate-700">ID de clase</label>
            <input
              required
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="input mb-4"
              placeholder="uuid de la clase"
            />
            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={{ scale: 0.97 }}
              className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? 'Reservando...' : 'Reservar cupo'}
            </motion.button>
          </form>

          {state.kind === 'success' && (
            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
              {state.booking.status === 'CONFIRMED' ? (
                <p className="text-[var(--risk-green)]">Reserva confirmada.</p>
              ) : (
                <p className="text-[var(--risk-yellow)]">Agregado a la lista de espera.</p>
              )}
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => handleCheckIn(state.booking.id)}
                  className="rounded-md border border-slate-300 px-3 py-1 text-xs transition-colors hover:bg-slate-50"
                >
                  Check-in
                </button>
                <button
                  onClick={() => handleCancel(state.booking.id)}
                  className="rounded-md border border-slate-300 px-3 py-1 text-xs transition-colors hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {state.kind === 'error' && <p className="mt-4 text-sm text-[var(--risk-red)]">{state.message}</p>}
        </Card>

        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={CalendarClock} color="blue" size="sm" />
            <p className="text-sm font-medium text-slate-900">Mis proximas reservas</p>
          </div>

          {upcomingError && !upcoming && (
            <LoadError what="tus reservas" error={upcomingError} onRetry={reloadUpcoming} />
          )}

          {upcoming === null && !upcomingError && (
            <div className="divide-y divide-slate-100">
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          )}

          {upcoming !== null && upcoming.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
              <IconChip icon={CalendarX} color="slate" size="lg" />
              <p className="text-sm">No tienes reservas proximas.</p>
              <p className="text-xs text-slate-400">Reserva una clase desde el formulario a la izquierda.</p>
            </div>
          )}

          {upcoming && upcoming.length > 0 && (
            <div className="divide-y divide-slate-100">
              {upcoming.map((booking) => (
                <div key={booking.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{booking.class_name}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(booking.starts_at).toLocaleString('es-CO', {
                        weekday: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {booking.status === 'CONFIRMED' ? (
                    <span className="flex items-center gap-1 rounded-full bg-[rgba(16,185,129,0.12)] px-2.5 py-1 text-xs font-medium text-[var(--risk-green)]">
                      <CheckCircle2 strokeWidth={1.75} size={12} />
                      Confirmada
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-[rgba(245,158,11,0.12)] px-2.5 py-1 text-xs font-medium text-[var(--risk-yellow)]">
                      <Clock3 strokeWidth={1.75} size={12} />
                      Lista de espera
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
