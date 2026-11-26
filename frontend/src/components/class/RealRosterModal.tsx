import { useCallback, useState } from 'react'
import { UserCheck, Users } from 'lucide-react'
import Modal from '../ui/Modal'
import IconChip from '../ui/IconChip'
import Avatar from '../ui/Avatar'
import LoadError from '../ui/LoadError'
import Skeleton from '../ui/Skeleton'
import { useToast } from '../ui/Toast'
import { useResource } from '../../hooks/useResource'
import { api, ApiError } from '../../lib/api'
import type { RosterEntry } from '../../lib/apiTypes'

export interface RosterClass {
  id: string
  title: string
  confirmed: number
  capacity: number | null
  waitlist: number
}

function Body({ classItem }: { classItem: RosterClass }) {
  const { showToast } = useToast()
  const load = useCallback(() => api.get<RosterEntry[]>(`/classes/${classItem.id}/roster`), [classItem.id])
  const { data, setData, isLoading, error, reload } = useResource(load)
  const [busy, setBusy] = useState<string | null>(null)

  // El check-in mueve asistencia y creditos: la fila solo cambia cuando el servidor lo confirma.
  async function checkIn(entry: RosterEntry) {
    if (busy) return
    setBusy(entry.booking_id)
    try {
      await api.post(`/bookings/${entry.booking_id}/check-in`)
      setData((prev) =>
        (prev ?? []).map((r) =>
          r.booking_id === entry.booking_id ? { ...r, status: 'ATTENDED', checked_in_at: new Date().toISOString() } : r,
        ),
      )
      showToast(`Check-in registrado para ${entry.student_name}.`, 'success')
    } catch (err) {
      showToast(err instanceof ApiError && err.status === 400 ? 'Esa reserva ya no admite check-in.' : 'No se pudo registrar el check-in.', 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <p className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
        <Users strokeWidth={1.75} size={13} aria-hidden="true" />
        {classItem.confirmed}
        {classItem.capacity ? `/${classItem.capacity}` : ''} cupos confirmados
        {classItem.waitlist > 0 && ` · ${classItem.waitlist} en lista de espera`}
      </p>

      {isLoading && <Skeleton className="h-24 w-full" />}
      {error && !data && <LoadError what="la lista de la clase" error={error} onRetry={reload} />}
      {data && data.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
          <IconChip icon={Users} color="slate" size="lg" />
          <p className="text-sm">Todavia no hay reservas para esta clase.</p>
        </div>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {data.map((entry) => {
            const attended = entry.status === 'ATTENDED'
            const label = attended ? 'En clase' : entry.status === 'CONFIRMED' ? 'Confirmado' : 'Lista de espera'
            return (
              <li key={entry.booking_id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={entry.student_name} size={32} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{entry.student_name}</p>
                    <span className="text-xs font-medium text-slate-500">{label}</span>
                  </div>
                </div>
                {entry.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    onClick={() => checkIn(entry)}
                    disabled={busy !== null}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <UserCheck strokeWidth={1.75} size={14} aria-hidden="true" />
                    {busy === entry.booking_id ? 'Guardando...' : 'Check-in'}
                  </button>
                )}
                {attended && (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--risk-green)]">
                    <UserCheck strokeWidth={1.75} size={14} aria-hidden="true" />
                    Presente
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/** Roster de una clase con check-in REAL (GET /classes/{id}/roster, POST /bookings/{id}/check-in). */
export default function RealRosterModal({ classItem, onClose }: { classItem: RosterClass | null; onClose: () => void }) {
  return (
    <Modal open={Boolean(classItem)} onClose={onClose} title={classItem ? `Lista · ${classItem.title}` : 'Lista'}>
      {classItem && <Body key={classItem.id} classItem={classItem} />}
    </Modal>
  )
}
