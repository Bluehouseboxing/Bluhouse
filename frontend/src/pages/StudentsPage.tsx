import EmptyState from '../components/ui/EmptyState'
import { GloveArt } from '../components/ui/illustrations'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, AlertTriangle, Phone, CalendarClock, History, ShieldCheck, Users, FileDown, Printer } from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import Avatar from '../components/ui/Avatar'
import RiskBadge from '../components/ui/RiskBadge'
import Modal from '../components/ui/Modal'
import PrintableReport, { printReport } from '../components/ui/PrintableReport'
import Skeleton from '../components/ui/Skeleton'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { downloadCsv } from '../lib/exportCsv'
import { api } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import {
  DEMO_STUDENTS,
  DEMO_STUDENT_PROFILE,
  daysSince,
  expiryLabel,
  isMembershipActive,
  paidButNotTraining,
  type DemoStudent,
} from '../lib/demoData'

async function fetchStudents(): Promise<DemoStudent[]> {
  return withDemoFallback(() => api.get<DemoStudent[]>('/students'), DEMO_STUDENTS)
}

const NO_STUDENTS: DemoStudent[] = []

type QuickFilter = 'ALL' | 'RED' | 'YELLOW' | 'GREEN' | 'PAID_NOT_TRAINING'

const QUICK_FILTERS: { value: QuickFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'RED', label: 'Alerta' },
  { value: 'YELLOW', label: 'En riesgo' },
  { value: 'GREEN', label: 'Al dia' },
]

function lastAttendanceLabel(lastAttendanceAt: string): string {
  const days = daysSince(lastAttendanceAt)
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Hace 1 dia'
  return `Hace ${days} dias`
}

