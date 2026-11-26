import { useEffect, useRef, useState } from 'react'
import {
  Users,
  CalendarCheck,
  Wallet,
  UserPlus,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  Clock,
  Wallet as WalletIcon,
  Flame,
  Ticket,
  CalendarClock,
  Dumbbell,
  Star,
  MessageSquareQuote,
  PieChart,
  Percent,
  Info,
  LineChart,
  Trophy,
  ArrowUp,
  ArrowDown,
  Minus,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import IconChip, { type IconChipColor } from '../components/ui/IconChip'
import RiskBadge, { type RiskLevel } from '../components/ui/RiskBadge'
import Avatar from '../components/ui/Avatar'
import StarRating from '../components/ui/StarRating'
import Skeleton, { SkeletonCard, SkeletonRow } from '../components/ui/Skeleton'
import LoadError from '../components/ui/LoadError'
import NotConnected from '../components/ui/NotConnected'
import { useResource } from '../hooks/useResource'
import ClassRosterModal from '../components/class/ClassRosterModal'
import { api } from '../lib/api'
import { DEMO_MODE, withDemoFallback } from '../lib/demoMode'
import {
  DEMO_DASHBOARD,
  DEMO_CLASSES,
  DEMO_COACHES,
  DEMO_STUDENTS,
  DEMO_BOOKINGS,
  DEMO_EVENTS,
  DEMO_STUDENT_PROFILE,
  DEMO_CLASS_RATINGS,
  DEMO_FINANCE,
  DEMO_STUDENT_RANKING,
  LOW_RATING_THRESHOLD,
  averageRating,
  expiryLabel,
  type DemoDashboard,
  type DemoClass,
  type DemoStudent,
  type DemoStudentRankingEntry,
} from '../lib/demoData'
import { useAuth, type AuthUser } from '../hooks/useAuth'

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

async function fetchDashboardKpis(): Promise<DemoDashboard> {
  return withDemoFallback(() => api.get<DemoDashboard>('/dashboard/summary'), DEMO_DASHBOARD)
}

async function fetchCriticalStudents(): Promise<DemoStudent[]> {
  const students = await withDemoFallback(() => api.get<DemoStudent[]>('/students'), DEMO_STUDENTS)
  return students.filter((s) => s.risk === 'RED')
}

function Variation({ value }: { value: number }) {
  const positive = value >= 0
  const Icon = positive ? TrendingUp : TrendingDown
  const color = positive ? 'var(--risk-green)' : 'var(--risk-red)'
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color }}>
      <Icon strokeWidth={1.75} size={13} />
      {positive ? '+' : ''}
      {Math.round(value * 100)}% vs mes pasado
    </span>
  )
}

/**
 * Anima un numero de 0 al valor final con requestAnimationFrame. Solo aplica
 * a valores puramente numericos (las cifras en moneda/porcentaje se muestran
 * formateadas directamente, sin conteo, para no complicar el parsing).
 */
function useCountUp(target: number, durationMs = 800) {
  const [value, setValue] = useState(0)
  const frame = useRef<number>()

  useEffect(() => {
    const start = performance.now()
    function tick(now: number) {
      const progress = Math.min((now - start) / durationMs, 1)
      setValue(Math.round(target * progress))
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick)
      }
    }
    frame.current = requestAnimationFrame(tick)
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current)
    }
  }, [target, durationMs])

  return value
}

function KpiValue({ value }: { value: number | string }) {
  const isNumeric = typeof value === 'number'
  const animated = useCountUp(isNumeric ? value : 0)
  return <p className="mb-1 text-2xl font-semibold text-slate-900">{isNumeric ? animated : value}</p>
}

