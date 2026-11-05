import { Clock, Dumbbell } from 'lucide-react'
import Modal from '../ui/Modal'
import { PROGRAM_COLOR, PROGRAM_EMOJI, type DemoClass } from '../../lib/demoData'

interface DayClassesModalProps {
  /** null = cerrado. Fecha (yyyy-mm-dd, solo para el titulo) + clases de ese dia. */
  date: { iso: string; label: string } | null
  classes: DemoClass[]
  onClose: () => void
  onSelectClass: (classItem: DemoClass) => void
}

/** Modal que lista todas las clases de un dia del calendario (abierto al
 * hacer click en la celda del dia) -- desde aqui se entra al detalle de cada clase. */
export default function DayClassesModal({ date, classes, onClose, onSelectClass }: DayClassesModalProps) {
  return (
    <Modal open={Boolean(date)} onClose={onClose} title={date ? date.label : 'Clases del dia'}>
      <div className="divide-y divide-slate-100">
        {classes.map((c) => {
          const style = PROGRAM_COLOR[c.program]
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectClass(c)}
              className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock strokeWidth={1.75} size={12} />
                  {new Date(c.starts_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                  <span className="text-slate-300">·</span>
                  <Dumbbell strokeWidth={1.75} size={12} />
                  {c.coach_name}
                </p>
              </div>
              <span
                className="flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{ color: style.text, backgroundColor: style.bg }}
              >
                {PROGRAM_EMOJI[c.program]} {c.booked_count}/{c.capacity}
              </span>
            </button>
          )
        })}

        {classes.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No hay clases este dia.</p>}
      </div>
    </Modal>
  )
}
