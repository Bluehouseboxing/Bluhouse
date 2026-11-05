import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  CalendarCheck,
  Check,
  MapPin,
  MessageCircleWarning,
  Handshake,
  Wallet,
  QrCode,
  MessageCircle,
  ShieldAlert,
  X,
  Server,
  Cloud,
  Rocket,
  Instagram,
  Calculator,
  PiggyBank,
} from 'lucide-react'
import BhbLogo from '../components/ui/BhbLogo'
import IconChip from '../components/ui/IconChip'
import gymConfig from '../config/gym.config'

const fadeInView = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
}

function staggerDelay(index: number) {
  return { transition: { duration: 0.5, delay: index * 0.08 } }
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------
function LandingHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[var(--brand-navy)]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <BhbLogo variant="white" size={32} />
          <span className="text-sm font-semibold text-white sm:text-base">{gymConfig.gymName}</span>
        </div>
        <Link
          to="/login"
          className="rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Entrar
        </Link>
      </div>
    </header>
  )
}

// ---------------------------------------------------------------------------
// Hero + mockup de dashboard (construido con divs, sin capturas reales)
// ---------------------------------------------------------------------------
function DashboardMockup() {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/5">
      {/* Barra de titulo falsa */}
      <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <span className="ml-3 truncate text-[11px] text-slate-400">app.bluehouseboxing.com/dashboard</span>
      </div>

      <div className="flex">
        {/* Sidebar simplificada */}
        <div className="hidden w-32 flex-shrink-0 bg-[var(--bg-dark-sidebar)] p-3 sm:block">
          <div className="mb-4 flex items-center gap-1.5">
            <BhbLogo variant="white" size={16} />
            <span className="text-[9px] font-semibold text-white">BHB</span>
          </div>
          {['Dashboard', 'Clases', 'CRM', 'Finanzas', 'Eventos'].map((item, i) => (
            <div
              key={item}
              className={`mb-1.5 rounded px-2 py-1.5 text-[9px] ${
                i === 0 ? 'bg-white/10 text-white' : 'text-slate-500'
              }`}
            >
              {item}
            </div>
          ))}
        </div>

        {/* Contenido */}
        <div className="flex-1 bg-[var(--bg-light-workspace)] p-4">
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Alumnos activos', value: '128', color: 'var(--brand-primary)' },
              { label: 'Clases hoy', value: '6', color: 'var(--risk-green)' },
              { label: 'Ingresos del mes', value: '$12,8M', color: 'var(--risk-green)' },
              { label: 'Leads nuevos', value: '5', color: 'var(--brand-primary)' },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-lg bg-white p-2 shadow-sm" style={{ borderTop: `3px solid ${kpi.color}` }}>
                <p className="truncate text-[7px] font-medium uppercase text-slate-400">{kpi.label}</p>
                <p className="text-sm font-bold text-slate-900">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 rounded-lg bg-white p-2.5 shadow-sm">
              <p className="mb-2 text-[8px] font-medium text-slate-600">Ingresos de la semana</p>
              <div className="flex h-14 items-end gap-1">
                {[40, 55, 35, 65, 70, 90, 60].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-sm bg-[var(--brand-primary)]"
                    style={{ height: `${h}%`, opacity: i === 6 ? 1 : 0.5 }}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-lg bg-white p-2.5 shadow-sm">
              <p className="mb-2 text-[8px] font-medium text-slate-600">Semaforo</p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[7px] text-emerald-600">Al dia</span>
                  <span className="text-[8px] font-semibold text-slate-700">13</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[7px] text-amber-600">En riesgo</span>
                  <span className="text-[8px] font-semibold text-slate-700">4</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[7px] text-red-600">Alerta</span>
                  <span className="text-[8px] font-semibold text-slate-700">3</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-[var(--brand-navy)] pb-20 pt-32 text-white sm:pt-40">
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background:
            'radial-gradient(circle at 15% 20%, var(--brand-primary) 0%, transparent 45%), radial-gradient(circle at 85% 70%, var(--risk-red) 0%, transparent 35%)',
        }}
      />
      {/* Textura de puntos + blobs decorativos: dan profundidad al hero sin
          imagenes externas, muy baja opacidad para no competir con el texto. */}
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.07]" />
      <div className="hero-blob pointer-events-none absolute -right-24 -top-24 h-72 w-72 bg-[var(--brand-primary)] opacity-20" />
      <div className="hero-blob pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 bg-[var(--risk-red)] opacity-10" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-[var(--brand-primary)]">
            Propuesta para Blue House Boxing
          </span>
          <h1 className="mb-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            El sistema operativo de tu gimnasio de boxeo
          </h1>
          <p className="mb-8 max-w-lg text-base text-slate-300">
            Reemplaza las hojas de Excel, los cuadernos de asistencia y los mensajes sueltos de WhatsApp por un solo
            sistema: reservas, CRM de nuevos prospectos, nomina de entrenadores, taquilla de eventos y un bot de
            WhatsApp que atiende solo. Todo en una sola pantalla, hecho a la medida de Blue House.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
            >
              Ver demo en vivo
              <ArrowRight strokeWidth={1.75} size={16} />
            </Link>
            <button
              type="button"
              className="rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Agendar presentacion
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <DashboardMockup />
        </motion.div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Problema -> Solucion
