import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Palette, Building2, ShieldCheck, RotateCcw, Save, Ticket, Pencil, Plus } from 'lucide-react'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import Modal from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import gymConfig from '../config/gym.config'
import { api, ApiError } from '../lib/api'
import { DEMO_MODE } from '../lib/demoMode'
import LoadError from '../components/ui/LoadError'
import { ROLE_LABEL_ES, DEMO_MEMBERSHIP_PLANS, formatPlanPriceCOP, type DemoMembershipPlan } from '../lib/demoData'
import type { Role } from '../hooks/useAuth'

// Descripcion corta de lo que puede hacer cada rol, solo para la tabla
// informativa de esta pagina (no afecta los permisos reales de la app).
const ROLE_DESCRIPTION_ES: Record<Role, string> = {
  SUPERADMIN: 'Acceso total: finanzas, CRM, configuracion, auditoria y gestion de todos los usuarios.',
  PARTNER: 'Ve finanzas y reparticion societaria, sin acceso a configuracion ni auditoria.',
  COACH: 'Gestiona sus clases, alumnos y asistencia; ve su nomina estimada.',
  STUDENT: 'Ve su membresia, asistencia y puede calificar sus clases.',
}

const ROLE_ORDER: Role[] = ['SUPERADMIN', 'PARTNER', 'COACH', 'STUDENT']

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.35, delay: i * 0.08 } }),
}

// Carga los paquetes reales (publico, sin auth) intentando el backend primero;
// si no responde a tiempo, cae a datos de ejemplo. A diferencia de
// withDemoFallback (que solo informa el badge global de "Modo demo"), aqui
// necesitamos saber si el backend respondio de verdad para decidir si guardar
// cambios de verdad (PATCH/POST) o solo en vista previa local.
async function loadMembershipPlans(): Promise<{ plans: DemoMembershipPlan[]; isReal: boolean }> {
  // Modo real: nunca se cae a paquetes de ejemplo (el dueño creeria que edita precios de verdad).
  if (!DEMO_MODE) return { plans: await api.get<DemoMembershipPlan[]>('/membership-plans'), isReal: true }
  try {
    const plans = await Promise.race([
      api.get<DemoMembershipPlan[]>('/membership-plans'),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500)),
    ])
    return { plans, isReal: true }
  } catch {
    return { plans: DEMO_MEMBERSHIP_PLANS, isReal: false }
  }
}

interface PlanFormState {
  name: string
  price: string
  /** Vacio = ilimitado. */
  classesIncluded: string
  durationDays: string
}

const EMPTY_PLAN_FORM: PlanFormState = { name: '', price: '', classesIncluded: '', durationDays: '30' }

