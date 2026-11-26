import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Card from '../components/ui/Card'
import ClassDetailModal from '../components/class/ClassDetailModal'
import DayClassesModal from '../components/class/DayClassesModal'
import ScheduleComplianceBanner from '../components/class/ScheduleComplianceBanner'
import { useAuth } from '../hooks/useAuth'
import { api } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import LoadError from '../components/ui/LoadError'
import {
  DEMO_SCHEDULE_COMPLIANCE,
  DEMO_STUDENTS,
  PROGRAM_COLOR,
  PROGRAM_EMOJI,
  PROGRAM_LABEL,
  getDemoClassesForMonth,
  type ClassModality,
  type ClassProgram,
  type DemoClass,
  type DemoScheduleCompliance,
} from '../lib/demoData'

type ProgramFilter = 'ALL' | ClassProgram

const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function isoDate(year: number, month1: number, day: number): string {
  return `${year}-${pad2(month1)}-${pad2(day)}`
}

function weekdayOf(year: number, month1: number, day: number): number {
  return new Date(Date.UTC(year, month1 - 1, day)).getUTCDay()
}

function daysInMonthOf(year: number, month0: number): number {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate()
}

// Forma real que devuelve GET /classes (ver ClassSessionResponse del
// backend) -- usa sus propios nombres de campo (title/slot_mode/
// capacity_bags+capacity_headcount/confirmed_count), distintos a los de
// DemoClass. Sin este tipo explicito, TypeScript deja pasar en silencio un
// `api.get<DemoClass[]>(...)` que en realidad devuelve esta otra forma, y la
// UI se queda con campos undefined (clase sin nombre, sin cupos) aunque la
// peticion responda 200 -- withDemoFallback solo cae al demo si la
// peticion FALLA, no si la forma no coincide.
interface RealClassSession {
  id: string
  coach_id: string
  coach_name: string
  title: string
  program: ClassProgram
  starts_at: string
  slot_mode: ClassModality
  capacity_bags: number | null
  capacity_headcount: number | null
  confirmed_count: number
  waitlist_count: number
}

function mapRealSessionToDemoClass(session: RealClassSession): DemoClass {
  return {
    id: session.id,
    name: session.title,
    coach_name: session.coach_name,
    coach_id: session.coach_id,
    starts_at: session.starts_at,
    modality: session.slot_mode,
    capacity: (session.capacity_bags ?? 0) + (session.capacity_headcount ?? 0),
    booked_count: session.confirmed_count,
    waitlist_count: session.waitlist_count,
    program: session.program,
  }
}

async function fetchClassesForMonth(year: number, month0: number, program: ProgramFilter): Promise<DemoClass[]> {
  const month1 = month0 + 1
  const dateFrom = isoDate(year, month1, 1)
  const dateTo = isoDate(year, month1, daysInMonthOf(year, month0))

  const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo })
  if (program !== 'ALL') params.set('program', program)

  const demoFallback = getDemoClassesForMonth(year, month0).filter((c) => program === 'ALL' || c.program === program)
  const sessions = await withDemoFallback(
    () => api.get<RealClassSession[]>(`/classes?${params.toString()}`),
    null,
  )
  return sessions === null ? demoFallback : sessions.map(mapRealSessionToDemoClass)
}

async function fetchScheduleCompliance(): Promise<DemoScheduleCompliance[]> {
  return withDemoFallback(() => api.get<DemoScheduleCompliance[]>('/classes/schedule-compliance'), DEMO_SCHEDULE_COMPLIANCE)
}

const PROGRAM_TABS: { key: ProgramFilter; label: string }[] = [
  { key: 'ALL', label: 'Todo' },
  { key: 'BOX', label: `${PROGRAM_EMOJI.BOX} Box` },
  { key: 'BETS', label: `${PROGRAM_EMOJI.BETS} BETS` },
  { key: 'BOX_KIDS', label: `${PROGRAM_EMOJI.BOX_KIDS} Box Kids` },
]

