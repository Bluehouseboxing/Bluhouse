import { useCallback, useMemo } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Banknote, CalendarClock, CalendarDays, CheckCircle2, Clock3, Target, TriangleAlert, UserPlus, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Card from '../../components/ui/Card'
import CountUp from '../../components/ui/CountUp'
import EmptyState from '../../components/ui/EmptyState'
import { GloveArt, LadderArt } from '../../components/ui/illustrations'
import LoadError from '../../components/ui/LoadError'
import Skeleton from '../../components/ui/Skeleton'
import { useAuth } from '../../hooks/useAuth'
import { useResource } from '../../hooks/useResource'
import { api } from '../../lib/api'
import type { ApiClassSession, ApiNotification } from '../../lib/apiTypes'
import type { DemoDashboard } from '../../lib/demoData'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 })
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '\u00a0')

function greeting(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos dias' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

// ---------------------------------------------------------------------------
// Atencion: lo que el dueño tiene que hacer YA (viene de GET /notifications)
// ---------------------------------------------------------------------------
const ATTENTION: Record<string, { icon: LucideIcon; to: string; cta: string; tone: string }> = {
  PAYMENT: { icon: Banknote, to: '/finanzas', cta: 'Revisar pagos', tone: 'bg-gradient-to-br from-[#0a7a4b] to-[#22c55e] text-white' },
  LEAD: { icon: UserPlus, to: '/crm', cta: 'Abrir CRM', tone: 'bg-gradient-to-br from-[#0053cc] to-[#019eff] text-white' },
  RISK: { icon: TriangleAlert, to: '/alumnos', cta: 'Ver alumnos', tone: 'bg-gradient-to-br from-[#b3261e] to-[#f05252] text-white' },
  MEMBERSHIP: { icon: Clock3, to: '/alumnos', cta: 'Ver alumnos', tone: 'bg-gradient-to-br from-[#b45309] to-[#f59e0b] text-white' },
  SCHEDULE: { icon: CalendarDays, to: '/clases', cta: 'Ir al calendario', tone: 'bg-gradient-to-br from-[#5b21b6] to-[#8b5cf6] text-white' },
}

function AttentionQueue() {
  const load = useCallback(() => api.get<ApiNotification[]>('/notifications'), [])
  const { data, isLoading, error, reload } = useResource(load)

  return (
    <section aria-labelledby="attention-title">
      <h2 id="attention-title" className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-[var(--ink)]">
        Requiere tu atencion
        {data && data.length > 0 && <span className="rounded-full bg-[var(--brand-primary)] px-2 py-0.5 text-xs font-semibold text-white">{data.length}</span>}
      </h2>
      {isLoading && !data && <Skeleton className="h-24 w-full" />}
      {error && !data && <LoadError what="los pendientes" error={error} onRetry={reload} />}
      {data && data.length === 0 && (
        <Card className="flex items-center gap-3 !py-4">
          <CheckCircle2 className="text-[var(--risk-green)]" size={22} strokeWidth={1.75} aria-hidden="true" />
          <p className="text-sm text-[var(--ink)]"><strong>Todo al dia.</strong> No hay pagos, leads ni alertas pendientes.</p>
        </Card>
      )}
      {data && data.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.map((n) => {
            const meta = ATTENTION[n.kind] ?? ATTENTION.SCHEDULE
            const Icon = meta.icon
            return (
              <li key={n.id}>
                <Link
                  to={meta.to}
                  className="group flex h-full gap-3 rounded-xl border border-[var(--line)] bg-white p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[rgba(0,83,204,0.35)] hover:shadow-[var(--shadow-card-hover)]"
                >
                  <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl shadow-md ${meta.tone}`}>
                    <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[var(--ink)]">{n.title}</span>
                    <span className="mt-0.5 block text-xs text-[var(--muted)]">{n.description}</span>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[rgba(0,83,204,0.08)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)] transition-colors group-hover:bg-[var(--brand-primary)] group-hover:text-white">
                      {meta.cta}
                      <ArrowRight size={13} strokeWidth={2} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Grafica de ingresos: 7 dias terminando HOY, con etiquetas de dia real y valores
// ---------------------------------------------------------------------------
function RevenueBars({ values }: { values: number[] }) {
  const labels = useMemo(() => {
    const today = new Date()
    return values.map((_, i) => {
      const d = new Date(today)
      d.setDate(today.getDate() - (values.length - 1 - i))
      return d.toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '')
    })
  }, [values])
  const max = Math.max(...values, 1)
  const total = values.reduce((a, b) => a + b, 0)

  return (
    <div>
      <p className="num text-3xl font-bold text-[var(--ink)]">{money.format(total)}</p>
      <p className="mb-4 text-xs text-[var(--muted)]">cobrado en los ultimos 7 dias</p>
      <ul className="grid h-44 grid-cols-7 items-end gap-2" aria-label="Ingresos por dia, ultimos 7 dias">
        {values.map((v, i) => {
          const isToday = i === values.length - 1
          const h = v === 0 ? 3 : Math.max(8, Math.round((v / max) * 100))
          return (
            <li key={i} className="flex h-full flex-col items-center justify-end gap-1.5" aria-label={`${labels[i]}: ${money.format(v)}`}>
              <span className={`num text-xs font-semibold ${v === 0 ? 'text-[var(--line)]' : 'text-[var(--ink)]'}`}>{v === 0 ? '' : compact.format(v)}</span>
              <span
                className="bar-grow w-full rounded-t-md"
                style={{ height: `${h}%`, background: isToday ? 'linear-gradient(180deg, #019eff, #0053cc)' : v === 0 ? 'var(--line)' : 'linear-gradient(180deg, #0053cc, #0e1264)', '--i': i } as CSSProperties}
              />
            </li>
          )
        })}
      </ul>
      <ul className="mt-2 grid grid-cols-7 gap-2 text-center text-[11px] capitalize text-[var(--muted)]" aria-hidden="true">
        {labels.map((l, i) => (
          <li key={i} className={i === labels.length - 1 ? 'font-bold text-[var(--ink)]' : ''}>{i === labels.length - 1 ? 'hoy' : l}</li>
        ))}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Semaforo de riesgo: una sola barra apilada + leyenda
// ---------------------------------------------------------------------------
function RiskBar({ counts }: { counts: Record<'GREEN' | 'YELLOW' | 'RED', number> }) {
  const total = counts.GREEN + counts.YELLOW + counts.RED
  const rows: { key: 'GREEN' | 'YELLOW' | 'RED'; label: string; color: string }[] = [
    { key: 'GREEN', label: 'Al dia', color: 'var(--risk-green)' },
    { key: 'YELLOW', label: 'En riesgo', color: '#d99a1c' },
    { key: 'RED', label: 'Alerta', color: 'var(--risk-red)' },
  ]
  if (total === 0) return <EmptyState art={GloveArt} title="Aun no hay alumnos" description="Cuando se registren alumnos veras aqui su semaforo." />
  return (
    <div>
      <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-[var(--line)]" role="img" aria-label={rows.map((r) => `${r.label}: ${counts[r.key]}`).join(', ')}>
        {rows.map((r) => (
          <span key={r.key} style={{ width: `${(counts[r.key] / total) * 100}%`, background: r.color }} />
        ))}
      </div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-[var(--ink)]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} aria-hidden="true" />
              {r.label}
            </span>
            <span className="num text-lg font-bold text-[var(--ink)]">{counts[r.key]}</span>
          </li>
        ))}
      </ul>
      {counts.RED + counts.YELLOW > 0 && (
        <Link to="/alumnos" className="btn-outline mt-4 w-full">
          Contactar a quienes dejaron de venir <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Clases de hoy con ocupacion
// ---------------------------------------------------------------------------
function TodayClasses({ classes }: { classes: ApiClassSession[] }) {
  const now = Date.now()
  if (classes.length === 0) return <EmptyState art={LadderArt} title="Hoy no hay clases" description="Publica el horario en el calendario para que los alumnos reserven." />
  return (
    <ul className="divide-y divide-[var(--line)]">
      {classes.map((c) => {
        const cap = c.capacity_bags ?? c.capacity_headcount ?? 0
        const pct = cap ? Math.min(100, Math.round((c.confirmed_count / cap) * 100)) : 0
        const start = new Date(c.starts_at).getTime()
        const state = now < start ? 'Proxima' : now < start + 3600_000 ? 'En curso' : 'Finalizada'
        return (
          <li key={c.id} className="flex items-center gap-4 py-3">
            <span className="num w-24 flex-shrink-0 whitespace-nowrap text-xl font-bold text-[var(--ink)]">{timeLabel(c.starts_at)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-[var(--ink)]">{c.title}</span>
              <span className="block truncate text-xs text-[var(--muted)]">{c.coach_name}</span>
            </span>
            <span className="w-28 flex-shrink-0">
              <span className="mb-1 flex justify-between text-[11px] text-[var(--muted)]">
                <span>{c.confirmed_count}/{cap}</span>
                <span className={state === 'En curso' ? 'font-bold text-[var(--risk-green)]' : ''}>{state}</span>
              </span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--line)]" role="img" aria-label={`Ocupacion ${pct}%`}>
                <span className="fill-x block h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 90 ? 'var(--risk-red)' : 'linear-gradient(90deg, #0053cc, #019eff)' }} />
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function Delta({ value }: { value: number }) {
  if (!Number.isFinite(value) || value === 0) return <span className="text-xs text-slate-400">sin cambio vs mes pasado</span>
  const up = value > 0
  return (
    <span className={`text-xs font-semibold ${up ? 'text-emerald-300' : 'text-red-300'}`}>
      {up ? '+' : ''}{Math.round(value)}% vs mes pasado
    </span>
  )
}

/** Inicio del dueño: que pasa hoy, que requiere atencion y como va el club. Datos reales de la API. */
export default function AdminHome({ kpis }: { kpis: DemoDashboard }) {
  const { user } = useAuth()
  const loadToday = useCallback(() => {
    const from = new Date()
    from.setHours(0, 0, 0, 0)
    const to = new Date(from.getTime() + 24 * 3600 * 1000 - 1)
    return api.get<ApiClassSession[]>(`/classes?${new URLSearchParams({ date_from: from.toISOString(), date_to: to.toISOString() })}`)
  }, [])
  const today = useResource(loadToday)

  const classes = useMemo(() => [...(today.data ?? [])].sort((a, b) => a.starts_at.localeCompare(b.starts_at)), [today.data])
  const booked = classes.reduce((n, c) => n + c.confirmed_count, 0)
  const next = classes.find((c) => new Date(c.starts_at).getTime() > Date.now())
  const rawDate = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
  const dateLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1)

  return (
    <div className="stagger-in space-y-8">
      {/* Banda de hoy: el centro de mando */}
      <section className="relative overflow-hidden rounded-2xl text-white shadow-[0_24px_48px_-24px_rgba(14,18,100,0.6)]" style={{ backgroundImage: 'var(--grad-navy)' }}>
        <div aria-hidden="true" className="hero-blob absolute -right-20 -top-24 h-72 w-72 bg-[var(--brand-cyan)] opacity-30" />
        <div className="relative grid gap-8 p-6 lg:p-8 xl:grid-cols-[1.1fr_1.6fr]">
          <div>
            <p className="eyebrow !text-[var(--brand-cyan)]">{greeting()}, {user?.full_name.split(' ')[0]}</p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl">{dateLabel}</h1>
            <p className="mt-4 flex items-start gap-2 text-sm text-slate-300">
              <CalendarClock size={16} strokeWidth={1.75} className="mt-0.5 flex-shrink-0 text-[var(--brand-cyan)]" aria-hidden="true" />
              {next ? (
                <span>Proxima clase: <strong className="text-white">{next.title}</strong> a las {timeLabel(next.starts_at)} · {next.confirmed_count}/{next.capacity_bags ?? next.capacity_headcount ?? '—'} cupos</span>
              ) : (
                <span>{classes.length ? 'Ya terminaron las clases de hoy.' : 'Hoy no hay clases programadas.'}</span>
              )}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:border-l xl:border-white/10 xl:pl-8">
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <CalendarDays size={14} className="text-[var(--brand-cyan)]" aria-hidden="true" /> Clases hoy
              </dt>
              <dd className="num mt-2 text-5xl font-bold leading-none"><CountUp value={kpis.classesToday} /></dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <Users size={14} className="text-[var(--brand-cyan)]" aria-hidden="true" /> Cupos reservados
              </dt>
              <dd className="num mt-2 text-5xl font-bold leading-none"><CountUp value={booked} /></dd>
            </div>
            <div className="col-span-2 rounded-xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm sm:col-span-1">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <Banknote size={14} className="text-[var(--brand-cyan)]" aria-hidden="true" /> Cobrado en el mes
              </dt>
              <dd className="num mt-2 text-3xl font-bold leading-none sm:text-4xl">{money.format(kpis.monthlyRevenue)}</dd>
              <dd className="mt-1"><Delta value={kpis.variation.monthlyRevenue} /></dd>
            </div>
          </dl>
        </div>
      </section>

      <AttentionQueue />

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start" aria-label="Resumen del club">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="eyebrow mb-3">Ingresos</h2>
            <RevenueBars values={kpis.revenueByDay} />
          </Card>
          <Card>
            <div className="mb-1 flex items-center justify-between">
              <h2 className="eyebrow">Clases de hoy</h2>
              <Link to="/clases" className="text-xs font-semibold text-[var(--brand-primary)]">Ver calendario</Link>
            </div>
            {today.isLoading && !today.data && <Skeleton className="mt-3 h-24 w-full" />}
            {today.error && !today.data && <LoadError what="las clases de hoy" error={today.error} onRetry={today.reload} />}
            {today.data && <TodayClasses classes={classes} />}
          </Card>
        </div>
        <div className="space-y-6">
        <Card>
          <h2 className="eyebrow mb-3">Semaforo de alumnos</h2>
          <RiskBar counts={kpis.riskCounts} />
        </Card>
        <Card>
          <h2 className="eyebrow mb-3">Club</h2>
          <dl className="space-y-4">
            <div className="flex items-end justify-between border-b border-[var(--line)] pb-3">
              <dt className="text-sm text-[var(--muted)]">Alumnos activos</dt>
              <dd className="num text-3xl font-bold text-[var(--ink)]"><CountUp value={kpis.activeStudents} /></dd>
            </div>
            <div className="flex items-end justify-between border-b border-[var(--line)] pb-3">
              <dt className="text-sm text-[var(--muted)]">Alumnos al dia</dt>
              <dd className="num text-3xl font-bold text-[var(--ink)]"><CountUp value={kpis.retentionRate * 100} suffix="%" /></dd>
            </div>
            <div className="flex items-end justify-between">
              <dt className="flex items-center gap-1.5 text-sm text-[var(--muted)]"><Target size={14} aria-hidden="true" /> Leads del mes</dt>
              <dd className="num text-3xl font-bold text-[var(--ink)]"><CountUp value={kpis.newLeads} /></dd>
            </div>
          </dl>
        </Card>
        </div>
      </section>
    </div>
  )
}