/** Grafica de barras liviana hecha a mano en SVG: evita instalar una libreria de charts. */
function RevenueChart({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  const width = 560
  const height = 160
  const barGap = 10
  const barWidth = (width - barGap * (values.length - 1)) / values.length
  const days = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom']

  return (
    <svg viewBox={`0 0 ${width} ${height + 24}`} className="h-44 w-full" preserveAspectRatio="xMidYMid meet">
      {values.map((value, index) => {
        const barHeight = Math.max((value / max) * height, 4)
        const x = index * (barWidth + barGap)
        const y = height - barHeight
        return (
          <g key={index}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={6}
              fill="var(--brand-primary)"
              opacity={index === values.length - 1 ? 1 : 0.55}
            />
            <text x={x + barWidth / 2} y={height + 16} textAnchor="middle" fontSize="10" fill="#94a3b8">
              {days[index] ?? ''}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

const fadeUp = (index: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25, delay: index * 0.05 },
})

// ---------------------------------------------------------------------------
// Ranking de alumnos (gamificacion): fila reutilizada tanto en el dashboard
// del alumno (ranking general) como en el del entrenador (top 5 de su
// roster). Medallas para el top 3, numero para el resto; flecha de tendencia
// a partir de position vs previous_position.
// ---------------------------------------------------------------------------
const POSITION_MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

function RankTrend({ entry }: { entry: DemoStudentRankingEntry }) {
  const delta = entry.previous_position - entry.position // positivo = subio puestos
  if (delta === 0) {
    return (
      <span className="flex items-center gap-0.5 text-[11px] font-medium text-slate-400">
        <Minus strokeWidth={1.75} size={11} />
      </span>
    )
  }
  const positive = delta > 0
  const Icon = positive ? ArrowUp : ArrowDown
  const color = positive ? 'var(--risk-green)' : 'var(--risk-red)'
  return (
    <span className="flex items-center gap-0.5 text-[11px] font-semibold" style={{ color }}>
      <Icon strokeWidth={2} size={11} />
      {Math.abs(delta)}
    </span>
  )
}

function RankingRow({ entry, index, highlight }: { entry: DemoStudentRankingEntry; index: number; highlight?: boolean }) {
  return (
    <motion.div
      {...fadeUp(index)}
      className={`flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 ${
        highlight ? 'bg-[var(--brand-primary)]/5' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <span className="flex w-6 flex-shrink-0 items-center justify-center text-sm font-semibold text-slate-500">
          {POSITION_MEDALS[entry.position] ?? entry.position}
        </span>
        <Avatar name={entry.full_name} size={30} />
        <div>
          <p className={`text-sm font-medium ${highlight ? 'text-[var(--brand-primary)]' : 'text-slate-900'}`}>
            {entry.full_name}
          </p>
          <p className="text-xs text-slate-500">{entry.points} pts · {entry.streak_weeks} sem. seguidas</p>
        </div>
      </div>
      <RankTrend entry={entry} />
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// SUPERADMIN: panorama operativo del gimnasio (quien dirige el dia a dia:
// alumnos activos, clases de hoy, leads, retencion, riesgo y accion sobre
// alumnos criticos). El socio (PARTNER) ya NO comparte esta vista: tiene su
// propio PartnerDashboard, mas abajo, enfocado en resultados/rentabilidad.
// ---------------------------------------------------------------------------
function AdminDashboard({ kpis }: { kpis: DemoDashboard }) {
  const topRisk: RiskLevel = kpis.riskCounts.RED > 0 ? 'RED' : kpis.riskCounts.YELLOW > 0 ? 'YELLOW' : 'GREEN'
  // Las calificaciones aun no existen en la API: en modo real no se inventan.
  const gymAverageRating = DEMO_MODE ? averageRating(DEMO_CLASS_RATINGS) : null

  const [criticalStudents, setCriticalStudents] = useState<DemoStudent[] | null>(null)
  useEffect(() => {
    fetchCriticalStudents().then(setCriticalStudents)
  }, [])

  const cards: { label: string; value: number | string; icon: typeof Users; accent: string; chipColor: IconChipColor; variation: number | null }[] = [
    {
      label: 'Alumnos activos',
      value: kpis.activeStudents,
      icon: Users,
      accent: 'var(--brand-primary)',
      chipColor: 'blue',
      variation: kpis.variation.activeStudents,
    },
    {
      label: 'Clases hoy',
      value: kpis.classesToday,
      icon: CalendarCheck,
      accent: 'var(--risk-green)',
      chipColor: 'green',
      variation: null,
    },
    {
      label: 'Ingresos del mes',
      value: currencyFormatter.format(kpis.monthlyRevenue),
      icon: Wallet,
      accent: 'var(--risk-green)',
      chipColor: 'teal',
      variation: kpis.variation.monthlyRevenue,
    },
    {
      label: 'Leads nuevos',
      value: kpis.newLeads,
      icon: UserPlus,
      accent: 'var(--brand-primary)',
      chipColor: 'purple',
      variation: kpis.variation.newLeads,
    },
    {
      label: 'Retencion',
      value: `${Math.round(kpis.retentionRate * 100)}%`,
      icon: TrendingUp,
      accent: 'var(--risk-yellow)',
      chipColor: 'amber',
      variation: kpis.variation.retentionRate,
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        {gymAverageRating !== null && (
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Star strokeWidth={1.75} size={13} fill="var(--risk-yellow, #f59e0b)" stroke="var(--risk-yellow, #f59e0b)" />
            Calificación promedio del gimnasio: {gymAverageRating.toFixed(1)} ({DEMO_CLASS_RATINGS.length}{' '}
            calificaciones)
          </span>
        )}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, icon: Icon, accent, chipColor, variation }, index) => (
          <motion.div key={label} {...fadeUp(index)}>
            <Card accentColor={accent} className="transition-shadow hover:shadow-md">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium uppercase text-slate-500">{label}</span>
                <IconChip icon={Icon} color={chipColor} size="sm" />
              </div>
              <KpiValue value={value} />
              {variation !== null && <Variation value={variation} />}
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={LineChart} color="blue" size="sm" />
            <p className="text-sm font-medium text-slate-900">Ingresos de la semana</p>
          </div>
          <RevenueChart values={kpis.revenueByDay} />
        </Card>

        <Card accentColor={`var(--risk-${topRisk.toLowerCase()})`}>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={ShieldAlert} color={topRisk === 'RED' ? 'red' : topRisk === 'YELLOW' ? 'amber' : 'green'} size="sm" />
            <p className="text-sm font-medium text-slate-900">Semaforo de riesgo</p>
          </div>
          <div className="space-y-2">
            {(['GREEN', 'YELLOW', 'RED'] as RiskLevel[]).map((level) => (
              <div key={level} className="flex items-center justify-between">
                <RiskBadge level={level} />
                <span className="text-sm font-semibold text-slate-700">{kpis.riskCounts[level]}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center gap-2.5">
          <IconChip icon={ShieldAlert} color="red" size="sm" />
          <p className="text-sm font-medium text-slate-900">Alumnos en riesgo critico</p>
        </div>
        {criticalStudents === null ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : criticalStudents.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
            <IconChip icon={ShieldAlert} color="green" size="lg" />
            <p className="text-sm">No hay alumnos en alerta roja.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {criticalStudents.map((student) => (
              <div
                key={student.id}
                className={`flex flex-col gap-2 rounded-lg px-3 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between ${
                  student.risk === 'RED' ? 'risk-pulse' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar name={student.full_name} size={36} />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{student.full_name}</p>
                    <p className="text-xs text-slate-500">
                      {student.classes_remaining} {student.classes_remaining === 1 ? 'clase restante' : 'clases restantes'} ·{' '}
                      {expiryLabel(student.membership_expires_at)}
                    </p>
                  </div>
                </div>
                <RiskBadge level={student.risk} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

/** Misma tecnica SVG a mano que RevenueChart, adaptada a utilidad neta mensual. */
function NetProfitChart({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values, 1)
  const width = 560
  const height = 160
  const barGap = 10
  const barWidth = (width - barGap * (values.length - 1)) / values.length

  return (
    <svg viewBox={`0 0 ${width} ${height + 24}`} className="h-44 w-full" preserveAspectRatio="xMidYMid meet">
      {values.map((value, index) => {
        const barHeight = Math.max((value / max) * height, 4)
        const x = index * (barWidth + barGap)
        const y = height - barHeight
        return (
          <g key={index}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={6}
              fill="var(--brand-navy)"
              opacity={index === values.length - 1 ? 1 : 0.5}
            />
            <text x={x + barWidth / 2} y={height + 16} textAnchor="middle" fontSize="10" fill="#94a3b8">
              {labels[index] ?? ''}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ---------------------------------------------------------------------------
// PARTNER: reporte de socio capitalista, no de operador. Un socio no
// gestiona alumnos ni clases - le interesa cuanto le rinde su inversion. Por
// eso esta vista no tiene roster, check-in ni botones de accion operativa:
// solo resultados (utilidad, ocupacion, retencion) ya consolidados por el
// equipo administrativo.
// ---------------------------------------------------------------------------
function PartnerDashboard({ user, kpis }: { user: AuthUser; kpis: DemoDashboard }) {
  const firstName = user.full_name.split(' ')[0]
  // Un socio demo no tiene un id vinculado a DEMO_FINANCE.partners: emparejamos
  // por nombre, igual que ya hace ProfilePage para esta misma seccion.
  const partnerRecord = DEMO_FINANCE.partners.find((p) => user.full_name.startsWith(p.name))

  const avgOccupancy =
    DEMO_CLASSES.reduce((sum, c) => sum + c.booked_count / c.capacity, 0) / DEMO_CLASSES.length

  // Utilidad neta de ejemplo para los ultimos meses, cerrando en la del mes
  // actual (DEMO_FINANCE.net_profit) para que el ultimo punto de la grafica
  // coincida con la cifra que ya se muestra en la tarjeta destacada.
  const netProfitHistory = [0.74, 0.81, 0.88, 0.92, 0.85, 1].map((factor) =>
    Math.round(DEMO_FINANCE.net_profit * factor),
  )
  const netProfitLabels = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov']

  const metrics: { label: string; value: number | string; icon: typeof Wallet; accent: string; chipColor: IconChipColor }[] = [
    {
      label: 'Utilidad neta del mes',
      value: currencyFormatter.format(DEMO_FINANCE.net_profit),
      icon: Wallet,
      accent: 'var(--brand-primary)',
      chipColor: 'teal',
    },
    {
      label: 'Ocupacion promedio de clases',
      value: `${Math.round(avgOccupancy * 100)}%`,
      icon: CalendarCheck,
      accent: 'var(--risk-green)',
      chipColor: 'green',
    },
    {
      label: 'Tasa de retencion',
      value: `${Math.round(kpis.retentionRate * 100)}%`,
      icon: TrendingUp,
      accent: 'var(--risk-yellow)',
      chipColor: 'amber',
    },
    {
      label: 'Alumnos activos totales',
      value: kpis.activeStudents,
      icon: Users,
      accent: 'var(--brand-primary)',
      chipColor: 'blue',
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Hola, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Reporte de socio · Blue House Boxing</p>
        </div>
        {partnerRecord && (
          <span className="flex items-center gap-1.5 rounded-full bg-[var(--brand-navy)]/10 px-3.5 py-1.5 text-sm font-semibold text-[var(--brand-navy)]">
            <Percent strokeWidth={1.75} size={15} />
            {partnerRecord.percentage}% de participacion societaria
          </span>
        )}
      </div>

      <motion.div {...fadeUp(0)} className="mb-6">
        <Card accentColor="var(--brand-navy)" className="bg-gradient-to-br from-[var(--brand-navy)] to-[#132a66]">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-300">Tu utilidad este mes</span>
            <PieChart strokeWidth={1.75} size={18} className="text-slate-300" />
          </div>
          <p className="mb-1 text-3xl font-bold text-white">
            {partnerRecord ? currencyFormatter.format(partnerRecord.amount) : '—'}
          </p>
          <p className="text-sm text-slate-300">
            {partnerRecord
              ? `Segun tu ${partnerRecord.percentage}% de participacion sobre una utilidad neta de ${currencyFormatter.format(DEMO_FINANCE.net_profit)}`
              : 'No encontramos tu reparto en el ultimo cierre.'}
          </p>
        </Card>
      </motion.div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, accent, chipColor }, index) => (
          <motion.div key={label} {...fadeUp(index + 1)}>
            <Card accentColor={accent} className="transition-shadow hover:shadow-md">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium uppercase text-slate-500">{label}</span>
                <IconChip icon={Icon} color={chipColor} size="sm" />
              </div>
              <KpiValue value={value} />
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div {...fadeUp(5)}>
        <Card>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={LineChart} color="navy" size="sm" />
            <p className="text-sm font-medium text-slate-900">Utilidad neta · ultimos meses</p>
          </div>
          <NetProfitChart values={netProfitHistory} labels={netProfitLabels} />
        </Card>
      </motion.div>

      <motion.div {...fadeUp(6)} className="mt-6 flex items-start gap-2.5 rounded-lg bg-slate-50 px-4 py-3">
        <Info strokeWidth={1.75} size={15} className="mt-0.5 flex-shrink-0 text-slate-400" />
        <p className="text-xs text-slate-500">
          Estas cifras son consolidadas y gestionadas por el equipo administrativo. La operacion diaria del
          gimnasio - alumnos, clases y estrategia de retencion - es responsabilidad de la administracion.
        </p>
      </motion.div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// COACH: dashboard centrado en el dia de trabajo del entrenador (sus clases,
// su roster, su nomina estimada y los alumnos suyos que estan en riesgo).
// ---------------------------------------------------------------------------
function CoachDashboard({ user }: { user: AuthUser }) {
  const [rosterClass, setRosterClass] = useState<DemoClass | null>(null)

  const firstName = user.full_name.split(' ')[0]
  const coach = DEMO_COACHES.find((c) => c.id === user.id)

  // Simplificacion de demo: en vez de limitar la tarjeta a "hoy" (que dejaria
  // solo 1 clase visible el 2026-11-04), mostramos las proximas clases del
  // coach demo a lo largo de la semana para que la tarjeta tenga contenido
  // representativo de su carga de trabajo real.
  const myClasses: DemoClass[] = DEMO_CLASSES.filter((c) => c.coach_id === user.id).slice(0, 3)

  const myStudentIds = new Set(myClasses.flatMap((c) => c.roster_student_ids ?? []))
  const myStudentsAtRisk = DEMO_STUDENTS.filter((s) => myStudentIds.has(s.id) && s.risk !== 'GREEN')

  // Top 5 de los propios alumnos del entrenador (segun el roster de sus
  // clases) dentro del ranking general de constancia, para que vea de
  // primera mano quien de su grupo esta mas comprometido.
  const myStudentsRanking = DEMO_STUDENT_RANKING.filter((r) => myStudentIds.has(r.student_id))
    .sort((a, b) => b.points - a.points)
    .slice(0, 5)

  const payrollEstimate = coach
    ? coach.classes_this_month * coach.rate_per_class + coach.students_this_month * coach.rate_per_student
    : 0

  // Calificaciones recibidas en las clases que dicta este coach (todas las
  // clases de DEMO_CLASSES con coach_id === user.id, no solo las 3 visibles
  // arriba), mas recientes primero.
  const myClassIds = new Set(DEMO_CLASSES.filter((c) => c.coach_id === user.id).map((c) => c.id))
  const myRatings = DEMO_CLASS_RATINGS.filter((r) => myClassIds.has(r.class_id)).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )
  const myClassAverages = new Map(
    Array.from(myClassIds).map((classId) => [
      classId,
      averageRating(DEMO_CLASS_RATINGS.filter((r) => r.class_id === classId)),
    ]),
  )

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Buenos dias, {firstName} 👊</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div {...fadeUp(0)} className="lg:col-span-2">
          <Card>
            <div className="mb-3 flex items-center gap-2.5">
              <IconChip icon={CalendarClock} color="blue" size="sm" />
              <p className="text-sm font-medium text-slate-900">Tus clases de hoy</p>
            </div>
            <div className="divide-y divide-slate-100">
              {myClasses.map((c) => (
                <div key={c.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{c.name}</p>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock strokeWidth={1.75} size={12} />
                        {new Date(c.starts_at).toLocaleString('es-CO', {
                          weekday: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        <span className="text-slate-300">·</span>
                        {c.booked_count}/{c.capacity} cupos
                      </p>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setRosterClass(c)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Ver roster
                    </motion.button>
                  </div>
                </div>
              ))}
              {myClasses.length === 0 && <p className="py-3 text-sm text-slate-500">No tienes clases asignadas.</p>}
            </div>
          </Card>
        </motion.div>

        <motion.div {...fadeUp(1)}>
          <Card accentColor="var(--brand-primary)">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">Tu nomina estimada este mes</span>
              <IconChip icon={WalletIcon} color="teal" size="sm" />
            </div>
            <p className="mb-1 text-2xl font-semibold text-slate-900">{currencyFormatter.format(payrollEstimate)}</p>
            {coach && (
              <p className="text-xs text-slate-500">
                {coach.classes_this_month} clases × {currencyFormatter.format(coach.rate_per_class)} +{' '}
                {coach.students_this_month} alumnos × {currencyFormatter.format(coach.rate_per_student)}
              </p>
            )}
          </Card>
        </motion.div>
      </div>

      <ClassRosterModal classItem={rosterClass} onClose={() => setRosterClass(null)} />

      <motion.div {...fadeUp(2)}>
        <Card>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={ShieldAlert} color="amber" size="sm" />
            <p className="text-sm font-medium text-slate-900">Alumnos tuyos en riesgo</p>
          </div>
          {myStudentsAtRisk.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
              <IconChip icon={ShieldAlert} color="green" size="lg" />
              <p className="text-sm">Ninguno de tus alumnos esta en alerta por ahora.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myStudentsAtRisk.map((student) => (
                <div key={student.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={student.full_name} size={32} />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{student.full_name}</p>
                      <p className="text-xs text-slate-500">{student.classes_remaining} clases restantes</p>
                    </div>
                  </div>
                  <RiskBadge level={student.risk} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </motion.div>

      <motion.div {...fadeUp(3)} className="mt-6">
        <Card>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={Trophy} color="amber" size="sm" />
            <p className="text-sm font-medium text-slate-900">Top 5 de tus alumnos más constantes</p>
          </div>
          {myStudentsRanking.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
              <IconChip icon={Trophy} color="slate" size="lg" />
              <p className="text-sm">Todavía no hay ranking para tus alumnos.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myStudentsRanking.map((entry, index) => (
                <RankingRow key={entry.student_id} entry={entry} index={index} />
              ))}
            </div>
          )}
        </Card>
      </motion.div>

      <motion.div {...fadeUp(4)} className="mt-6">
        <Card>
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={MessageSquareQuote} color="purple" size="sm" />
            <p className="text-sm font-medium text-slate-900">Calificaciones recientes</p>
          </div>
          {myRatings.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
              <IconChip icon={MessageSquareQuote} color="slate" size="lg" />
              <p className="text-sm">Tus clases todavia no tienen calificaciones de alumnos.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myRatings.map((rating) => {
                const classAverage = myClassAverages.get(rating.class_id) ?? null
                const isLowRated = classAverage !== null && classAverage < LOW_RATING_THRESHOLD
                return (
                  <div key={rating.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar name={rating.student_name} size={32} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{rating.student_name}</p>
                        <p className="text-xs text-slate-500">
                          {rating.class_name}
                          <span className="text-slate-300"> · </span>
                          {rating.date}
                        </p>
                        {rating.comment && <p className="mt-1 text-xs text-slate-600">"{rating.comment}"</p>}
                      </div>
                    </div>
                    <div className="flex flex-shrink-0 flex-col items-end gap-1">
                      <StarRating value={rating.stars} readOnly size={14} />
                      {isLowRated && (
                        <span className="rounded-full bg-[rgba(245,158,11,0.12)] px-2 py-0.5 text-[10px] font-medium text-[var(--risk-yellow)]">
                          Promedio {classAverage!.toFixed(1)} en esta clase
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// STUDENT: dashboard centrado en la propia membresia, la proxima clase
// reservada y el proximo evento del gimnasio.
// ---------------------------------------------------------------------------
function StudentDashboard({ user }: { user: AuthUser }) {
  const navigate = useNavigate()
  const student = DEMO_STUDENTS.find((s) => s.id === user.id)
  const extra = DEMO_STUDENT_PROFILE[user.id]
  const nextEvent = DEMO_EVENTS[0]

  const nextBooking = DEMO_BOOKINGS
    .filter((b) => b.status === 'CONFIRMED')
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0]
  const nextBookingClass = nextBooking ? DEMO_CLASSES.find((c) => c.id === nextBooking.class_id) : undefined

  const myRanking = DEMO_STUDENT_RANKING.find((r) => r.student_id === user.id)
  const topRanking = DEMO_STUDENT_RANKING.slice(0, 5)

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Hola, {user.full_name.split(' ')[0]} 🥊</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div {...fadeUp(0)} className="lg:col-span-2">
          <Card accentColor={student ? `var(--risk-${student.risk.toLowerCase()})` : 'var(--brand-primary)'}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-900">Tu membresia</p>
              {student && <RiskBadge level={student.risk} />}
            </div>
            {student ? (
              <>
                <p className="mb-1 text-2xl font-semibold text-slate-900">
                  Te quedan {student.classes_remaining} clases
                </p>
                <p className="mb-4 text-sm text-slate-500">{expiryLabel(student.membership_expires_at)}</p>
              </>
            ) : (
              <p className="mb-4 text-sm text-slate-500">No encontramos tu membresia en este momento.</p>
            )}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/reservas')}
              className="rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Reservar clase
            </motion.button>
          </Card>
        </motion.div>

        <motion.div {...fadeUp(1)}>
          <Card>
            <div className="mb-3 flex items-center gap-2.5">
              <IconChip icon={Dumbbell} color="purple" size="sm" />
              <p className="text-sm font-medium text-slate-900">Tu progreso</p>
            </div>
            {extra ? (
              <>
                <p className="text-sm font-semibold text-slate-900">{extra.level}</p>
                <p className="mb-3 text-xs text-slate-500">{extra.trainingSince}</p>
                <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--risk-green)]">
                  <Flame strokeWidth={1.75} size={14} />
                  {extra.streakWeeks} semanas seguidas entrenando
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Aun no tenemos tu historial de nivel.</p>
            )}
          </Card>
        </motion.div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <motion.div {...fadeUp(2)}>
          <Card>
            <div className="mb-3 flex items-center gap-2.5">
              <IconChip icon={CalendarClock} color="blue" size="sm" />
              <p className="text-sm font-medium text-slate-900">Tu proxima clase reservada</p>
            </div>
            {nextBooking && nextBookingClass ? (
              <div>
                <p className="text-sm font-semibold text-slate-900">{nextBooking.class_name}</p>
                <p className="text-xs text-slate-500">
                  {new Date(nextBooking.starts_at).toLocaleString('es-CO', {
                    weekday: 'long',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {' · '}
                  {nextBookingClass.coach_name}
                </p>
              </div>
            ) : (
              <div>
                <p className="mb-3 text-sm text-slate-500">No tienes ninguna clase reservada todavia.</p>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate('/reservas')}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Reservar ahora
                </motion.button>
              </div>
            )}
          </Card>
        </motion.div>

        <motion.div {...fadeUp(3)}>
          <Card accentColor="var(--brand-primary)">
            <div className="mb-3 flex items-center gap-2.5">
              <IconChip icon={Ticket} color="amber" size="sm" />
              <p className="text-sm font-medium text-slate-900">Proximo evento Blue House</p>
            </div>
            <p className="text-sm font-semibold text-slate-900">{nextEvent.name}</p>
            <p className="mb-3 text-xs text-slate-500">
              {nextEvent.venue} ·{' '}
              {new Date(nextEvent.starts_at).toLocaleString('es-CO', { day: 'numeric', month: 'short' })}
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/eventos')}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Ver boletas
            </motion.button>
          </Card>
        </motion.div>
      </div>

      <motion.div {...fadeUp(4)}>
        <Card accentColor="var(--risk-yellow)">
          <div className="mb-3 flex items-center gap-2.5">
            <IconChip icon={Trophy} color="amber" size="sm" />
            <p className="text-sm font-medium text-slate-900">Tu posición en el ranking</p>
          </div>
          {myRanking ? (
            <div className="mb-4 flex items-center justify-between rounded-lg bg-[var(--brand-primary)]/5 px-3.5 py-3">
              <div>
                <p className="text-2xl font-semibold text-slate-900">
                  {POSITION_MEDALS[myRanking.position] ?? `#${myRanking.position}`}
                </p>
                <p className="text-xs text-slate-500">
                  {myRanking.points} pts este mes · {myRanking.streak_weeks} semanas seguidas
                </p>
              </div>
              <RankTrend entry={myRanking} />
            </div>
          ) : (
            <p className="mb-4 text-sm text-slate-500">Todavía no tienes puntos registrados este mes.</p>
          )}
          <p className="mb-2 text-xs font-medium uppercase text-slate-400">Top 5 del gimnasio</p>
          <div className="divide-y divide-slate-100">
            {topRanking.map((entry, index) => (
              <RankingRow key={entry.student_id} entry={entry} index={index} highlight={entry.student_id === user.id} />
            ))}
          </div>
        </Card>
      </motion.div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { data: kpis, error, reload } = useResource(fetchDashboardKpis)

  if (error && !kpis) {
    return (
      <div>
        <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Inicio</h1>
        <LoadError what="el panel de inicio" error={error} onRetry={reload} />
      </div>
    )
  }

  if (!kpis || !user) {
    return (
      <div>
        <Skeleton className="mb-6 h-7 w-48" />
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <Card>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </Card>
      </div>
    )
  }

  if (!DEMO_MODE && user.role !== 'SUPERADMIN') {
    // Estos paneles dependen de endpoints que aun no existen (agenda del coach, asistencias
    // del alumno, rentabilidad del socio). Sin datos de ejemplo en modo real.
    return (
      <div>
        <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Inicio</h1>
        <NotConnected
          title="Tu panel esta en construccion"
          detail="Esta vista se conecta a la API en la siguiente fase. Mientras tanto usa el menu lateral: las secciones disponibles muestran datos reales."
        />
      </div>
    )
  }

  if (user.role === 'COACH') {
    return <CoachDashboard user={user} />
  }

  if (user.role === 'STUDENT') {
    return <StudentDashboard user={user} />
  }

  if (user.role === 'PARTNER') {
    return <PartnerDashboard user={user} kpis={kpis} />
  }

  return <AdminDashboard kpis={kpis} />
}
