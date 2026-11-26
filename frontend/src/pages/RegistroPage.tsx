import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import { useResource } from '../hooks/useResource'
import { DEMO_MEMBERSHIP_PLANS, formatPlanPriceCOP, type DemoMembershipPlan } from '../lib/demoData'
import gymConfig from '../config/gym.config'
import BhbLogo from '../components/ui/BhbLogo'

async function fetchMembershipPlans(): Promise<DemoMembershipPlan[]> {
  return withDemoFallback(() => api.get<DemoMembershipPlan[]>('/membership-plans'), DEMO_MEMBERSHIP_PLANS)
}

function planClassesLabel(plan: DemoMembershipPlan): string {
  return plan.classes_included == null ? 'Clases ilimitadas' : `${plan.classes_included} clases`
}

interface RegistroForm {
  full_name: string
  phone_e164: string
  document_type: string
  document_number: string
  password: string
  password_confirm: string
  emergency_contact_name: string
  emergency_contact_phone: string
  waiver_accepted: boolean
  activate_whatsapp: boolean
}

const INITIAL_FORM: RegistroForm = {
  full_name: '',
  phone_e164: '',
  document_type: 'CC',
  document_number: '',
  password: '',
  password_confirm: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  waiver_accepted: false,
  activate_whatsapp: true,
}

const TOTAL_STEPS = 4

