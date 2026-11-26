import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Wallet, Users, Dumbbell, ShieldCheck, Phone, CalendarCheck, Star } from 'lucide-react'
import Card from '../components/ui/Card'
import RiskBadge from '../components/ui/RiskBadge'
import Avatar from '../components/ui/Avatar'
import Modal from '../components/ui/Modal'
import StarRating from '../components/ui/StarRating'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../hooks/useAuth'
import { DEMO_MODE } from '../lib/demoMode'
import RealProfilePage from './dashboards/RealProfilePage'
import {
  DEMO_STUDENTS,
  DEMO_COACHES,
  DEMO_FINANCE,
  DEMO_STUDENT_PROFILE,
  DEMO_CLASS_RATINGS,
  ROLE_LABEL_ES,
  expiryLabel,
  type DemoAttendanceEntry,
  type DemoClassRating,
} from '../lib/demoData'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

function DemoProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { showToast } = useToast()

  // Calificaciones de clase del alumno: arrancan con las de ejemplo de
  // demoData.ts y crecen en memoria cuando el alumno califica una clase
  // pendiente (estado local de demo, no persiste entre recargas).
  const [myRatings, setMyRatings] = useState<DemoClassRating[]>(() =>
    DEMO_CLASS_RATINGS.filter((r) => user?.role === 'STUDENT' && r.student_id === user.id),
  )
  const [ratingTarget, setRatingTarget] = useState<DemoAttendanceEntry | null>(null)
  const [ratingStars, setRatingStars] = useState(0)
  const [ratingComment, setRatingComment] = useState('')

  if (!user) return null

  const studentRecord = user.role === 'STUDENT' ? DEMO_STUDENTS.find((s) => s.id === user.id) : undefined
  const studentExtra = user.role === 'STUDENT' ? DEMO_STUDENT_PROFILE[user.id] : undefined

  function openRatingModal(entry: DemoAttendanceEntry) {
    setRatingTarget(entry)
    setRatingStars(0)
    setRatingComment('')
  }

  function closeRatingModal() {
    setRatingTarget(null)
  }

  function submitRating() {
    if (!ratingTarget || ratingStars === 0 || !studentRecord) return
    const newRating: DemoClassRating = {
      id: `rating-local-${ratingTarget.id}`,
      attendance_id: ratingTarget.id,
      class_id: ratingTarget.class_id,
      class_name: ratingTarget.class_name,
      student_id: studentRecord.id,
      student_name: studentRecord.full_name,
      stars: ratingStars,
      comment: ratingComment.trim() || undefined,
      date: ratingTarget.date,
    }
    setMyRatings((prev) => [...prev.filter((r) => r.attendance_id !== ratingTarget.id), newRating])
    closeRatingModal()
    showToast('¡Gracias por tu calificación!', 'success')
  }
  const coachRecord = user.role === 'COACH' ? DEMO_COACHES.find((c) => c.id === user.id) : undefined
  // Un socio demo no tiene un id vinculado a DEMO_FINANCE.partners: emparejamos
  // por nombre, que es el dato que ya existe y es coherente con FinancePage.
  const partnerRecord =
    user.role === 'PARTNER' ? DEMO_FINANCE.partners.find((p) => user.full_name.startsWith(p.name)) : undefined
  const coachPayroll = coachRecord
    ? coachRecord.classes_this_month * coachRecord.rate_per_class +
      coachRecord.students_this_month * coachRecord.rate_per_student
    : 0

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Mi perfil</h1>

      <Card className="max-w-lg">
        <div className="mb-5 flex items-center gap-4">
          <Avatar name={user.full_name} size={80} />
          <div>
            <p className="text-lg font-semibold text-slate-900">{user.full_name}</p>
            <p className="text-sm text-slate-500">{ROLE_LABEL_ES[user.role] ?? user.role}</p>
          </div>
        </div>

        {user.role === 'SUPERADMIN' && (
          <div className="mb-5 grid grid-cols-2 gap-3">
            <button
              onClick={() => navigate('/finanzas')}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Wallet strokeWidth={1.75} size={16} className="text-[var(--brand-primary)]" />
              Ir a Finanzas
            </button>
            <button
              onClick={() => navigate('/crm')}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Users strokeWidth={1.75} size={16} className="text-[var(--brand-primary)]" />
              Ir a CRM
            </button>
          </div>
        )}

        {user.role === 'PARTNER' && (
          <div className="mb-5 rounded-lg bg-slate-50 p-4">
            <p className="mb-2 text-sm font-medium text-slate-900">Tu participacion societaria</p>
            {partnerRecord ? (
              <>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Porcentaje</span>
                  <span className="font-semibold text-slate-900">{partnerRecord.percentage}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${partnerRecord.percentage}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-slate-500">Ultimo cierre mensual</p>
                <p className="text-xl font-semibold text-slate-900">{money.format(partnerRecord.amount)}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">No encontramos tu reparto en el ultimo cierre.</p>
            )}
          </div>
        )}

        {user.role === 'COACH' && (
          <div className="mb-5 rounded-lg bg-slate-50 p-4">
            {coachRecord ? (
              <>
                <div className="mb-3 flex items-center gap-2">
                  <Dumbbell strokeWidth={1.75} size={16} className="text-[var(--brand-primary)]" />
                  <p className="text-sm font-medium text-slate-900">{coachRecord.specialty}</p>
                </div>
                <div className="mb-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Tarifa por clase</p>
                    <p className="font-semibold text-slate-900">{money.format(coachRecord.rate_per_class)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Tarifa por alumno</p>
                    <p className="font-semibold text-slate-900">{money.format(coachRecord.rate_per_student)}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  {coachRecord.classes_this_month} clases dictadas este mes · {coachRecord.students_this_month}{' '}
                  alumnos atendidos
                </p>
                <p className="mt-2 text-sm font-medium text-slate-900">
                  Nomina estimada: {money.format(coachPayroll)}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500">No encontramos tu informacion de entrenador.</p>
            )}
          </div>
        )}

        {user.role === 'STUDENT' && studentRecord && (
          <div className="mb-5 space-y-4">
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-slate-900">Mi membresia</p>
                <RiskBadge level={studentRecord.risk} />
              </div>
              <p className="text-xs text-slate-500">{studentRecord.classes_remaining} clases restantes</p>
              <p className="text-xs text-slate-500">{expiryLabel(studentRecord.membership_expires_at)}</p>
              {studentExtra && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <ShieldCheck strokeWidth={1.75} size={13} className="text-[var(--brand-primary)]" />
                  Nivel {studentExtra.level} · {studentExtra.trainingSince}
                </p>
              )}
            </div>

            {studentExtra && (
              <>
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-900">
                    <Phone strokeWidth={1.75} size={13} className="text-slate-500" />
                    Contacto de emergencia
                  </p>
                  <p className="text-sm text-slate-900">{studentExtra.emergencyContact.name}</p>
                  <p className="text-xs text-slate-500">
                    {studentExtra.emergencyContact.relationship} · {studentExtra.emergencyContact.phone_e164}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-900">
                    <CalendarCheck strokeWidth={1.75} size={13} className="text-slate-500" />
                    Asistencia reciente
                  </p>
                  <div className="space-y-2.5">
                    {studentExtra.recentAttendance.map((entry) => {
                      const rating = myRatings.find((r) => r.attendance_id === entry.id)
                      return (
                        <div key={entry.id} className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="truncate text-slate-700">{entry.class_name}</p>
                            <p className="text-slate-400">{entry.date}</p>
                          </div>
                          {rating ? (
                            <div className="flex flex-shrink-0 flex-col items-end gap-0.5">
                              <StarRating value={rating.stars} readOnly size={13} />
                              {rating.comment && (
                                <p className="max-w-[9rem] truncate text-[11px] text-slate-400" title={rating.comment}>
                                  "{rating.comment}"
                                </p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openRatingModal(entry)}
                              className="flex flex-shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-white"
                            >
                              <Star strokeWidth={1.75} size={12} />
                              Calificar clase
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        <button
          onClick={() => logout()}
          className="w-full rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Cerrar sesion
        </button>
      </Card>

      <Modal
        open={Boolean(ratingTarget)}
        onClose={closeRatingModal}
        title={ratingTarget ? `Calificar · ${ratingTarget.class_name}` : 'Calificar clase'}
      >
        {ratingTarget && (
          <div>
            <p className="mb-3 text-sm text-slate-500">¿Qué tal estuvo tu clase del {ratingTarget.date}?</p>
            <div className="mb-4 flex justify-center">
              <StarRating value={ratingStars} onChange={setRatingStars} size={32} />
            </div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Comentario (opcional)</label>
            <textarea
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              rows={3}
              maxLength={240}
              placeholder="Cuéntanos que te gustó o que podemos mejorar..."
              className="input mb-4 resize-none"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={ratingStars === 0}
              onClick={submitRating}
              className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Enviar
            </motion.button>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default function ProfilePage() {
  // Modo real: perfil con datos de la cuenta y de la API; el de ejemplo solo con VITE_DEMO_MODE=true.
  return DEMO_MODE ? <DemoProfilePage /> : <RealProfilePage />
}