export default function ClassesPage() {
  const { user } = useAuth()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month0, setMonth0] = useState(now.getMonth())

  // El alumno arranca filtrado en lo que tiene contratado (si solo tiene un
  // programa); si tiene ambos (o no es alumno), arranca viendo todo.
  const defaultFilter: ProgramFilter = useMemo(() => {
    if (user?.role !== 'STUDENT') return 'ALL'
    const student = DEMO_STUDENTS.find((s) => s.id === user.id)
    if (student && student.enrolled_programs.length === 1) return student.enrolled_programs[0]
    return 'ALL'
  }, [user])

  const [programFilter, setProgramFilter] = useState<ProgramFilter>(defaultFilter)
  useEffect(() => setProgramFilter(defaultFilter), [defaultFilter])

  const [classes, setClasses] = useState<DemoClass[] | null>(null)
  const [complianceAttempt, setComplianceAttempt] = useState(0)
  const [compliance, setCompliance] = useState<DemoScheduleCompliance[] | null>(null)
  const [selectedDay, setSelectedDay] = useState<{ iso: string; label: string } | null>(null)
  const [selectedClass, setSelectedClass] = useState<DemoClass | null>(null)

  const [classesError, setClassesError] = useState<Error | null>(null)
  const [classesAttempt, setClassesAttempt] = useState(0)

  useEffect(() => {
    let stale = false
    setClasses(null)
    setClassesError(null)
    fetchClassesForMonth(year, month0, programFilter)
      .then((result) => {
        if (!stale) setClasses(result)
      })
      .catch((err: unknown) => {
        if (!stale) setClassesError(err instanceof Error ? err : new Error(String(err)))
      })
    return () => {
      stale = true
    }
  }, [year, month0, programFilter, classesAttempt])

  const canSeeCompliance = user?.role === 'SUPERADMIN' || user?.role === 'COACH'
  useEffect(() => {
    if (!canSeeCompliance) return
    // El aviso de cumplimiento es secundario: si falla, el calendario sigue funcionando.
    fetchScheduleCompliance()
      .then(setCompliance)
      .catch(() => setCompliance(null))
  }, [canSeeCompliance, complianceAttempt])

  const classesByDay = useMemo(() => {
    const map = new Map<string, DemoClass[]>()
    for (const c of classes ?? []) {
      const key = c.starts_at.slice(0, 10)
      const list = map.get(key) ?? []
      list.push(c)
      map.set(key, list)
    }
    for (const list of map.values()) list.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    return map
  }, [classes])

  const rawMonth = new Date(Date.UTC(year, month0, 1)).toLocaleDateString('es-CO', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const monthLabel = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1) // "Noviembre de 2026" (CSS capitalize dejaba "De")

  function goToPrevMonth() {
    if (month0 === 0) {
      setMonth0(11)
      setYear((y) => y - 1)
    } else {
      setMonth0((m) => m - 1)
    }
  }

  function goToNextMonth() {
    if (month0 === 11) {
      setMonth0(0)
      setYear((y) => y + 1)
    } else {
      setMonth0((m) => m + 1)
    }
  }

  const firstWeekday = weekdayOf(year, month0 + 1, 1)
  const daysInMonth = daysInMonthOf(year, month0)
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7

  const todayIso = isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())

  function openDay(dayIso: string, label: string) {
    setSelectedDay({ iso: dayIso, label })
  }

  return (
    <div>
      <h1 className="mb-6 page-title">Calendario</h1>

      {canSeeCompliance && <ScheduleComplianceBanner compliance={compliance} onPublished={() => setComplianceAttempt((n) => n + 1)} />}

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label="Mes anterior"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:bg-slate-50"
            >
              <ChevronLeft strokeWidth={1.75} size={16} />
            </button>
            <p className="min-w-[160px] text-center font-display text-xl font-bold text-[var(--ink)]">{monthLabel}</p>
            <button
              type="button"
              onClick={goToNextMonth}
              aria-label="Mes siguiente"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:bg-slate-50"
            >
              <ChevronRight strokeWidth={1.75} size={16} />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PROGRAM_TABS.map((tab) => {
              const isActive = programFilter === tab.key
              const style = tab.key !== 'ALL' ? PROGRAM_COLOR[tab.key] : null
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setProgramFilter(tab.key)}
                  className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                  style={
                    isActive
                      ? { color: style?.text ?? '#ffffff', backgroundColor: style?.bg ?? 'var(--brand-navy)' }
                      : { color: '#64748b', backgroundColor: '#f1f5f9' }
                  }
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg bg-slate-100 text-center text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {WEEKDAY_LABELS.map((d) => (
            <div key={d} className="bg-white py-2">
              {d}
            </div>
          ))}
        </div>

        {classesError && (
          <div className="mt-3">
            <LoadError what="las clases del mes" error={classesError} onRetry={() => setClassesAttempt((n) => n + 1)} />
          </div>
        )}

        <div className={`grid grid-cols-7 gap-px overflow-hidden rounded-b-lg bg-slate-100 ${classesError ? 'hidden' : ''}`}>
          {Array.from({ length: totalCells }).map((_, cellIndex) => {
            const dayNumber = cellIndex - firstWeekday + 1
            const inMonth = dayNumber >= 1 && dayNumber <= daysInMonth
            if (!inMonth) {
              return <div key={cellIndex} className="min-h-[92px] bg-slate-50/60 sm:min-h-[108px]" />
            }

            const dayIso = isoDate(year, month0 + 1, dayNumber)
            const dayClasses = classesByDay.get(dayIso) ?? []
            const isToday = dayIso === todayIso
            const visibleChips = dayClasses.slice(0, 3)
            const overflowCount = dayClasses.length - visibleChips.length

            const dayLabel = new Date(Date.UTC(year, month0, dayNumber)).toLocaleDateString('es-CO', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'UTC',
            })

            return (
              <button
                key={cellIndex}
                type="button"
                onClick={() => openDay(dayIso, dayLabel)}
                className="flex min-h-[64px] flex-col items-stretch gap-1 bg-white p-1.5 text-left transition-colors hover:bg-slate-50 sm:min-h-[108px] sm:p-2"
              >
                <span
                  className={`mb-0.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    isToday ? 'bg-[var(--brand-primary)] text-white' : 'text-slate-600'
                  }`}
                >
                  {dayNumber}
                </span>

                {/* Movil: puntos de color por clase (los chips de texto no caben en 7 columnas); tocar el dia abre el detalle */}
                <div className="flex flex-wrap content-start gap-1 sm:hidden" aria-hidden="true">
                  {dayClasses.slice(0, 6).map((c) => (
                    <span key={c.id} className="h-2 w-2 rounded-full" style={{ backgroundColor: PROGRAM_COLOR[c.program].solid }} />
                  ))}
                </div>
                {dayClasses.length > 0 && (
                  <span className="num text-[11px] font-bold text-[var(--muted)] sm:hidden">{dayClasses.length}</span>
                )}

                <div className="hidden flex-col gap-1 sm:flex">
                  {visibleChips.map((c) => {
                    const style = PROGRAM_COLOR[c.program]
                    return (
                      <span
                        key={c.id}
                        role="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedClass(c)
                        }}
                        className="truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium leading-tight sm:text-[11px]"
                        style={{ color: style.text, backgroundColor: style.bg }}
                        title={c.name}
                      >
                        {new Date(c.starts_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })} {c.name}
                      </span>
                    )
                  })}
                  {overflowCount > 0 && <span className="px-1.5 text-[10px] font-medium text-slate-400">+{overflowCount} más</span>}
                </div>
              </button>
            )
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-500">
          {(['BOX', 'BETS', 'BOX_KIDS'] as ClassProgram[]).map((p) => (
            <span key={p} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PROGRAM_COLOR[p].solid }} />
              {PROGRAM_EMOJI[p]} {PROGRAM_LABEL[p]}
            </span>
          ))}
        </div>
      </Card>

      <DayClassesModal
        date={selectedDay}
        classes={selectedDay ? classesByDay.get(selectedDay.iso) ?? [] : []}
        onClose={() => setSelectedDay(null)}
        onSelectClass={(c) => {
          setSelectedDay(null)
          setSelectedClass(c)
        }}
      />

      <ClassDetailModal classItem={selectedClass} onClose={() => setSelectedClass(null)} />
    </div>
  )
}