export default function StudentsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL')
  const [selectedStudent, setSelectedStudent] = useState<DemoStudent | null>(null)
  const { data, isLoading, error, reload } = useResource(fetchStudents)
  const students = data ?? NO_STUDENTS

  const paidNotTrainingCount = useMemo(() => students.filter(paidButNotTraining).length, [students])

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase()
    return students.filter((student) => {
      if (term) {
        const matchesName = student.full_name.toLowerCase().includes(term)
        const matchesPhone = student.phone_e164.replace(/\s+/g, '').includes(term.replace(/\s+/g, ''))
        if (!matchesName && !matchesPhone) return false
      }
      if (quickFilter === 'ALL') return true
      if (quickFilter === 'PAID_NOT_TRAINING') return paidButNotTraining(student)
      return student.risk === quickFilter
    })
  }, [students, search, quickFilter])

  function handleExportCsv() {
    downloadCsv(
      'alumnos-blue-house',
      filteredStudents.map((student) => ({
        Nombre: student.full_name,
        Telefono: student.phone_e164,
        Riesgo: student.risk,
        'Clases restantes': student.classes_remaining,
        Vencimiento: student.membership_expires_at,
        'Dias desde ultima clase': daysSince(student.last_attendance_at),
        'Pago pero no entrena': paidButNotTraining(student) ? 'Si' : 'No',
      })),
    )
  }

  const extra = selectedStudent ? DEMO_STUDENT_PROFILE[selectedStudent.id] : undefined

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Alumnos</h1>
        <div className="flex gap-2 print:hidden">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <FileDown strokeWidth={1.75} size={14} />
            Exportar CSV
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={printReport}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Printer strokeWidth={1.75} size={14} />
            Imprimir / PDF
          </motion.button>
        </div>
      </div>

      {/* Filtro prominente pedido por el dueño: membresia vigente pero sin asistir hace mas de 10 dias. */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => setQuickFilter((prev) => (prev === 'PAID_NOT_TRAINING' ? 'ALL' : 'PAID_NOT_TRAINING'))}
        className={`mb-4 flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-left transition-colors print:hidden ${
          quickFilter === 'PAID_NOT_TRAINING'
            ? 'border-[var(--risk-red)] bg-[rgba(239,68,68,0.08)]'
            : 'border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.04)] hover:bg-[rgba(239,68,68,0.08)]'
        }`}
      >
        <IconChip icon={AlertTriangle} color="red" size="md" />
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {paidNotTrainingCount} {paidNotTrainingCount === 1 ? 'alumno pago' : 'alumnos pagaron'} pero no han vuelto
          </p>
          <p className="text-xs text-slate-500">
            Membresia vigente, mas de 10 dias sin asistir a clase. {quickFilter === 'PAID_NOT_TRAINING' ? 'Click para quitar el filtro.' : 'Click para ver el listado.'}
          </p>
        </div>
      </motion.button>

      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <div className="relative flex-1 min-w-[220px]">
          <Search strokeWidth={1.75} size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o telefono..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-[var(--brand-primary)]"
          />
        </div>
        <div className="flex gap-1.5">
          {QUICK_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setQuickFilter(filter.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                quickFilter === filter.value
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <PrintableReport
        title="Listado de alumnos - Blue House Boxing"
        subtitle={`Filtro: ${quickFilter === 'PAID_NOT_TRAINING' ? 'Pago pero no entrena' : QUICK_FILTERS.find((f) => f.value === quickFilter)?.label ?? 'Todos'} · ${filteredStudents.length} alumnos`}
      >
        {/* Movil: tarjetas (la tabla de 6 columnas obligaba a desplazarse de lado y ocultaba el riesgo) */}
        {!isLoading && filteredStudents.length > 0 && (
          <ul className="space-y-3 md:hidden print:hidden" aria-label="Alumnos">
            {filteredStudents.map((student) => (
              <li key={student.id}>
                <button
                  type="button"
                  onClick={() => setSelectedStudent(student)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[var(--line)] bg-white p-3 text-left active:bg-slate-50"
                >
                  <Avatar name={student.full_name} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[var(--ink)]">{student.full_name}</span>
                    {student.plan_name && <span className="block truncate text-xs font-medium text-[var(--brand-primary)]">{student.plan_name}</span>}
                    <span className="block text-xs text-[var(--muted)]">
                      {expiryLabel(student.membership_expires_at)} · {lastAttendanceLabel(student.last_attendance_at)}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <RiskBadge level={student.risk} />
                      {paidButNotTraining(student) && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--risk-red)]">
                          <AlertTriangle strokeWidth={1.75} size={11} aria-hidden="true" /> Pago y no viene
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="num text-right">
                    <span className="block text-2xl font-bold leading-none text-[var(--ink)]">{student.unlimited ? '∞' : student.classes_remaining}</span>
                    <span className="eyebrow">{student.unlimited ? 'ilimitado' : 'clases'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <Card className={`overflow-x-auto ${isLoading || error || filteredStudents.length === 0 ? '' : 'hidden md:block print:block'}`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3 font-medium">Alumno</th>
                <th className="py-2 pr-3 font-medium">Telefono</th>
                <th className="py-2 pr-3 font-medium">Riesgo</th>
                <th className="py-2 pr-3 font-medium">Clases</th>
                <th className="py-2 pr-3 font-medium">Vencimiento</th>
                <th className="py-2 pr-3 font-medium">Ultima clase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-3" colSpan={6}>
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))}
              {!isLoading && filteredStudents.map((student) => (
                <tr
                  key={student.id}
                  onClick={() => setSelectedStudent(student)}
                  className="cursor-pointer transition-colors hover:bg-slate-50"
                >
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={student.full_name} size={30} />
                      <span className="font-medium text-slate-900">{student.full_name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{student.phone_e164}</td>
                  <td className="py-2.5 pr-3">
                    <RiskBadge level={student.risk} />
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{student.unlimited ? 'Ilimitado' : student.classes_remaining}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{expiryLabel(student.membership_expires_at)}</td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    {lastAttendanceLabel(student.last_attendance_at)}
                    {paidButNotTraining(student) && (
                      <span className="ml-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--risk-red)]">
                        <AlertTriangle strokeWidth={1.75} size={11} />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {error && !data && (
            <div className="p-4">
              <LoadError what="los alumnos" error={error} onRetry={reload} />
            </div>
          )}
          {!isLoading && !error && filteredStudents.length === 0 && (
            <EmptyState art={GloveArt} title="Ningun alumno coincide" description="Ajusta el filtro o la busqueda para ver mas alumnos." />
          )}
        </Card>
      </PrintableReport>

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.full_name ?? 'Alumno'}
      >
        {selectedStudent && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={selectedStudent.full_name} size={56} />
              <div>
                <p className="text-sm font-semibold text-slate-900">{selectedStudent.full_name}</p>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Phone strokeWidth={1.75} size={12} />
                  {selectedStudent.phone_e164}
                </p>
              </div>
              <div className="ml-auto">
                <RiskBadge level={selectedStudent.risk} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Clases restantes</p>
                <p className="text-sm font-semibold text-slate-900">{selectedStudent.classes_remaining}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <CalendarClock strokeWidth={1.75} size={11} />
                  Membresia
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {isMembershipActive(selectedStudent.membership_expires_at) ? 'Vigente' : 'Vencida'}
                </p>
                <p className="text-xs text-slate-500">{expiryLabel(selectedStudent.membership_expires_at)}</p>
              </div>
              <div className="col-span-2 rounded-lg bg-slate-50 p-3">
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <History strokeWidth={1.75} size={11} />
                  Ultima asistencia
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {selectedStudent.last_attendance_at} · {lastAttendanceLabel(selectedStudent.last_attendance_at)}
                </p>
              </div>
            </div>

            {paidButNotTraining(selectedStudent) && (
              <div className="flex items-center gap-2 rounded-lg bg-[rgba(239,68,68,0.08)] p-3 text-xs font-medium text-[var(--risk-red)]">
                <AlertTriangle strokeWidth={1.75} size={14} />
                Pago su membresia pero lleva mas de 10 dias sin venir a entrenar.
              </div>
            )}

            {extra && (
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <ShieldCheck strokeWidth={1.75} size={13} className="text-[var(--brand-primary)]" />
                  Nivel {extra.level} · {extra.trainingSince}
                </p>
                <p className="text-xs text-slate-500">{extra.streakWeeks} semanas seguidas entrenando</p>
                {extra.emergencyContact && (
                  <p className="mt-2 text-xs text-slate-500">
                    Contacto de emergencia: {extra.emergencyContact.name} ({extra.emergencyContact.relationship}) ·{' '}
                    {extra.emergencyContact.phone_e164}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('/crm')}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Users strokeWidth={1.75} size={13} />
                Ver en CRM
              </button>
              <button
                type="button"
                onClick={() => navigate('/whatsapp')}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Phone strokeWidth={1.75} size={13} />
                Contactar por WhatsApp
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