export default function SettingsPage() {
  const { showToast } = useToast()

  // Color de marca: estado local solo para reflejar el valor del input; el
  // cambio real en pantalla ocurre al setear la variable CSS en document.documentElement
  // (mismo patron que main.tsx usa al arrancar), por eso toda la app reacciona en vivo.
  const [primaryColor, setPrimaryColor] = useState(gymConfig.brandPrimaryColor)
  const [navyColor, setNavyColor] = useState(gymConfig.brandNavyColor)
  const [workspaceBg, setWorkspaceBg] = useState(gymConfig.workspaceBackgroundColor)

  function applyPrimaryColor(color: string) {
    setPrimaryColor(color)
    document.documentElement.style.setProperty('--brand-primary', color)
  }

  function applyNavyColor(color: string) {
    setNavyColor(color)
    document.documentElement.style.setProperty('--brand-navy', color)
  }

  function applyWorkspaceBg(color: string) {
    setWorkspaceBg(color)
    document.documentElement.style.setProperty('--bg-light-workspace', color)
  }

  function resetColors() {
    applyPrimaryColor(gymConfig.brandPrimaryColor)
    applyNavyColor(gymConfig.brandNavyColor)
    applyWorkspaceBg(gymConfig.workspaceBackgroundColor)
    showToast('Colores restablecidos a los valores originales', 'info')
  }

  // Presets rapidos de fondo del panel -- el blanco plano original se sentia
  // generico/desconectado de la marca; estos tienen todos tinte navy/azul en
  // distinta intensidad, manteniendo buen contraste con texto oscuro.
  const WORKSPACE_BG_PRESETS: { label: string; value: string }[] = [
    { label: 'Azul suave', value: '#EEF2FB' },
    { label: 'Azul marcado', value: '#E2E9FA' },
    { label: 'Gris neutro', value: '#F8FAFC' },
    { label: 'Calido', value: '#FAF7F2' },
  ]

  // Formulario de informacion del gimnasio: solo vista previa, no persiste.
  const [gymName, setGymName] = useState(gymConfig.gymName)
  const [tagline, setTagline] = useState(gymConfig.tagline)
  const [address, setAddress] = useState(gymConfig.address)
  const [instagramUrl, setInstagramUrl] = useState(gymConfig.instagramUrl)
  const [whatsappUrl, setWhatsappUrl] = useState(gymConfig.whatsappUrl)

  function saveGymInfo() {
    showToast('Cambios guardados (vista previa) — en produccion se enviarian al backend', 'success')
  }

  // Paquetes y mensualidades: unica seccion que SI puede escribir de verdad al
  // backend (PATCH/POST), porque el pedido explicito del dueño es que solo el
  // SUPERADMIN pueda modificar los paquetes -- y esta pagina ya esta detras de
  // Protected roles={['SUPERADMIN']} en el router.
  const [plans, setPlans] = useState<DemoMembershipPlan[] | null>(null)
  const [isRealBackend, setIsRealBackend] = useState(false)
  const [editingPlan, setEditingPlan] = useState<DemoMembershipPlan | null>(null)
  const [editForm, setEditForm] = useState<PlanFormState>(EMPTY_PLAN_FORM)
  const [creatingPlan, setCreatingPlan] = useState(false)
  const [createForm, setCreateForm] = useState<PlanFormState>(EMPTY_PLAN_FORM)
  const [savingPlan, setSavingPlan] = useState(false)

  const [plansError, setPlansError] = useState<Error | null>(null)
  const [plansAttempt, setPlansAttempt] = useState(0)

  useEffect(() => {
    let stale = false
    setPlansError(null)
    loadMembershipPlans()
      .then(({ plans, isReal }) => {
        if (stale) return
        setPlans(plans)
        setIsRealBackend(isReal)
      })
      .catch((err: unknown) => {
        if (!stale) setPlansError(err instanceof Error ? err : new Error(String(err)))
      })
    return () => {
      stale = true
    }
  }, [plansAttempt])

  function openEditPlan(plan: DemoMembershipPlan) {
    setEditingPlan(plan)
    setEditForm({
      name: plan.name,
      price: String(plan.price_cents / 100),
      classesIncluded: plan.classes_included == null ? '' : String(plan.classes_included),
      durationDays: String(plan.duration_days),
    })
  }

  async function saveEditedPlan() {
    if (!editingPlan) return
    const newClassesIncluded = editForm.classesIncluded.trim() === '' ? null : Number(editForm.classesIncluded)
    const patch: Record<string, unknown> = {}
    if (editForm.name.trim() !== editingPlan.name) patch.name = editForm.name.trim()
    const newPriceCents = Math.round(Number(editForm.price) * 100)
    if (newPriceCents !== editingPlan.price_cents) patch.price_cents = newPriceCents
    if (newClassesIncluded !== editingPlan.classes_included) patch.classes_included = newClassesIncluded
    const newDuration = Number(editForm.durationDays)
    if (newDuration !== editingPlan.duration_days) patch.duration_days = newDuration

    const updated: DemoMembershipPlan = {
      ...editingPlan,
      name: editForm.name.trim(),
      price_cents: newPriceCents,
      classes_included: newClassesIncluded,
      duration_days: newDuration,
    }

    setSavingPlan(true)
    try {
      if (isRealBackend && Object.keys(patch).length > 0) {
        const saved = await api.patch<DemoMembershipPlan>(`/membership-plans/${editingPlan.id}`, patch)
        setPlans((prev) => prev?.map((p) => (p.id === saved.id ? saved : p)) ?? prev)
      } else {
        setPlans((prev) => prev?.map((p) => (p.id === editingPlan.id ? updated : p)) ?? prev)
      }
      showToast(
        isRealBackend ? 'Paquete actualizado' : 'Paquete actualizado (vista previa) — sin backend conectado',
        'success',
      )
      setEditingPlan(null)
    } catch (err) {
      showToast(err instanceof ApiError ? 'No se pudo actualizar el paquete' : 'No se pudo conectar con el servidor', 'error')
    } finally {
      setSavingPlan(false)
    }
  }

  async function createPlan() {
    const classesIncluded = createForm.classesIncluded.trim() === '' ? null : Number(createForm.classesIncluded)
    const body = {
      name: createForm.name.trim(),
      price_cents: Math.round(Number(createForm.price) * 100),
      classes_included: classesIncluded,
      duration_days: Number(createForm.durationDays),
    }

    if (!body.name || !body.price_cents) {
      showToast('Completa nombre y precio del paquete', 'error')
      return
    }

    setSavingPlan(true)
    try {
      if (isRealBackend) {
        const created = await api.post<DemoMembershipPlan>('/membership-plans', body)
        setPlans((prev) => [...(prev ?? []), created])
      } else {
        const localPlan: DemoMembershipPlan = { id: `local-${Date.now()}`, is_active: true, ...body }
        setPlans((prev) => [...(prev ?? []), localPlan])
      }
      showToast(
        isRealBackend ? 'Paquete creado' : 'Paquete creado (vista previa) — sin backend conectado',
        'success',
      )
      setCreatingPlan(false)
      setCreateForm(EMPTY_PLAN_FORM)
    } catch (err) {
      showToast(err instanceof ApiError ? 'No se pudo crear el paquete' : 'No se pudo conectar con el servidor', 'error')
    } finally {
      setSavingPlan(false)
    }
  }

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Configuracion</h1>

      <div className="grid max-w-3xl gap-6">
        {/* Marca ------------------------------------------------------- */}
        <motion.div custom={0} initial="hidden" animate="visible" variants={fadeUp}>
          <Card>
            <div className="mb-4 flex items-center gap-3">
              <IconChip icon={Palette} color="purple" />
              <div>
                <p className="font-semibold text-slate-900">Marca</p>
                <p className="text-xs text-slate-500">Personaliza el color de marca del gimnasio</p>
              </div>
            </div>

            <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              Los cambios se ven al instante en toda la aplicacion (sidebar, botones, acentos) — en produccion se
              guardarian para el gimnasio. Ideal para configurar un gimnasio nuevo en minutos (whitelabel).
            </p>

            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Color primario</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => applyPrimaryColor(e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200"
                    aria-label="Color primario de marca"
                  />
                  <span className="font-mono text-sm uppercase text-slate-600">{primaryColor}</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Color navy</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={navyColor}
                    onChange={(e) => applyNavyColor(e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200"
                    aria-label="Color navy de marca"
                  />
                  <span className="font-mono text-sm uppercase text-slate-600">{navyColor}</span>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-slate-700">Fondo del panel</label>
              <p className="mb-2 text-xs text-slate-500">
                El fondo detras de las tarjetas/tablas de toda la aplicacion -- elige uno con el tinte de marca en
                vez del blanco plano por defecto.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {WORKSPACE_BG_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => applyWorkspaceBg(preset.value)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      workspaceBg.toLowerCase() === preset.value.toLowerCase()
                        ? 'border-[var(--brand-primary)] text-slate-900'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="h-4 w-4 flex-shrink-0 rounded-full border border-slate-300"
                      style={{ backgroundColor: preset.value }}
                    />
                    {preset.label}
                  </button>
                ))}
                <input
                  type="color"
                  value={workspaceBg}
                  onChange={(e) => applyWorkspaceBg(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200"
                  aria-label="Color de fondo personalizado"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={resetColors}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw strokeWidth={1.75} size={14} />
              Restablecer color original
            </button>
          </Card>
        </motion.div>

        {/* Informacion del gimnasio ------------------------------------ */}
        <motion.div custom={1} initial="hidden" animate="visible" variants={fadeUp}>
          <Card>
            <div className="mb-4 flex items-center gap-3">
              <IconChip icon={Building2} color="blue" />
              <div>
                <p className="font-semibold text-slate-900">Informacion del gimnasio</p>
                <p className="text-xs text-slate-500">Datos generales mostrados en la app</p>
              </div>
            </div>

            <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              Vista previa: estos campos no se guardan en un backend todavia, pero muestran como se veria la
              pantalla de configuracion de un tenant real.
            </p>

            <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Nombre del gimnasio</label>
                <input value={gymName} onChange={(e) => setGymName(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tagline</label>
                <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Direccion</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Instagram</label>
                <input value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">WhatsApp</label>
                <input value={whatsappUrl} onChange={(e) => setWhatsappUrl(e.target.value)} className="input" />
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={saveGymInfo}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <Save strokeWidth={1.75} size={14} />
              Guardar cambios
            </motion.button>
          </Card>
        </motion.div>

        {/* Roles y accesos ----------------------------------------------- */}
        <motion.div custom={2} initial="hidden" animate="visible" variants={fadeUp}>
          <Card>
            <div className="mb-4 flex items-center gap-3">
              <IconChip icon={ShieldCheck} color="navy" />
              <div>
                <p className="font-semibold text-slate-900">Roles y accesos</p>
                <p className="text-xs text-slate-500">Que puede hacer cada rol del sistema</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {ROLE_ORDER.map((role) => (
                <div key={role} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4">
                  <p className="w-40 flex-shrink-0 text-sm font-semibold text-slate-900">{ROLE_LABEL_ES[role]}</p>
                  <p className="text-sm text-slate-500">{ROLE_DESCRIPTION_ES[role]}</p>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        {/* Paquetes y mensualidades --------------------------------------
            Unica seccion de esta pagina que escribe de verdad al backend
            (PATCH/POST /membership-plans) cuando hay conexion real -- el
            dueño pidio explicitamente que solo el SUPERADMIN pueda tocar los
            paquetes, y esta pagina ya esta protegida para ese rol. */}
        <motion.div custom={3} initial="hidden" animate="visible" variants={fadeUp}>
          <Card>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IconChip icon={Ticket} color="green" />
                <div>
                  <p className="font-semibold text-slate-900">Paquetes y mensualidades</p>
                  <p className="text-xs text-slate-500">Planes que ven los prospectos al inscribirse</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCreateForm(EMPTY_PLAN_FORM)
                  setCreatingPlan(true)
                }}
                className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                <Plus strokeWidth={1.75} size={14} />
                Crear paquete nuevo
              </button>
            </div>

            {!isRealBackend && plans !== null && (
              <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
                No se pudo conectar con el backend: mostrando paquetes de ejemplo. Los cambios que hagas aqui solo se
                guardan en esta pantalla (vista previa).
              </p>
            )}

            {plansError && plans === null ? (
              <LoadError what="los paquetes" error={plansError} onRetry={() => setPlansAttempt((n) => n + 1)} />
            ) : plans === null ? (
              <p className="text-sm text-slate-400">Cargando paquetes...</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {plans.map((plan) => (
                  <div key={plan.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        {plan.name}
                        {!plan.is_active && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                            Inactivo
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatPlanPriceCOP(plan.price_cents)} · {plan.classes_included == null ? 'Ilimitado' : `${plan.classes_included} clases`} ·
                        cada {plan.duration_days} dias
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditPlan(plan)}
                      className="flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <Pencil strokeWidth={1.75} size={12} />
                      Editar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Modal de edicion de un paquete existente */}
      <Modal open={editingPlan !== null} onClose={() => setEditingPlan(null)} title="Editar paquete">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Nombre</label>
            <input
              value={editForm.name}
              onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Precio (COP)</label>
            <input
              type="number"
              value={editForm.price}
              onChange={(e) => setEditForm((prev) => ({ ...prev, price: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Clases incluidas</label>
            <input
              type="number"
              placeholder="Vacio = ilimitado"
              value={editForm.classesIncluded}
              onChange={(e) => setEditForm((prev) => ({ ...prev, classesIncluded: e.target.value }))}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Duracion (dias)</label>
            <input
              type="number"
              value={editForm.durationDays}
              onChange={(e) => setEditForm((prev) => ({ ...prev, durationDays: e.target.value }))}
              className="input"
            />
          </div>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={savingPlan}
          onClick={saveEditedPlan}
          className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Save strokeWidth={1.75} size={14} />
          {savingPlan ? 'Guardando...' : 'Guardar cambios'}
        </motion.button>
      </Modal>

      {/* Modal de creacion de un paquete nuevo */}
      <Modal open={creatingPlan} onClose={() => setCreatingPlan(false)} title="Crear paquete nuevo">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Nombre</label>
            <input
              value={createForm.name}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Precio (COP)</label>
            <input
              type="number"
              value={createForm.price}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, price: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Clases incluidas</label>
            <input
              type="number"
              placeholder="Vacio = ilimitado"
              value={createForm.classesIncluded}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, classesIncluded: e.target.value }))}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Duracion (dias)</label>
            <input
              type="number"
              value={createForm.durationDays}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, durationDays: e.target.value }))}
              className="input"
            />
          </div>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={savingPlan}
          onClick={createPlan}
          className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Plus strokeWidth={1.75} size={14} />
          {savingPlan ? 'Creando...' : 'Crear paquete'}
        </motion.button>
      </Modal>
    </div>
  )
}
