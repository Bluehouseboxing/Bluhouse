import { useState } from 'react'
import { Clock, Dumbbell, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import Modal from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { api } from '../../lib/api'
import { DEMO_MODE } from '../../lib/demoMode'
import { PROGRAM_COLOR, PROGRAM_EMOJI, PROGRAM_LABEL, type DemoClass } from '../../lib/demoData'
import { useAuth } from '../../hooks/useAuth'

const MODALITY_LABEL: Record<DemoClass['modality'], string> = {
  BAGS_ONLY: 'Solo sacos',
  HEADCOUNT: 'Por cupos',
  HYBRID: 'Hibrida',
}

function occupancyColor(ratio: number) {
  if (ratio >= 1) return 'var(--risk-red)'
  if (ratio >= 0.75) return 'var(--risk-yellow)'
  return 'var(--risk-green)'
}

/**
 * Intenta reservar contra el backend real; si no esta disponible (modo demo
 * sin backend levantado) la reserva se simula como confirmada para que el
 * flujo se vea completo igual -- es una accion de demo, no mueve datos reales.
 */
async function reserveClass(classId: string): Promise<'CONFIRMED' | 'WAITLISTED'> {
  try {
    const res = await api.post<{ status: 'CONFIRMED' | 'WAITLISTED' }>('/bookings', { class_session_id: classId })
    return res.status
  } catch (err) {
    if (DEMO_MODE) return 'CONFIRMED'
    throw err
  }
}

interface ClassDetailModalProps {
  classItem: DemoClass | null
  onClose: () => void
}

/** Modal de detalle de una clase del calendario: horario, entrenador,
 * modalidad, cupos y -solo para alumnos- un boton para reservar. */
export default function ClassDetailModal({ classItem, onClose }: ClassDetailModalProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [isBooking, setIsBooking] = useState(false)

  const ratio = classItem ? classItem.booked_count / classItem.capacity : 0
  const programStyle = classItem ? PROGRAM_COLOR[classItem.program] : null

  async function handleReserve() {
    if (!classItem) return
    setIsBooking(true)
    try {
      const status = await reserveClass(classItem.id)
      showToast(
        status === 'CONFIRMED' ? 'Reserva confirmada.' : 'Clase llena: quedaste en lista de espera.',
        status === 'CONFIRMED' ? 'success' : 'info',
      )
      onClose()
    } catch {
      showToast('No se pudo reservar esta clase.', 'error')
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <Modal open={Boolean(classItem)} onClose={onClose} title={classItem ? classItem.name : 'Clase'}>
      {classItem && (
        <div>
          <div className="mb-4 flex items-center gap-2">
            <span
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{ color: programStyle?.text, backgroundColor: programStyle?.bg }}
            >
              {PROGRAM_EMOJI[classItem.program]} {PROGRAM_LABEL[classItem.program]}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
              {MODALITY_LABEL[classItem.modality]}
            </span>
          </div>

          <p className="mb-1 flex items-center gap-1.5 text-sm text-slate-600">
            <Clock strokeWidth={1.75} size={15} />
            {new Date(classItem.starts_at).toLocaleString('es-CO', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
          <p className="mb-4 flex items-center gap-1.5 text-sm text-slate-600">
            <Dumbbell strokeWidth={1.75} size={15} />
            Entrenador: {classItem.coach_name}
          </p>

          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Users strokeWidth={1.75} size={13} />
              {classItem.booked_count}/{classItem.capacity} cupos
            </span>
            {classItem.waitlist_count > 0 && (
              <span className="font-medium text-[var(--risk-yellow)]">
                +{classItem.waitlist_count} en lista de espera
              </span>
            )}
          </div>
          <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(ratio, 1) * 100}%`, backgroundColor: occupancyColor(ratio) }}
            />
          </div>

          {user?.role === 'STUDENT' && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={isBooking}
              onClick={handleReserve}
              className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isBooking ? 'Reservando...' : ratio >= 1 ? 'Unirme a la lista de espera' : 'Reservar cupo'}
            </motion.button>
          )}
        </div>
      )}
    </Modal>
  )
}
