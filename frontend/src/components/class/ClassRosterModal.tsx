import { useEffect, useState } from 'react'
import { UserCheck, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import Modal from '../ui/Modal'
import IconChip from '../ui/IconChip'
import Avatar from '../ui/Avatar'
import RiskBadge from '../ui/RiskBadge'
import { useToast } from '../ui/Toast'
import { buildRoster } from '../../lib/roster'
import type { DemoClass } from '../../lib/demoData'

interface ClassRosterModalProps {
  classItem: DemoClass | null
  onClose: () => void
}

/** Modal de detalle de clase: roster completo (confirmados + lista de espera) con check-in por alumno. */
export default function ClassRosterModal({ classItem, onClose }: ClassRosterModalProps) {
  const { showToast } = useToast()
  const [checkedIn, setCheckedIn] = useState<Set<string>>(new Set())

  // Al cambiar de clase (o cerrar), arrancamos el check-in en blanco: es estado
  // local de demo, no persiste entre clases distintas.
  useEffect(() => {
    setCheckedIn(new Set())
  }, [classItem?.id])

  const roster = classItem ? buildRoster(classItem) : []

  function toggleCheckIn(studentId: string, studentName: string) {
    const alreadyCheckedIn = checkedIn.has(studentId)
    setCheckedIn((prev) => {
      const next = new Set(prev)
      if (alreadyCheckedIn) {
        next.delete(studentId)
      } else {
        next.add(studentId)
      }
      return next
    })
    if (!alreadyCheckedIn) {
      showToast(`Check-in registrado para ${studentName}.`, 'success')
    }
  }

  return (
    <Modal open={Boolean(classItem)} onClose={onClose} title={classItem ? `Roster · ${classItem.name}` : 'Roster'}>
      {classItem && (
        <>
          <p className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
            <Users strokeWidth={1.75} size={13} />
            {classItem.booked_count}/{classItem.capacity} cupos confirmados
            {classItem.waitlist_count > 0 && ` · ${classItem.waitlist_count} en lista de espera`}
          </p>

          <div className="divide-y divide-slate-100">
            {roster.map(({ student, status }) => {
              const isCheckedIn = checkedIn.has(student.id)
              return (
                <div key={student.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={student.full_name} size={32} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{student.full_name}</p>
                      <span
                        className={`text-xs font-medium ${
                          status === 'CONFIRMED' ? 'text-[var(--risk-green)]' : 'text-[var(--risk-yellow)]'
                        }`}
                      >
                        {status === 'CONFIRMED' ? 'Confirmado' : 'Lista de espera'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-2">
                    <RiskBadge level={student.risk} />
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => toggleCheckIn(student.id, student.full_name)}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isCheckedIn
                          ? 'bg-[rgba(16,185,129,0.12)] text-[var(--risk-green)]'
                          : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <UserCheck strokeWidth={1.75} size={13} />
                      {isCheckedIn ? 'En clase' : 'Check-in'}
                    </motion.button>
                  </div>
                </div>
              )
            })}
            {roster.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
                <IconChip icon={Users} color="slate" size="lg" />
                <p className="text-sm">Sin roster registrado.</p>
              </div>
            )}
          </div>
        </>
      )}
    </Modal>
  )
}