// Variantes de slide horizontal entre pasos (misma idea de fadeInView que
// usa LandingPage, adaptada a transicion de paso a paso).
const stepVariants = {
  enter: { opacity: 0, x: 24 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
}

export default function RegistroPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState<RegistroForm>(INITIAL_FORM)
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Plan de interes: si llega por query param (?plan=<id>, desde el boton
  // "Elegir este plan" de la landing del gimnasio) se preselecciona solo, pero
  // el alumno igual puede cambiarlo o dejarlo en "Decidir despues" (nunca es
  // obligatorio para completar el registro).
  const { data: plans, error: plansError, reload: reloadPlans } = useResource(fetchMembershipPlans)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(searchParams.get('plan'))

  function update<K extends keyof RegistroForm>(key: K, value: RegistroForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function goNext() {
    setError(null)

    if (
      step === 1 &&
      (!form.full_name.trim() || !form.phone_e164.trim() || !form.document_number.trim() || !form.password || !form.password_confirm)
    ) {
      setError('Completa tus datos personales para continuar.')
      return
    }
    if (step === 1 && form.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (step === 1 && form.password !== form.password_confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (step === 2 && (!form.emergency_contact_name.trim() || !form.emergency_contact_phone.trim())) {
      setError('Necesitamos un contacto de emergencia para continuar.')
      return
    }

    setStep((prev) => Math.min(prev + 1, TOTAL_STEPS))
  }

  function goBack() {
    setError(null)
    setStep((prev) => Math.max(prev - 1, 1))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!form.waiver_accepted) {
      setError('Debes aceptar el waiver para continuar.')
      return
    }

    setIsSubmitting(true)
    try {
      // Payload armado a mano (no `...form`) para que coincida EXACTO con
      // OnboardingRequest del backend (extra="forbid" rechaza cualquier
      // campo de mas, ej. password_confirm es solo de este formulario).
      await api.post('/registro', {
        full_name: form.full_name,
        phone_e164: form.phone_e164,
        document_type: form.document_type,
        document_number: form.document_number,
        password: form.password,
        emergency_contact_name: form.emergency_contact_name,
        emergency_contact_phone: form.emergency_contact_phone,
        waiver_accepted: form.waiver_accepted,
        activate_whatsapp: form.activate_whatsapp,
        interested_plan_id: selectedPlanId ?? undefined,
      })
      setSuccess(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setError('No se pudo completar el registro. Verifica los datos.')
      } else {
        setError('No se pudo conectar con el servidor.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-light-workspace)]">
      {/* Columna de marca: igual patron que LoginPage, para consistencia visual entre
          los flujos publicos de autenticacion/registro. */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[var(--bg-dark-sidebar)] p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, var(--brand-primary) 0%, transparent 45%), radial-gradient(circle at 80% 80%, var(--risk-red) 0%, transparent 40%)',
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <BhbLogo variant="white" size={40} />
          <span className="text-lg font-semibold">{gymConfig.gymName}</span>
        </div>

        <div className="relative z-10">
          <h1 className="mb-2 font-display text-4xl font-bold leading-tight tracking-tight">Únete a {gymConfig.gymName}</h1>
          <p className="mb-4 max-w-sm text-sm font-semibold uppercase tracking-wide text-[var(--brand-primary)]">
            {gymConfig.tagline}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-slate-400">
            <MapPin strokeWidth={1.75} size={14} />
            {gymConfig.address}
          </p>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Completa tu inscripción en menos de dos minutos y empieza a entrenar.
        </p>
      </div>

      <div className="flex w-full flex-1 items-center justify-center px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          {success ? (
            <SuccessPanel onLogin={() => navigate('/login')} />
          ) : (
            <div className="rounded-2xl bg-white p-8 shadow-sm">
              <h1 className="mb-1 text-xl font-semibold text-slate-900 lg:hidden">{gymConfig.gymName}</h1>
              <p className="mb-1 text-sm text-slate-500">Formulario de inscripción</p>
              <StepIndicator step={step} />

              <form onSubmit={handleSubmit}>
                <AnimatePresence mode="wait" initial={false}>
                  {step === 1 && (
                    <motion.div
                      key="step-1"
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25 }}
                    >
                      <h2 className="mb-4 text-sm font-semibold text-slate-700">Datos personales</h2>
                      <Field label="Nombre completo">
                        <input
                          required
                          value={form.full_name}
                          onChange={(e) => update('full_name', e.target.value)}
                          className="input"
                        />
                      </Field>
                      <Field label="Teléfono">
                        <input
                          type="tel"
                          required
                          placeholder="+573001234567"
                          value={form.phone_e164}
                          onChange={(e) => update('phone_e164', e.target.value)}
                          className="input"
                        />
                      </Field>
                      <div className="mb-3 grid grid-cols-[auto_1fr] gap-2">
                        <Field label="Tipo">
                          <select
                            value={form.document_type}
                            onChange={(e) => update('document_type', e.target.value)}
                            className="input"
                          >
                            <option value="CC">CC</option>
                            <option value="TI">TI</option>
                            <option value="CE">CE</option>
                            <option value="PA">Pasaporte</option>
                          </select>
                        </Field>
                        <Field label="Número de documento">
                          <input
                            required
                            value={form.document_number}
                            onChange={(e) => update('document_number', e.target.value)}
                            className="input"
                          />
                        </Field>
                      </div>
                      <Field label="Contraseña">
                        <input
                          type="password"
                          required
                          minLength={8}
                          placeholder="Mínimo 8 caracteres"
                          value={form.password}
                          onChange={(e) => update('password', e.target.value)}
                          className="input"
                        />
                      </Field>
                      <Field label="Confirma tu contraseña">
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={form.password_confirm}
                          onChange={(e) => update('password_confirm', e.target.value)}
                          className="input"
                        />
                      </Field>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step-2"
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25 }}
                    >
                      <h2 className="mb-4 text-sm font-semibold text-slate-700">Contacto de emergencia</h2>
                      <Field label="Nombre del contacto">
                        <input
                          required
                          value={form.emergency_contact_name}
                          onChange={(e) => update('emergency_contact_name', e.target.value)}
                          className="input"
                        />
                      </Field>
                      <Field label="Teléfono del contacto">
                        <input
                          type="tel"
                          required
                          value={form.emergency_contact_phone}
                          onChange={(e) => update('emergency_contact_phone', e.target.value)}
                          className="input"
                        />
                      </Field>
                      <label className="mb-1 flex items-start gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.activate_whatsapp}
                          onChange={(e) => update('activate_whatsapp', e.target.checked)}
                          className="mt-0.5"
                        />
                        Activar notificaciones por WhatsApp
                      </label>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step-3"
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25 }}
                    >
                      <h2 className="mb-1 text-sm font-semibold text-slate-700">¿Qué plan te interesa?</h2>
                      <p className="mb-4 text-xs text-slate-500">
                        Esto ayuda a nuestro equipo a preparar tu cotización, pero puedes decidirlo después.
                      </p>

                      {plans === null && !plansError && <p className="mb-4 text-xs text-slate-400">Cargando planes...</p>}
                      {plansError && !plans && (
                        <p role="alert" className="mb-4 text-xs text-slate-500">
                          No pudimos cargar los planes. Puedes continuar sin elegir uno.{' '}
                          <button type="button" onClick={reloadPlans} className="font-semibold text-[var(--brand-primary)] underline">
                            Reintentar
                          </button>
                        </p>
                      )}

                      <div className="mb-1 space-y-2">
                        {plans?.map((plan) => {
                          const isSelected = selectedPlanId === plan.id
                          return (
                            <button
                              key={plan.id}
                              type="button"
                              onClick={() => setSelectedPlanId(plan.id)}
                              className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                                isSelected
                                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]/5'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span>
                                <span className="block text-sm font-medium text-slate-900">{plan.name}</span>
                                <span className="block text-xs text-slate-500">{planClassesLabel(plan)}</span>
                              </span>
                              <span className="flex-shrink-0 text-sm font-semibold text-slate-900">
                                {formatPlanPriceCOP(plan.price_cents)}
                              </span>
                            </button>
                          )
                        })}

                        <button
                          type="button"
                          onClick={() => setSelectedPlanId(null)}
                          className={`flex w-full items-center rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                            selectedPlanId === null
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]/5 font-medium text-slate-900'
                              : 'border-slate-200 text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          Decidir después
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {step === 4 && (
                    <motion.div
                      key="step-4"
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25 }}
                    >
                      <h2 className="mb-4 text-sm font-semibold text-slate-700">Waiver y confirmación</h2>
                      <div className="mb-4 rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                        <p className="mb-2 flex items-center gap-1.5 font-medium text-slate-700">
                          <ShieldCheck strokeWidth={1.75} size={14} className="text-[var(--brand-primary)]" />
                          Descargo de responsabilidad
                        </p>
                        Entiendo que el boxeo y el entrenamiento físico implican riesgo de lesión, y asumo esa
                        responsabilidad al entrenar en {gymConfig.gymName}. Autorizo el uso de mis datos únicamente
                        para fines de administración del gimnasio.
                      </div>
                      <label className="mb-5 flex items-start gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.waiver_accepted}
                          onChange={(e) => update('waiver_accepted', e.target.checked)}
                          className="mt-0.5"
                        />
                        Acepto el waiver / descargo de responsabilidad (obligatorio)
                      </label>
                    </motion.div>
                  )}
                </AnimatePresence>

                {error && <p className="mb-4 text-sm text-[var(--risk-red)]">{error}</p>}

                <div className="flex items-center gap-3">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={goBack}
                      className="flex-1 rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400"
                    >
                      Atrás
                    </button>
                  )}

                  {step < TOTAL_STEPS ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={goNext}
                      className="flex-1 rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                    >
                      Siguiente
                    </motion.button>
                  ) : (
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileTap={{ scale: 0.97 }}
                      className="flex-1 rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      {isSubmitting ? 'Enviando...' : 'Completar registro'}
                    </motion.button>
                  )}
                </div>
              </form>
            </div>
          )}

          {!success && (
            <p className="mt-5 text-center text-xs text-slate-500">
              ¿Quieres ver horarios, planes y entrenadores antes de inscribirte?{' '}
              <Link to="/gimnasio" className="font-medium text-[var(--brand-primary)] hover:underline">
                Conoce el gimnasio
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function SuccessPanel({ onLogin }: { onLogin: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl bg-white p-8 text-center shadow-sm"
    >
      <CheckCircle2 strokeWidth={1.75} size={40} className="mx-auto mb-4 text-[var(--risk-green)]" />
      <h1 className="mb-2 text-lg font-semibold text-slate-900">¡Listo, tu registro quedó completo!</h1>
      <p className="mb-6 text-sm text-slate-500">
        Bienvenido a {gymConfig.gymName}. Pronto te contactaremos por WhatsApp para confirmar tu primera clase.
      </p>
      <button
        type="button"
        onClick={onLogin}
        className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        Iniciar sesión
      </button>
    </motion.div>
  )
}

function StepIndicator({ step }: { step: number }) {
  return (
    <div className="mb-6">
      <p className="mb-2 text-xs font-medium text-slate-400">
        Paso {step} de {TOTAL_STEPS}
      </p>
      <div className="flex gap-1.5">
        {Array.from({ length: TOTAL_STEPS }).map((_, index) => (
          <div
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              index < step ? 'bg-[var(--brand-primary)]' : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  )
}