// ---------------------------------------------------------------------------
const PROBLEM_SOLUTION = [
  {
    before: 'Asistencia y pagos en cuadernos y hojas de Excel sueltas',
    after: 'Reservas, check-in y comprobantes de pago en un solo sistema',
  },
  {
    before: 'Mensajes de cobro y recordatorios escritos uno por uno en WhatsApp',
    after: 'Bot de WhatsApp que cobra, recuerda y responde solo, 24/7',
  },
  {
    before: 'CrossHero u otras plataformas genericas, caras y limitadas para boxeo',
    after: 'ERP hecho a la medida: cupos de sacos, nomina por clase, eventos con boletas',
  },
  {
    before: 'Nadie detecta a tiempo qué alumno esta por irse del gimnasio',
    after: 'Semaforo de riesgo de deserción, visible para dueños y entrenadores',
  },
]

function ProblemSolution() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">De la improvisacion al control total</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            Lo que hoy se maneja a mano, disperso en varias herramientas, pasa a vivir en un solo lugar.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEM_SOLUTION.map((item, index) => (
            <motion.div
              key={item.before}
              {...fadeInView}
              {...staggerDelay(index)}
              className="rounded-2xl border border-slate-100 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="mb-3 flex items-start gap-2 text-slate-400">
                <X strokeWidth={1.75} size={16} className="mt-0.5 flex-shrink-0 text-[var(--risk-red)]" />
                <p className="text-xs leading-relaxed">{item.before}</p>
              </div>
              <div className="flex items-start gap-2 text-slate-700">
                <Check strokeWidth={1.75} size={16} className="mt-0.5 flex-shrink-0 text-[var(--risk-green)]" />
                <p className="text-xs font-medium leading-relaxed">{item.after}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Grid de 6 features (modulos reales del sistema)
// ---------------------------------------------------------------------------
const FEATURES: { icon: typeof Handshake; title: string; description: string; chipColor: 'blue' | 'green' | 'purple' | 'teal' | 'amber' | 'red' }[] = [
  {
    icon: Handshake,
    title: 'CRM y cotizador',
    description: 'Tablero de leads por canal (Instagram, WhatsApp, referidos) desde el primer contacto hasta la venta.',
    chipColor: 'blue',
  },
  {
    icon: CalendarCheck,
    title: 'Reservas y lista de espera',
    description: 'Cupos de sacos y clases por cabeza, con lista de espera automática cuando se llena el horario.',
    chipColor: 'green',
  },
  {
    icon: QrCode,
    title: 'Taquilla de eventos con QR',
    description: 'Venta de boletas para veladas y copas, con QR antifraude para validar el ingreso en la puerta.',
    chipColor: 'purple',
  },
  {
    icon: MessageCircle,
    title: 'Bot de WhatsApp propio',
    description: 'Cobros, recordatorios y respuestas automáticas sin pagar la API oficial de Meta por conversación.',
    chipColor: 'teal',
  },
  {
    icon: Wallet,
    title: 'ERP financiero y nomina',
    description: 'Ingresos, gastos, reparto entre socios y nomina de entrenadores calculada clase por clase.',
    chipColor: 'amber',
  },
  {
    icon: ShieldAlert,
    title: 'Semaforo de riesgo',
    description: 'Alerta en verde, amarillo y rojo de qué alumnos estan cerca de dejar de entrenar, antes de que pase.',
    chipColor: 'red',
  },
]

