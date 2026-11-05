import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Instagram,
  MapPin,
  MessageCircle,
  Quote,
  ShieldCheck,
  Ticket,
} from 'lucide-react'
import BhbLogo from '../components/ui/BhbLogo'
import IconChip from '../components/ui/IconChip'
import Avatar from '../components/ui/Avatar'
import gymConfig from '../config/gym.config'
import { api } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import { DEMO_COACHES, DEMO_EVENTS, DEMO_MEMBERSHIP_PLANS, formatPlanPriceCOP, type DemoMembershipPlan } from '../lib/demoData'

// ---------------------------------------------------------------------------
// Pagina publica de captacion de clientes del GIMNASIO (distinta de LandingPage,
// que le vende el software al dueño). Esta es marketing dirigido a la gente
// que quiere empezar a entrenar boxeo: horarios, precios, coaches, testimonios,
// eventos y ubicacion, terminando en el formulario real de /registro.
// ---------------------------------------------------------------------------

const fadeInView = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
}

function staggerDelay(index: number) {
  return { transition: { duration: 0.5, delay: index * 0.08 } }
}

const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gymConfig.address)}`

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------
function GymHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[var(--brand-navy)]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <BhbLogo variant="white" size={32} />
          <span className="text-sm font-semibold text-white sm:text-base">{gymConfig.gymName}</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={gymConfig.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-lg border border-white/20 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 sm:flex"
          >
            <MessageCircle strokeWidth={1.75} size={15} />
            WhatsApp
          </a>
          <Link
            to="/registro"
            className="rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Inscríbete
          </Link>
        </div>
      </div>
    </header>
  )
}

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------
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
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.07]" />
      <div className="hero-blob pointer-events-none absolute -right-20 -top-20 h-72 w-72 bg-[var(--brand-primary)] opacity-20" />
      <div className="hero-blob pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 bg-[var(--risk-red)] opacity-10" />
      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--brand-primary)]">
            {gymConfig.tagline}
          </span>
          <h1 className="mb-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Entrena boxeo como un profesional, en el corazón de Engativá
          </h1>
          <p className="mx-auto mb-8 max-w-xl text-base text-slate-300">
            Clases de boxeo para todos los niveles, acondicionamiento físico y entrenadores que sí conocen el deporte.
            Primera clase de prueba, totalmente gratis.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/registro"
              className="flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
            >
              Agenda tu clase de prueba gratis
              <ArrowRight strokeWidth={1.75} size={16} />
            </Link>
            <a
              href={gymConfig.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <MessageCircle strokeWidth={1.75} size={16} />
              Escríbenos por WhatsApp
            </a>
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-sm text-slate-400">
            <MapPin strokeWidth={1.75} size={14} />
            {gymConfig.address}
          </p>
        </motion.div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Horarios (coherentes con DEMO_CLASSES de demoData.ts, agrupados por tipo
// de clase en formato semanal recurrente para que el visitante entienda la
// oferta sin necesitar fechas exactas)
// ---------------------------------------------------------------------------
interface ScheduleRow {
  name: string
  days: string
  time: string
  level: string
}

const SCHEDULE: ScheduleRow[] = [
  { name: 'Boxeo Fundamentos', days: 'Lunes, miércoles y viernes', time: '6:00 a.m.', level: 'Principiantes' },
  { name: 'Boxeo para Principiantes', days: 'Martes y jueves', time: '7:00 a.m.', level: 'Principiantes' },
  { name: 'HIIT + Sacos', days: 'Martes y jueves', time: '6:00 a.m.', level: 'Todos los niveles' },
  { name: 'Boxeo Intermedio', days: 'Lunes y miércoles', time: '6:00 p.m.', level: 'Intermedio' },
  { name: 'Boxeo Femenino', days: 'Viernes', time: '10:00 a.m.', level: 'Todos los niveles' },
  { name: 'Acondicionamiento Físico', days: 'Jueves', time: '5:00 p.m.', level: 'Todos los niveles' },
  { name: 'Sparring Controlado', days: 'Sábados', time: '6:30 p.m.', level: 'Avanzado' },
  { name: 'Boxeo Competitivo', days: 'Miércoles', time: '7:00 p.m.', level: 'Avanzado' },
]

function Schedule() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Horarios de clase</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            Clases todos los días, mañana y noche, para que entrenes sin importar tu horario de trabajo o estudio.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SCHEDULE.map((row, index) => (
            <motion.div
              key={row.name}
              {...fadeInView}
              {...staggerDelay(index)}
              className="rounded-2xl border border-slate-100 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <IconChip icon={Calendar} color="blue" size="sm" className="mb-3" />
              <h3 className="mb-2 text-sm font-semibold text-slate-900">{row.name}</h3>
              <p className="mb-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar strokeWidth={1.75} size={13} />
                {row.days}
              </p>
              <p className="mb-3 text-xs text-slate-500">{row.time}</p>
              <span className="inline-block rounded-full bg-[var(--brand-primary)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--brand-primary)]">
                {row.level}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Planes y precios: ahora traidos del backend real (GET /api/v1/membership-plans,
// publico y sin auth) para que reflejen los paquetes que el dueño configura en
// /configuracion, con fallback a datos de ejemplo si el backend no responde.
// ---------------------------------------------------------------------------

async function fetchMembershipPlans(): Promise<DemoMembershipPlan[]> {
  return withDemoFallback(() => api.get<DemoMembershipPlan[]>('/membership-plans'), DEMO_MEMBERSHIP_PLANS)
}

function planClassesLabel(plan: DemoMembershipPlan): string {
  return plan.classes_included == null ? 'Clases ilimitadas' : `${plan.classes_included} clases`
}

function Pricing() {
  const [plans, setPlans] = useState<DemoMembershipPlan[] | null>(null)

  useEffect(() => {
    fetchMembershipPlans().then((all) => setPlans(all.filter((p) => p.is_active)))
  }, [])

  // El segundo plan (si hay 3 o mas) se resalta como "mas popular", igual que
  // antes con la Mensualidad Ilimitada -- una convencion visual, no un campo del backend.
  const highlightIndex = plans && plans.length >= 2 ? 1 : -1

  return (
    <section className="bg-[var(--bg-light-workspace)] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Planes y precios</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            Sin letra pequeña ni contratos forzosos. Elige el plan que se ajuste a tu ritmo.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {(plans ?? []).map((plan, index) => {
            const highlighted = index === highlightIndex
            return (
              <motion.div
                key={plan.id}
                {...fadeInView}
                {...staggerDelay(index)}
                className={`flex flex-col rounded-2xl p-6 shadow-sm ${
                  highlighted
                    ? 'bg-[var(--brand-navy)] text-white ring-2 ring-[var(--brand-primary)]'
                    : 'bg-white text-slate-900'
                }`}
              >
                {highlighted && (
                  <span className="mb-3 inline-block w-fit rounded-full bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
                    Más popular
                  </span>
                )}
                <h3 className="mb-1 text-lg font-semibold">{plan.name}</h3>
                <p className={`mb-4 text-sm ${highlighted ? 'text-slate-300' : 'text-slate-500'}`}>
                  {planClassesLabel(plan)}
                </p>
                <p className="mb-1 text-3xl font-bold">{formatPlanPriceCOP(plan.price_cents)}</p>
                <p className={`mb-5 text-xs ${highlighted ? 'text-slate-400' : 'text-slate-400'}`}>
                  cada {plan.duration_days} días
                </p>
                <Link
                  to={`/registro?plan=${plan.id}`}
                  className={`mt-auto flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
                    highlighted ? 'bg-[var(--brand-primary)] text-white' : 'bg-[var(--brand-navy)] text-white'
                  }`}
                >
                  Elegir este plan
                  <ArrowRight strokeWidth={1.75} size={14} />
                </Link>
              </motion.div>
            )
          })}
        </div>

        <motion.div
          {...fadeInView}
          className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-3 rounded-2xl border-2 border-[var(--risk-green)]/30 bg-white p-6 text-center shadow-sm sm:flex-row sm:text-left"
        >
          <IconChip icon={ShieldCheck} color="green" size="lg" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Garantía de primera semana</p>
            <p className="text-xs text-slate-500">
              Si después de tu primera semana entrenando con nosotros sientes que Blue House no es para ti, te
              devolvemos tu dinero. Sin letra pequeña.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Preguntas frecuentes (acordeon simple, resuelve objeciones comunes antes de
// que el visitante decida inscribirse -- igual que hacen los gimnasios
// competidores que revisamos). Un solo useState con el id abierto basta, sin
// necesidad de libreria de acordeon.
// ---------------------------------------------------------------------------
interface FaqItem {
  id: string
  question: string
  answer: string
}

const FAQS: FaqItem[] = [
  {
    id: 'experiencia',
    question: '¿Necesito experiencia previa para empezar?',
    answer:
      'Para nada. La mayoría de quienes llegan nunca han dado un golpe en su vida. Empiezas en Boxeo Fundamentos, a tu ritmo, y los profes se encargan de que no te sientas perdido.',
  },
  {
    id: 'forma-fisica',
    question: '¿Necesito estar en forma antes de entrenar?',
    answer:
      'Tampoco. El boxeo es justamente lo que te va a poner en forma. Las clases se adaptan a tu nivel y vas subiendo de intensidad a medida que tu cuerpo responde.',
  },
  {
    id: 'primera-clase',
    question: '¿Qué debo llevar a mi primera clase?',
    answer:
      'Ropa cómoda, tenis, una toalla y muchas ganas de sudar. Si ya tienes vendas y guantes, tráelos; si no, nosotros te prestamos lo necesario para tu clase de prueba gratis.',
  },
  {
    id: 'parqueadero',
    question: '¿Hay parqueadero?',
    answer:
      'Sí, hay zonas de parqueo cerca del gimnasio en Engativá. Si vienes en carro o moto, escríbenos por WhatsApp y te contamos la opción más cercana a la entrada.',
  },
  {
    id: 'congelar',
    question: '¿Puedo congelar mi membresía si viajo?',
    answer:
      'Claro. Si vas a estar fuera unos días o unas semanas, avísanos con anticipación y te congelamos el plan para que no pierdas clases ni plata.',
  },
  {
    id: 'ninos',
    question: '¿Los niños pueden entrenar igual que los adultos?',
    answer:
      'Los más pequeños tienen su propio espacio con Box Kids, los sábados, con ejercicios y dinámicas pensadas para su edad -- misma disciplina del boxeo, pero con un enfoque 100% seguro y divertido.',
  },
]

function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id)

  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Preguntas frecuentes</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            Las dudas que más nos preguntan antes de inscribirse. Si tienes otra, escríbenos por WhatsApp.
          </p>
        </motion.div>

        <div className="space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = openId === faq.id
            return (
              <motion.div
                key={faq.id}
                {...fadeInView}
                {...staggerDelay(index)}
                className="overflow-hidden rounded-2xl border border-slate-100 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-semibold text-slate-900">{faq.question}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex-shrink-0 text-slate-400"
                  >
                    <ChevronDown strokeWidth={1.75} size={18} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="px-5 pb-4 text-sm leading-relaxed text-slate-500">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Entrenadores (reutiliza DEMO_COACHES, ya definidos para los dashboards)
// ---------------------------------------------------------------------------
function Coaches() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Nuestros entrenadores</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            Gente que ha vivido el boxeo, no instructores genéricos de gimnasio.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {DEMO_COACHES.map((coach, index) => (
            <motion.div
              key={coach.id}
              {...fadeInView}
              {...staggerDelay(index)}
              className="flex flex-col items-center rounded-2xl border border-slate-100 p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <Avatar name={coach.full_name} size={64} className="mb-4" />
              <h3 className="mb-1 text-base font-semibold text-slate-900">{coach.full_name}</h3>
              <p className="mb-2 text-sm text-slate-500">{coach.specialty}</p>
              <p className="text-xs leading-relaxed text-slate-400">{coach.bio}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Testimonios (ficticios, con tono colombiano natural - marcados como ejemplo)
// ---------------------------------------------------------------------------
const TESTIMONIALS = [
  {
    name: 'Daniela H.',
    quote: 'Llevo 4 meses entrenando y ya no me canso subiendo escaleras. Los profes son muy pacientes con los que apenas empezamos.',
  },
  {
    name: 'Andrés F.',
    quote: 'Pensé que el boxeo era solo para gente "dura", pero desde el primer día me hicieron sentir bienvenido. Vale cada peso.',
  },
  {
    name: 'Valentina R.',
    quote: 'El horario de la mañana me queda perfecto antes de entrar a trabajar. Salgo del salón con otra energía todo el día.',
  },
  {
    name: 'Jorge B.',
    quote: 'Fui a mi primera clase de prueba sin saber nada y hoy ya participé en una velada del gimnasio. La vibra es muy buena.',
  },
]

function Testimonials() {
  return (
    <section className="bg-[var(--bg-light-workspace)] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-3 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Lo que dicen nuestros alumnos</h2>
        </motion.div>
        {/* Testimonios de ejemplo para esta demo del sitio; se reemplazan por citas reales de alumnos del gimnasio */}
        <p className="mb-10 text-center text-xs italic text-slate-400">* Testimonios de ejemplo</p>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              {...fadeInView}
              {...staggerDelay(index)}
              className="rounded-2xl bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <IconChip icon={Quote} color="navy" size="sm" className="mb-3" />
              <p className="mb-4 text-sm leading-relaxed text-slate-600">“{testimonial.quote}”</p>
              <p className="text-xs font-semibold text-slate-900">{testimonial.name}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Eventos proximos (reutiliza DEMO_EVENTS)
// ---------------------------------------------------------------------------
function UpcomingEvents() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div {...fadeInView} className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-slate-900">Veladas y eventos</h2>
          <p className="mx-auto max-w-xl text-sm text-slate-500">
            En Blue House no solo entrenamos: organizamos nuestras propias veladas de boxeo para que nuestros alumnos
            vivan la experiencia desde las graderías o el ring.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {DEMO_EVENTS.map((event, index) => (
            <motion.div
              key={event.id}
              {...fadeInView}
              {...staggerDelay(index)}
              className="rounded-2xl border border-slate-100 p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <IconChip icon={Ticket} color="purple" size="md" className="mb-3" />
              <h3 className="mb-1 text-base font-semibold text-slate-900">{event.name}</h3>
              <p className="mb-1 text-xs text-slate-500">
                {new Date(event.starts_at).toLocaleDateString('es-CO', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
              <p className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin strokeWidth={1.75} size={12} />
                {event.venue}
              </p>
              <a
                href={gymConfig.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand-primary)] hover:opacity-80"
              >
                Pregunta por boletas
                <ArrowRight strokeWidth={1.75} size={14} />
              </a>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Ubicacion (sin API de mapas: boton que abre Google Maps con la direccion)
// ---------------------------------------------------------------------------
function Location() {
  return (
    <section className="bg-[var(--bg-light-workspace)] py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <motion.div
          {...fadeInView}
          className="rounded-2xl bg-white p-8 text-center shadow-sm sm:p-10"
        >
          <IconChip icon={MapPin} color="blue" size="lg" className="mx-auto mb-4" />
          <h2 className="mb-2 text-2xl font-bold text-slate-900">¿Dónde queda Blue House Boxing?</h2>
          <p className="mb-6 text-sm text-slate-500">{gymConfig.address}</p>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-navy)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Cómo llegar
            <ArrowRight strokeWidth={1.75} size={16} />
          </a>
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
    <section className="bg-[var(--brand-navy)] py-20 text-white">
      <motion.div {...fadeInView} className="mx-auto max-w-2xl px-4 text-center sm:px-6">
        <h2 className="mb-3 text-3xl font-bold">Tu primera clase va por nuestra cuenta</h2>
        <p className="mb-8 text-sm text-slate-300">
          Ven, prueba una clase sin costo y decide si Blue House es para ti. No necesitas experiencia previa.
        </p>
        <Link
          to="/registro"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
        >
          Agenda tu clase de prueba gratis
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
        <div className="flex items-center gap-4">
          <a
            href={gymConfig.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs transition-colors hover:text-white"
          >
            <MessageCircle strokeWidth={1.75} size={13} />
            WhatsApp
          </a>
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
      </div>
    </footer>
  )
}

export default function GymLandingPage() {
  return (
    <div className="bg-white">
      <GymHeader />
      <Hero />
      <Schedule />
      <Pricing />
      <Coaches />
      <Testimonials />
      <UpcomingEvents />
      <FaqAccordion />
      <Location />
      <FinalCta />
      <Footer />
    </div>
  )
}