function Features() {
  return (
    <section className="bg-[var(--bg-light-workspace)] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Un modulo para cada parte del negocio</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            No es un software generico: cada pantalla esta pensada para el dia a dia de una academia de boxeo.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, chipColor }, index) => (
            <motion.div
              key={title}
              {...fadeInView}
              {...staggerDelay(index)}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <IconChip icon={Icon} color={chipColor} size="md" className="mb-4" />
              <h3 className="mb-1.5 text-base font-semibold text-slate-900">{title}</h3>
              <p className="text-sm leading-relaxed text-slate-500">{description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Arquitectura ultra-low-cost (argumento de venta)
// ---------------------------------------------------------------------------
const COST_CARDS = [
  {
    icon: Rocket,
    value: '$0 USD',
    label: 'Frontend en Vercel',
    description: 'La interfaz que ves ahora corre gratis en el plan hobby de Vercel, con HTTPS y CDN global.',
  },
  {
    icon: Server,
    value: '~$5 USD/mes',
    label: 'Backend + base de datos + WhatsApp',
    description: 'Un solo servicio en Railway corre el API, la base de datos y la conexión de WhatsApp.',
  },
  {
    icon: Cloud,
    value: '$0 por conversación',
    label: 'Sin API paga de Meta',
    description: 'El bot usa una sesión de WhatsApp propia, sin las tarifas por conversación de la API oficial.',
  },
]

function LowCostArchitecture() {
  return (
    <section className="bg-[var(--brand-navy)] py-20 text-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold">Una operación barata de mantener</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-300">
            Nada de licencias por usuario ni contratos anuales como en plataformas internacionales tipo CrossHero: la
            infraestructura completa cuesta una fracción de una sola mensualidad de alumno.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {COST_CARDS.map(({ icon: Icon, value, label, description }, index) => (
            <motion.div
              key={label}
              {...fadeInView}
              {...staggerDelay(index)}
              className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10"
            >
              <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <Icon strokeWidth={1.75} size={20} className="text-[var(--brand-primary)]" />
              </span>
              <p className="mb-1 text-2xl font-bold">{value}</p>
              <p className="mb-2 text-sm font-medium text-slate-200">{label}</p>
              <p className="text-xs leading-relaxed text-slate-400">{description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Calculadora de ahorro (proyeccion en vivo segun el numero de alumnos)
// ---------------------------------------------------------------------------

// Constantes de referencia, documentadas para que sean faciles de ajustar:
// tarifa tipica de plataformas SaaS internacionales (ej. CrossHero) por
// alumno activo al mes, en un rango de USD 3-5. Se usa el punto medio.
const SAAS_USD_PER_STUDENT = 4
// Tasa de cambio fija de ejemplo (COP por USD), solo para ilustrar el orden
// de magnitud del ahorro; no refleja la TRM del dia.
const USD_TO_COP = 4000
// Costo real de Blue House ERP: Vercel gratis + Railway fijo, sin importar
// cuantos alumnos tenga el gimnasio (no escala por alumno).
const BHB_VERCEL_USD = 0
const BHB_RAILWAY_USD = 5
const BHB_MONTHLY_USD = BHB_VERCEL_USD + BHB_RAILWAY_USD

const MIN_STUDENTS = 20
const MAX_STUDENTS = 500
const DEFAULT_STUDENTS = 120

function formatCOP(value: number) {
  return value.toLocaleString('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  })
}

function SavingsCalculator() {
  const [students, setStudents] = useState(DEFAULT_STUDENTS)

  const { saasMonthlyCOP, bhbMonthlyCOP, savingsMonthlyCOP, savingsYearlyCOP } = useMemo(() => {
    const saasMonthlyUSD = students * SAAS_USD_PER_STUDENT
    const savingsMonthlyUSD = saasMonthlyUSD - BHB_MONTHLY_USD
    return {
      saasMonthlyCOP: saasMonthlyUSD * USD_TO_COP,
      bhbMonthlyCOP: BHB_MONTHLY_USD * USD_TO_COP,
      savingsMonthlyCOP: savingsMonthlyUSD * USD_TO_COP,
      savingsYearlyCOP: savingsMonthlyUSD * USD_TO_COP * 12,
    }
  }, [students])

  return (
    <section className="bg-[var(--bg-light-workspace)] py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <IconChip icon={Calculator} color="blue" size="lg" className="mx-auto mb-4" />
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Calculadora de ahorro</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            Mueve el control con el numero de alumnos activos de Blue House y mira cuanto te ahorras al mes frente a
            una plataforma SaaS internacional tipica.
          </p>
        </motion.div>

        <motion.div {...fadeInView} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <label htmlFor="students-range" className="text-sm font-medium text-slate-700">
                Alumnos activos en el gimnasio
              </label>
              <span className="rounded-full bg-[var(--brand-primary)]/10 px-3 py-1 text-sm font-semibold text-[var(--brand-primary)]">
                {students}
              </span>
            </div>
            <input
              id="students-range"
              type="range"
              min={MIN_STUDENTS}
              max={MAX_STUDENTS}
              step={5}
              value={students}
              onChange={(event) => setStudents(Number(event.target.value))}
              className="w-full accent-[var(--brand-primary)]"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-400">
              <span>{MIN_STUDENTS} alumnos</span>
              <span>{MAX_STUDENTS} alumnos</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-5">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                Plataforma SaaS internacional (estimado)
              </p>
              <p className="text-2xl font-bold text-slate-700">{formatCOP(saasMonthlyCOP)}</p>
              <p className="text-xs text-slate-400">por mes, a ~${SAAS_USD_PER_STUDENT} USD por alumno activo</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-5">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">Blue House ERP</p>
              <p className="text-2xl font-bold text-slate-700">{formatCOP(bhbMonthlyCOP)}</p>
              <p className="text-xs text-slate-400">por mes, fijo, sin importar cuantos alumnos tengas</p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-[var(--brand-navy)] p-6 text-center text-white sm:p-8">
            <div className="mb-3 flex items-center justify-center gap-2">
              <PiggyBank strokeWidth={1.75} size={20} className="text-[var(--brand-primary)]" />
              <p className="text-sm font-medium text-slate-300">Tu ahorro estimado</p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`monthly-${savingsMonthlyCOP}`}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="text-3xl font-bold text-white sm:text-4xl"
                  >
                    {formatCOP(savingsMonthlyCOP)}
                  </motion.p>
                </AnimatePresence>
                <p className="mt-1 text-xs text-slate-300">al mes</p>
              </div>
              <div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`yearly-${savingsYearlyCOP}`}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="text-3xl font-bold text-white sm:text-4xl"
                  >
                    {formatCOP(savingsYearlyCOP)}
                  </motion.p>
                </AnimatePresence>
                <p className="mt-1 text-xs text-slate-300">al año</p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">
            * Las cifras de la plataforma SaaS internacional son estimadas y referenciales, usadas solo para ilustrar
            el orden de magnitud del ahorro. La tasa de cambio usada (1 USD = {formatCOP(USD_TO_COP)}) y la tarifa por
            alumno son ejemplos, no precios verificados de un competidor especifico.
          </p>
        </motion.div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// CTA final + footer
// ---------------------------------------------------------------------------
function FinalCta() {
  return (
    <section className="bg-white py-20">
      <motion.div {...fadeInView} className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <IconChip icon={MessageCircleWarning} color="blue" size="lg" className="mx-auto mb-4" />
        <h2 className="mb-3 text-3xl font-bold text-slate-900">¿Listo para ver tu gimnasio funcionando aquí?</h2>
        <p className="mb-8 text-sm text-slate-500">
          Entra a la demo con datos de ejemplo y recorre el sistema con cualquiera de los roles: dueño, entrenador o
          alumno.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
        >
          Ver demo en vivo
          <ArrowRight strokeWidth={1.75} size={16} />
        </Link>
      </motion.div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-[var(--bg-dark-sidebar)] py-10 text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:text-left sm:px-6">
        <div className="flex items-center gap-2.5">
          <BhbLogo variant="white" size={28} />
          <span className="text-sm font-semibold text-white">{gymConfig.gymName}</span>
        </div>
        <p className="flex items-center gap-1.5 text-xs">
          <MapPin strokeWidth={1.75} size={13} />
          {gymConfig.address}
        </p>
        <a
          href={gymConfig.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 text-xs transition-colors hover:text-white"
        >
          <Instagram strokeWidth={1.75} size={13} />
          {gymConfig.instagramHandle}
        </a>
      </div>
    </footer>
  )
}

export default function LandingPage() {
  return (
    <div className="bg-white">
      <LandingHeader />
      <Hero />
      <ProblemSolution />
      <Features />
      <LowCostArchitecture />
      <SavingsCalculator />
      <FinalCta />
      <Footer />
    </div>
  )
}
