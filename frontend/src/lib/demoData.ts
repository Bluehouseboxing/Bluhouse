// Datos ficticios pero coherentes entre si, usados por el modo demo
// (ver demoMode.ts) para que cada pagina se vea llena de informacion
// realista de un gimnasio de boxeo colombiano aunque el backend este caido
// o el endpoint todavia no exista.
import type { AuthUser, Role } from '../hooks/useAuth'
import type { RiskLevel } from '../components/ui/RiskBadge'

// ---------------------------------------------------------------------------
// Usuarios demo (login sin backend)
// ---------------------------------------------------------------------------

export type DemoAuthUser = AuthUser & { isDemo: true }

export const DEMO_USERS: Record<Role, DemoAuthUser> = {
  SUPERADMIN: { id: 'demo-owner', role: 'SUPERADMIN', full_name: 'Esteban Arias (Dueño)', isDemo: true },
  PARTNER: { id: 'demo-partner', role: 'PARTNER', full_name: 'Laura Patricia Gómez (Socia)', isDemo: true },
  COACH: { id: 'demo-coach', role: 'COACH', full_name: 'Yeison Mosquera (Entrenador)', isDemo: true },
  STUDENT: { id: 'student-01', role: 'STUDENT', full_name: 'Mariana Zuluaga Restrepo', isDemo: true },
}

export const DEMO_LOGIN_OPTIONS: { role: Role; label: string }[] = [
  { role: 'SUPERADMIN', label: 'Entrar como Dueño' },
  { role: 'COACH', label: 'Entrar como Entrenador' },
  { role: 'STUDENT', label: 'Entrar como Alumno' },
]

/** Traduccion de roles al español, reutilizada por ProfilePage y el DemoRoleSwitcher. */
export const ROLE_LABEL_ES: Record<Role, string> = {
  SUPERADMIN: 'Dueño / Administrador',
  PARTNER: 'Socio',
  COACH: 'Entrenador',
  STUDENT: 'Alumno',
}

// ---------------------------------------------------------------------------
// Alumnos / semaforo de riesgo
// ---------------------------------------------------------------------------

export interface DemoStudent {
  id: string
  full_name: string
  phone_e164: string
  risk: RiskLevel
  classes_remaining: number
  membership_expires_at: string
  /** Fecha de la ultima clase a la que asistio - usada por StudentsPage para
   * calcular "dias desde la ultima clase" y el filtro de "pago pero no entrena". */
  last_attendance_at: string
  /** Programas en los que esta inscrito: BOX (boxeo) y/o BETS (Estudio
   * Funcional) son independientes entre si -- un alumno puede estar en uno,
   * en el otro, o en ambos. Usado por el Calendario para arrancar filtrado
   * en lo que el alumno tiene contratado. */
  enrolled_programs: ('BOX' | 'BETS')[]
  /** Solo con API real: plan vigente y si es ilimitado (0 clases en un plan ilimitado no es "sin clases"). */
  plan_name?: string | null
  unlimited?: boolean
}

export const DEMO_STUDENTS: DemoStudent[] = [
  { id: 'student-01', full_name: 'Mariana Zuluaga Restrepo', phone_e164: '+573001112233', risk: 'GREEN', classes_remaining: 14, membership_expires_at: '2026-12-15', last_attendance_at: '2026-11-02', enrolled_programs: ['BOX'] },
  { id: 'student-02', full_name: 'Juan Esteban Gómez Patiño', phone_e164: '+573012223344', risk: 'GREEN', classes_remaining: 9, membership_expires_at: '2026-12-02', last_attendance_at: '2026-11-01', enrolled_programs: ['BETS'] },
  { id: 'student-03', full_name: 'Valentina Ríos Caicedo', phone_e164: '+573023334455', risk: 'GREEN', classes_remaining: 18, membership_expires_at: '2026-12-20', last_attendance_at: '2026-11-03', enrolled_programs: ['BOX', 'BETS'] },
  { id: 'student-04', full_name: 'Santiago Mosquera Valencia', phone_e164: '+573034445566', risk: 'YELLOW', classes_remaining: 4, membership_expires_at: '2026-11-09', last_attendance_at: '2026-10-29', enrolled_programs: ['BOX'] },
  { id: 'student-05', full_name: 'Camila Andrea Londoño', phone_e164: '+573045556677', risk: 'GREEN', classes_remaining: 11, membership_expires_at: '2026-12-11', last_attendance_at: '2026-11-02', enrolled_programs: ['BETS'] },
  // RED: membresia vigente (vence 11-06) pero sin pisar el gimnasio hace 16 dias -> "pago pero no entrena".
  { id: 'student-06', full_name: 'Andrés Felipe Cárdenas', phone_e164: '+573056667788', risk: 'RED', classes_remaining: 1, membership_expires_at: '2026-11-06', last_attendance_at: '2026-10-19', enrolled_programs: ['BOX', 'BETS'] },
  { id: 'student-07', full_name: 'Daniela Herrera Suárez', phone_e164: '+573067778899', risk: 'GREEN', classes_remaining: 16, membership_expires_at: '2026-12-28', last_attendance_at: '2026-11-03', enrolled_programs: ['BOX'] },
  { id: 'student-08', full_name: 'Carlos Alberto Perea', phone_e164: '+573078889900', risk: 'YELLOW', classes_remaining: 3, membership_expires_at: '2026-11-10', last_attendance_at: '2026-10-30', enrolled_programs: ['BETS'] },
  // GREEN "zombie": membresia vigente y muchas clases restantes, pero 25 dias sin venir.
  { id: 'student-09', full_name: 'Isabella Ramírez Ocampo', phone_e164: '+573089990011', risk: 'GREEN', classes_remaining: 12, membership_expires_at: '2026-12-18', last_attendance_at: '2026-10-10', enrolled_programs: ['BOX', 'BETS'] },
  // RED: membresia YA vencida (11-03) -> es cobro/renovacion, no "pago pero no entrena".
  { id: 'student-10', full_name: 'Jhon Alexander Castaño', phone_e164: '+573090001122', risk: 'RED', classes_remaining: 0, membership_expires_at: '2026-11-03', last_attendance_at: '2026-10-15', enrolled_programs: ['BOX'] },
  { id: 'student-11', full_name: 'Luisa Fernanda Arango', phone_e164: '+573101112233', risk: 'GREEN', classes_remaining: 15, membership_expires_at: '2026-12-22', last_attendance_at: '2026-11-02', enrolled_programs: ['BETS'] },
  { id: 'student-12', full_name: 'Miguel Ángel Bonilla', phone_e164: '+573112223344', risk: 'GREEN', classes_remaining: 8, membership_expires_at: '2026-12-05', last_attendance_at: '2026-10-31', enrolled_programs: ['BOX', 'BETS'] },
  // YELLOW: membresia vigente (vence 11-08) pero 13 dias sin entrenar -> tambien cuenta.
  { id: 'student-13', full_name: 'Sara Sofía Marulanda', phone_e164: '+573123334455', risk: 'YELLOW', classes_remaining: 2, membership_expires_at: '2026-11-08', last_attendance_at: '2026-10-22', enrolled_programs: ['BOX'] },
  { id: 'student-14', full_name: 'Juan Pablo Henao', phone_e164: '+573134445566', risk: 'GREEN', classes_remaining: 20, membership_expires_at: '2027-01-10', last_attendance_at: '2026-11-03', enrolled_programs: ['BETS'] },
  { id: 'student-15', full_name: 'Natalia Jiménez Osorio', phone_e164: '+573145556677', risk: 'GREEN', classes_remaining: 10, membership_expires_at: '2026-12-09', last_attendance_at: '2026-10-30', enrolled_programs: ['BOX', 'BETS'] },
  // RED: membresia vigente (vence 11-05) pero 17 dias sin entrenar -> tambien cuenta.
  { id: 'student-16', full_name: 'David Esteban Quintero', phone_e164: '+573156667788', risk: 'RED', classes_remaining: 1, membership_expires_at: '2026-11-05', last_attendance_at: '2026-10-18', enrolled_programs: ['BOX'] },
  { id: 'student-17', full_name: 'Paula Andrea Villegas', phone_e164: '+573167778899', risk: 'GREEN', classes_remaining: 13, membership_expires_at: '2026-12-16', last_attendance_at: '2026-11-01', enrolled_programs: ['BETS'] },
  { id: 'student-18', full_name: 'Jorge Iván Betancur', phone_e164: '+573178889900', risk: 'YELLOW', classes_remaining: 5, membership_expires_at: '2026-11-12', last_attendance_at: '2026-11-01', enrolled_programs: ['BOX', 'BETS'] },
]

export const DEMO_RISK_COUNTS = DEMO_STUDENTS.reduce(
  (acc, student) => {
    acc[student.risk] += 1
    return acc
  },
  { GREEN: 0, YELLOW: 0, RED: 0 } as Record<RiskLevel, number>,
)

export const DEMO_CRITICAL_STUDENTS = DEMO_STUDENTS.filter((s) => s.risk === 'RED')

// Dias sin asistir a partir de los cuales consideramos que un alumno con
// membresia vigente "dejo de venir" - mismo umbral que ya usan los alumnos en
// riesgo critico (RED) del Dashboard para alertar que no han vuelto.
export const DAYS_WITHOUT_ATTENDANCE_ALERT = 10

/**
 * Dias calendario entre una fecha ISO (yyyy-mm-dd) y hoy. Se usa tanto para
 * "dias desde la ultima clase" como para "vence en X dias" en StudentsPage.
 */
export function daysSince(isoDate: string): number {
  const ms = Date.now() - new Date(`${isoDate}T00:00:00`).getTime()
  return Math.floor(ms / (1000 * 60 * 60 * 24))
}

/** True si la membresia de la fecha dada todavia no venció (hoy <= fecha). */
export function isMembershipActive(membershipExpiresAt: string): boolean {
  return daysSince(membershipExpiresAt) <= 0
}

/**
 * "Vence en 5 dias" / "Vence hoy" / "Vencida hace 3 dias" en vez de mostrar
 * la fecha ISO cruda (yyyy-mm-dd) -- compartido por StudentsPage,
 * DashboardPage y ProfilePage para que la misma fecha siempre se lea igual
 * en toda la app.
 */
export function expiryLabel(membershipExpiresAt: string): string {
  const daysPast = daysSince(membershipExpiresAt)
  if (daysPast > 0) return `Vencida hace ${daysPast} ${daysPast === 1 ? 'dia' : 'dias'}`
  if (daysPast === 0) return 'Vence hoy'
  return `Vence en ${-daysPast} ${-daysPast === 1 ? 'dia' : 'dias'}`
}

/**
 * "Pago pero no entrena": el alumno tiene membresia vigente (no vencida) pero
 * no ha vuelto a clase en mas de DAYS_WITHOUT_ATTENDANCE_ALERT dias. Es el
 * mismo criterio de "dejo de venir" que ya dispara la alerta critica (RED) en
 * el Dashboard, aplicado de forma independiente del color de riesgo porque un
 * alumno puede verse "GREEN" (le quedan clases, no vence pronto) y aun asi
 * llevar semanas sin pisar el gimnasio.
 */
export function paidButNotTraining(student: DemoStudent): boolean {
  return isMembershipActive(student.membership_expires_at) && daysSince(student.last_attendance_at) > DAYS_WITHOUT_ATTENDANCE_ALERT
}

export const DEMO_PAID_BUT_NOT_TRAINING = DEMO_STUDENTS.filter(paidButNotTraining)

// ---------------------------------------------------------------------------
// Perfil extendido del alumno (nivel, antiguedad, contacto de emergencia,
// racha de asistencia) - separado de DemoStudent para no inflar el listado
// general de riesgo con datos que solo importan en Mi Perfil / Dashboard.
// Solo se completa para el alumno demo (student-01); los demas alumnos de la
// muestra no necesitan este detalle porque nunca inician sesion como ellos.
// ---------------------------------------------------------------------------

export interface DemoAttendanceEntry {
  /** Id propio de la asistencia (distinto de class_id: la misma clase se puede repetir varias veces). */
  id: string
  class_id: string
  class_name: string
  date: string
}

export interface DemoStudentProfileExtra {
  level: string
  trainingSince: string
  streakWeeks: number
  emergencyContact: { name: string; phone_e164: string; relationship: string }
  recentAttendance: DemoAttendanceEntry[]
}

export const DEMO_STUDENT_PROFILE: Record<string, DemoStudentProfileExtra> = {
  'student-01': {
    level: 'Intermedio',
    trainingSince: '6 meses entrenando',
    streakWeeks: 3,
    emergencyContact: { name: 'Patricia Restrepo', phone_e164: '+573009998877', relationship: 'Madre' },
    // La mas reciente (att-01) queda deliberadamente sin calificar todavia,
    // para mostrar el flujo de "pendiente por calificar" en el perfil del alumno.
    recentAttendance: [
      { id: 'att-01', class_id: 'class-03', class_name: 'HIIT + Sacos', date: '2026-11-02' },
      { id: 'att-02', class_id: 'class-07', class_name: 'Boxeo Femenino', date: '2026-10-31' },
      { id: 'att-03', class_id: 'class-02', class_name: 'Boxeo Intermedio', date: '2026-10-28' },
      { id: 'att-04', class_id: 'class-03', class_name: 'HIIT + Sacos', date: '2026-10-26' },
    ],
  },
}

// ---------------------------------------------------------------------------
// Clases de la semana
// ---------------------------------------------------------------------------

export type ClassModality = 'BAGS_ONLY' | 'HEADCOUNT' | 'HYBRID'

/** Las tres disciplinas independientes del gimnasio: BOX (boxeo clasico),
 * BETS ("Estudio Funcional" -- fuerza/resistencia, entrenadores propios) y
 * BOX_KIDS (boxeo infantil, solo sabados). Un alumno puede estar inscrito en
 * BOX, en BETS, o en ambos (ver DemoStudent.enrolled_programs) -- BOX_KIDS es
 * aparte, para los hijos de los alumnos. */
export type ClassProgram = 'BOX' | 'BETS' | 'BOX_KIDS'

export interface DemoClass {
  id: string
  name: string
  coach_name: string
  /** Vincula la clase con DEMO_COACHES / DEMO_USERS.COACH para el dashboard por rol del entrenador. */
  coach_id: string
  starts_at: string
  modality: ClassModality
  capacity: number
  booked_count: number
  waitlist_count: number
  program: ClassProgram
  /** Subconjunto de ids de DEMO_STUDENTS usado como roster de ejemplo en el mini-roster del coach. */
  roster_student_ids?: string[]
}

export const DEMO_CLASSES: DemoClass[] = [
  { id: 'class-01', name: 'Boxeo Fundamentos', coach_name: 'Yeison Mosquera', coach_id: 'demo-coach', starts_at: '2026-11-04T06:00:00-05:00', modality: 'BAGS_ONLY', capacity: 15, booked_count: 12, waitlist_count: 0, program: 'BOX', roster_student_ids: ['student-01', 'student-04', 'student-06', 'student-08', 'student-13'] },
  { id: 'class-02', name: 'Boxeo Intermedio', coach_name: 'Katherine Lozano', coach_id: 'coach-02', starts_at: '2026-11-04T18:00:00-05:00', modality: 'HYBRID', capacity: 18, booked_count: 18, waitlist_count: 3, program: 'BOX' },
  { id: 'class-03', name: 'HIIT + Sacos', coach_name: 'Yeison Mosquera', coach_id: 'demo-coach', starts_at: '2026-11-05T06:00:00-05:00', modality: 'BAGS_ONLY', capacity: 15, booked_count: 9, waitlist_count: 0, program: 'BOX', roster_student_ids: ['student-01', 'student-02', 'student-10', 'student-16'] },
  { id: 'class-04', name: 'Boxeo Competitivo', coach_name: 'Esteban Arias', coach_id: 'coach-03', starts_at: '2026-11-05T19:00:00-05:00', modality: 'HEADCOUNT', capacity: 12, booked_count: 11, waitlist_count: 0, program: 'BOX' },
  { id: 'class-05', name: 'Boxeo para Principiantes', coach_name: 'Katherine Lozano', coach_id: 'coach-02', starts_at: '2026-11-06T07:00:00-05:00', modality: 'HEADCOUNT', capacity: 20, booked_count: 14, waitlist_count: 0, program: 'BOX' },
  { id: 'class-06', name: 'Sparring Controlado', coach_name: 'Esteban Arias', coach_id: 'coach-03', starts_at: '2026-11-06T18:30:00-05:00', modality: 'HYBRID', capacity: 10, booked_count: 10, waitlist_count: 2, program: 'BOX' },
  { id: 'class-07', name: 'Boxeo Femenino', coach_name: 'Katherine Lozano', coach_id: 'coach-02', starts_at: '2026-11-07T10:00:00-05:00', modality: 'BAGS_ONLY', capacity: 15, booked_count: 6, waitlist_count: 0, program: 'BOX' },
  { id: 'class-08', name: 'Acondicionamiento Fisico', coach_name: 'Yeison Mosquera', coach_id: 'demo-coach', starts_at: '2026-11-07T17:00:00-05:00', modality: 'HEADCOUNT', capacity: 18, booked_count: 8, waitlist_count: 0, program: 'BOX', roster_student_ids: ['student-05', 'student-09', 'student-13', 'student-18'] },
  // Estudio Funcional (BETS) -- programa independiente de boxeo, con entrenador propio.
  { id: 'class-09', name: 'BETS: Piernas y Glúteos', coach_name: 'Daniel Restrepo', coach_id: 'coach-04', starts_at: '2026-11-09T18:00:00-05:00', modality: 'HEADCOUNT', capacity: 20, booked_count: 13, waitlist_count: 0, program: 'BETS' },
  { id: 'class-10', name: 'BETS: Tríceps y Core', coach_name: 'Daniel Restrepo', coach_id: 'coach-04', starts_at: '2026-11-11T18:00:00-05:00', modality: 'HEADCOUNT', capacity: 20, booked_count: 16, waitlist_count: 1, program: 'BETS' },
  { id: 'class-11', name: 'BETS: Full Body', coach_name: 'Daniel Restrepo', coach_id: 'coach-04', starts_at: '2026-11-13T18:00:00-05:00', modality: 'HEADCOUNT', capacity: 20, booked_count: 10, waitlist_count: 0, program: 'BETS' },
  // Boxeo infantil -- solo sabados.
  { id: 'class-12', name: 'Box Kids', coach_name: 'Katherine Lozano', coach_id: 'coach-02', starts_at: '2026-11-07T09:00:00-05:00', modality: 'HEADCOUNT', capacity: 16, booked_count: 11, waitlist_count: 0, program: 'BOX_KIDS' },
]

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** Dia de la semana (0=domingo) de una fecha y/m/d, calculado en UTC para que
 * no dependa de la zona horaria del navegador/servidor que ejecuta el codigo. */
function weekdayOf(year: number, month1: number, day: number): number {
  return new Date(Date.UTC(year, month1 - 1, day)).getUTCDay()
}

/** Parsea un ISO local tipo "2026-11-04T06:00:00-05:00" en sus componentes,
 * sin pasar por `Date` (que interpretaria la hora en la zona del navegador). */
function parseDemoIso(iso: string): { year: number; month: number; day: number; hour: number; minute: number } {
  const [datePart, timePart] = iso.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, minute] = timePart.slice(0, 5).split(':').map(Number)
  return { year, month, day, hour, minute }
}

/**
 * Proyecta DEMO_CLASSES (que solo trae un puñado de fechas de muestra) como si
 * fueran plantillas semanales -- igual que ClassTemplate -> ClassSession en el
 * backend real -- repitiendo cada clase en el mismo dia de la semana y hora
 * durante todo el mes solicitado, para que el calendario mensual se vea lleno
 * sin tener que escribir decenas de fechas a mano.
 */
export function getDemoClassesForMonth(year: number, month0: number): DemoClass[] {
  const month1 = month0 + 1
  const daysInMonth = new Date(Date.UTC(year, month1, 0)).getUTCDate()
  const result: DemoClass[] = []

  for (const template of DEMO_CLASSES) {
    const t = parseDemoIso(template.starts_at)
    const templateWeekday = weekdayOf(t.year, t.month, t.day)

    for (let day = 1; day <= daysInMonth; day++) {
      if (weekdayOf(year, month1, day) !== templateWeekday) continue
      const dateStr = `${year}-${pad2(month1)}-${pad2(day)}`
      result.push({
        ...template,
        id: `${template.id}__${dateStr}`,
        starts_at: `${dateStr}T${pad2(t.hour)}:${pad2(t.minute)}:00-05:00`,
      })
    }
  }

  return result.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
}

export const PROGRAM_LABEL: Record<ClassProgram, string> = {
  BOX: 'Box',
  BETS: 'BETS',
  BOX_KIDS: 'Box Kids',
}

// Sin emojis: el club es premium y cada programa se distingue con su color (PROGRAM_COLOR). Se conserva el mapa
// vacio para no romper los usos existentes.
export const PROGRAM_EMOJI: Record<ClassProgram, string> = { BOX: '', BETS: '', BOX_KIDS: '' }

/** Colores distintos y consistentes por programa, reutilizados en chips del
 * calendario, el filtro de tabs y el banner de cumplimiento de programacion. */
export const PROGRAM_COLOR: Record<ClassProgram, { text: string; bg: string; solid: string }> = {
  BOX: { text: '#1E4FEB', bg: 'rgba(30, 79, 235, 0.1)', solid: '#1E4FEB' }, // azul royal (marca)
  BETS: { text: '#0E7490', bg: 'rgba(14, 116, 144, 0.1)', solid: '#0E7490' }, // teal
  BOX_KIDS: { text: '#B45309', bg: 'rgba(180, 83, 9, 0.1)', solid: '#B45309' }, // ambar
}

// ---------------------------------------------------------------------------
// Cumplimiento de programacion mensual (regla de negocio: los entrenadores
// deben publicar la programacion del mes siguiente a mas tardar 2 dias antes
// de que termine el mes actual). Refleja la forma exacta de
// GET /api/v1/classes/schedule-compliance.
// ---------------------------------------------------------------------------

export interface DemoScheduleCompliance {
  program: ClassProgram
  next_month_published: boolean
  sessions_published: number
  deadline: string
  days_until_deadline: number
  is_overdue: boolean
}

export const DEMO_SCHEDULE_COMPLIANCE: DemoScheduleCompliance[] = [
  // BOX: ya publicado y al dia.
  { program: 'BOX', next_month_published: true, sessions_published: 42, deadline: '2026-11-28', days_until_deadline: 24, is_overdue: false },
  // BETS: sin publicar y con el limite encima (urgente, pero todavia no vencido).
  { program: 'BETS', next_month_published: false, sessions_published: 0, deadline: '2026-11-28', days_until_deadline: 2, is_overdue: false },
  // BOX_KIDS: vencido -- el entrenador ya se pasó de la fecha limite.
  { program: 'BOX_KIDS', next_month_published: false, sessions_published: 0, deadline: '2026-10-28', days_until_deadline: -7, is_overdue: true },
]

// ---------------------------------------------------------------------------
// Mis reservas (demo del alumno que inicio sesion)
// ---------------------------------------------------------------------------

export interface DemoBooking {
  id: string
  class_id: string
  class_name: string
  starts_at: string
  status: 'CONFIRMED' | 'WAITLISTED'
}

export const DEMO_BOOKINGS: DemoBooking[] = [
  { id: 'booking-01', class_id: 'class-02', class_name: 'Boxeo Intermedio', starts_at: '2026-11-04T18:00:00-05:00', status: 'WAITLISTED' },
  { id: 'booking-02', class_id: 'class-03', class_name: 'HIIT + Sacos', starts_at: '2026-11-05T06:00:00-05:00', status: 'CONFIRMED' },
  { id: 'booking-03', class_id: 'class-07', class_name: 'Boxeo Femenino', starts_at: '2026-11-07T10:00:00-05:00', status: 'CONFIRMED' },
]

// ---------------------------------------------------------------------------
// Calificaciones de clase (estrellas 1-5 + comentario opcional) dadas por los
// alumnos despues de asistir. `attendance_id` vincula una calificacion con una
// entrada puntual de DEMO_STUDENT_PROFILE[...].recentAttendance (cuando existe)
// para que el flujo "pendiente por calificar" del alumno sepa cual ya tiene
// calificacion. Las demas (de otros alumnos de la muestra) solo alimentan la
// vista de "Calificaciones recientes" del entrenador/dueño.
// ---------------------------------------------------------------------------

export interface DemoClassRating {
  id: string
  attendance_id?: string
  class_id: string
  class_name: string
  student_id: string
  student_name: string
  stars: number
  comment?: string
  date: string
}

export const DEMO_CLASS_RATINGS: DemoClassRating[] = [
  // Alumno demo (student-01) - att-01 (2026-11-02, HIIT + Sacos) queda sin calificar a proposito.
  { id: 'rating-01', attendance_id: 'att-02', class_id: 'class-07', class_name: 'Boxeo Femenino', student_id: 'student-01', student_name: 'Mariana Zuluaga Restrepo', stars: 5, comment: 'Excelente ritmo, el calentamiento estuvo buenísimo.', date: '2026-10-31' },
  { id: 'rating-02', attendance_id: 'att-03', class_id: 'class-02', class_name: 'Boxeo Intermedio', student_id: 'student-01', student_name: 'Mariana Zuluaga Restrepo', stars: 4, date: '2026-10-28' },
  { id: 'rating-03', attendance_id: 'att-04', class_id: 'class-03', class_name: 'HIIT + Sacos', student_id: 'student-01', student_name: 'Mariana Zuluaga Restrepo', stars: 5, comment: 'Me encantó la intensidad de hoy.', date: '2026-10-26' },
  // Otros alumnos de la muestra, para que el entrenador/dueño vean calificaciones de varias clases.
  { id: 'rating-04', class_id: 'class-01', class_name: 'Boxeo Fundamentos', student_id: 'student-04', student_name: 'Santiago Mosquera Valencia', stars: 4, comment: 'Buena explicación de la guardia.', date: '2026-11-03' },
  { id: 'rating-05', class_id: 'class-01', class_name: 'Boxeo Fundamentos', student_id: 'student-08', student_name: 'Carlos Alberto Perea', stars: 5, date: '2026-11-03' },
  { id: 'rating-06', class_id: 'class-03', class_name: 'HIIT + Sacos', student_id: 'student-02', student_name: 'Juan Esteban Gómez Patiño', stars: 4, comment: 'Buen ritmo cardio.', date: '2026-11-02' },
  // class-08 (Acondicionamiento Fisico, tambien del coach demo) con promedio bajo a proposito.
  { id: 'rating-07', class_id: 'class-08', class_name: 'Acondicionamiento Fisico', student_id: 'student-05', student_name: 'Camila Andrea Londoño', stars: 3, comment: 'Estuvo bien pero un poco corta.', date: '2026-11-03' },
  { id: 'rating-08', class_id: 'class-08', class_name: 'Acondicionamiento Fisico', student_id: 'student-09', student_name: 'Isabella Ramírez Ocampo', stars: 2, comment: 'Sentí que faltó variedad de ejercicios.', date: '2026-10-30' },
  { id: 'rating-09', class_id: 'class-06', class_name: 'Sparring Controlado', student_id: 'student-06', student_name: 'Andrés Felipe Cárdenas', stars: 2, comment: 'El profesor llegó tarde.', date: '2026-11-02' },
  { id: 'rating-10', class_id: 'class-06', class_name: 'Sparring Controlado', student_id: 'student-13', student_name: 'Sara Sofía Marulanda', stars: 3, date: '2026-10-30' },
]

/** Umbral por debajo del cual se destaca (de forma sutil) el promedio de una clase. */
export const LOW_RATING_THRESHOLD = 3.5

/** Promedio de estrellas de una clase a partir de una lista de calificaciones (incluye las nuevas del demo). */
export function averageRating(ratings: DemoClassRating[]): number | null {
  if (ratings.length === 0) return null
  return ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length
}

// ---------------------------------------------------------------------------
// Paquetes y mensualidades (membership plans) -- refleja la forma exacta de
// GET /api/v1/membership-plans (publico, sin auth) para que la landing del
// gimnasio, el formulario de registro y la pagina de configuracion puedan
// usar el mismo fallback de demo cuando el backend no responde.
// ---------------------------------------------------------------------------

export interface DemoMembershipPlan {
  id: string
  name: string
  price_cents: number
  duration_days: number
  /** null significa clases ilimitadas. */
  classes_included: number | null
  is_active: boolean
}

export const DEMO_MEMBERSHIP_PLANS: DemoMembershipPlan[] = [
  { id: 'plan-tiquetera-8', name: 'Tiquetera x8', price_cents: 15_000_00, duration_days: 30, classes_included: 8, is_active: true },
  { id: 'plan-mensualidad', name: 'Mensualidad Ilimitada', price_cents: 18_000_00, duration_days: 30, classes_included: null, is_active: true },
  { id: 'plan-competitivo', name: 'Plan Competitivo', price_cents: 25_000_00, duration_days: 30, classes_included: null, is_active: true },
]

/** `price_cents` -> texto en COP (ej. 18000000 -> "$180.000"), el mismo
 * formato que ya usaba la landing del gimnasio con precios escritos a mano. */
export function formatPlanPriceCOP(priceCents: number): string {
  return (priceCents / 100).toLocaleString('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  })
}

// ---------------------------------------------------------------------------
// CRM / Leads
// ---------------------------------------------------------------------------

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUOTED' | 'TRIAL_SCHEDULED' | 'WON' | 'LOST'
// WEB_FORM y MANUAL son los dos canales que el backend real genera solo
// (WEB_FORM desde /registro, MANUAL desde el CRM) -- deben estar cubiertos
// aqui aunque el demo nunca los use, para que un lead real no se quede sin
// etiqueta (LEAD_CHANNEL_LABEL[canal] indefinido) al venir del backend.
export type LeadChannel = 'WHATSAPP' | 'INSTAGRAM' | 'REFERIDO' | 'WALK_IN' | 'WEB_FORM' | 'MANUAL'

export interface DemoLead {
  id: string
  full_name: string
  phone_e164: string
  status: LeadStatus
  channel: LeadChannel
  updated_at: string
}

export const DEMO_LEADS: DemoLead[] = [
  { id: 'lead-01', full_name: 'Sebastián Correa', phone_e164: '+573201112233', status: 'NEW', channel: 'INSTAGRAM', updated_at: '2026-11-04T09:10:00-05:00' },
  { id: 'lead-02', full_name: 'Melissa Torres', phone_e164: '+573212223344', status: 'NEW', channel: 'WHATSAPP', updated_at: '2026-11-04T08:40:00-05:00' },
  { id: 'lead-03', full_name: 'Oscar Iván Delgado', phone_e164: '+573223334455', status: 'CONTACTED', channel: 'REFERIDO', updated_at: '2026-11-03T17:20:00-05:00' },
  { id: 'lead-04', full_name: 'Karen Lizeth Mora', phone_e164: '+573234445566', status: 'CONTACTED', channel: 'WHATSAPP', updated_at: '2026-11-03T12:05:00-05:00' },
  { id: 'lead-05', full_name: 'Felipe Antonio Salazar', phone_e164: '+573245556677', status: 'QUOTED', channel: 'WALK_IN', updated_at: '2026-11-02T16:00:00-05:00' },
  { id: 'lead-06', full_name: 'Angie Paola Rendón', phone_e164: '+573256667788', status: 'QUOTED', channel: 'INSTAGRAM', updated_at: '2026-11-02T11:30:00-05:00' },
  { id: 'lead-07', full_name: 'Brayan Steven Ortiz', phone_e164: '+573267778899', status: 'TRIAL_SCHEDULED', channel: 'WHATSAPP', updated_at: '2026-11-01T19:45:00-05:00' },
  { id: 'lead-08', full_name: 'Tatiana Marcela Vélez', phone_e164: '+573278889900', status: 'WON', channel: 'REFERIDO', updated_at: '2026-10-30T10:15:00-05:00' },
  { id: 'lead-09', full_name: 'Cristian David Pulido', phone_e164: '+573289990011', status: 'WON', channel: 'WALK_IN', updated_at: '2026-10-28T09:00:00-05:00' },
  { id: 'lead-10', full_name: 'Yuliana Andrea Rojas', phone_e164: '+573290001122', status: 'LOST', channel: 'INSTAGRAM', updated_at: '2026-10-25T15:50:00-05:00' },
]

export const LEAD_CHANNEL_LABEL: Record<LeadChannel, string> = {
  WHATSAPP: 'WhatsApp',
  INSTAGRAM: 'Instagram',
  REFERIDO: 'Referido',
  WALK_IN: 'Visita directa',
  WEB_FORM: 'Formulario web',
  MANUAL: 'Manual',
}

// ---------------------------------------------------------------------------
// Finanzas
// ---------------------------------------------------------------------------

export interface DemoVoucher {
  id: string
  student_name: string
  concept: string
  amount: number
  submitted_at: string
  /** Solo con API real: plan que dice pagar, su precio (pesos) y si hay imagen del comprobante. */
  plan_name?: string | null
  expected_amount?: number | null
  has_proof?: boolean
}

export interface DemoPartnerShare {
  id: string
  name: string
  percentage: number
  amount: number
}

export interface DemoPayrollEntry {
  id: string
  name: string
  role: string
  amount: number
}

export interface DemoFinanceSummary {
  monthly_revenue: number
  monthly_expenses: number
  payroll_total: number
  net_profit: number
  revenue_by_day: number[]
  payroll: DemoPayrollEntry[]
  pending_vouchers: DemoVoucher[]
  partners: DemoPartnerShare[]
}

const MONTHLY_REVENUE = 12_800_000
const PAYROLL: DemoPayrollEntry[] = [
  { id: 'payroll-01', name: 'Yeison Mosquera', role: 'Entrenador principal', amount: 1_600_000 },
  { id: 'payroll-02', name: 'Katherine Lozano', role: 'Entrenadora', amount: 1_300_000 },
  { id: 'payroll-03', name: 'Esteban Arias', role: 'Entrenador / competitivo', amount: 1_400_000 },
  { id: 'payroll-04', name: 'Diana Marcela Puerta', role: 'Recepción', amount: 950_000 },
]
const PAYROLL_TOTAL = PAYROLL.reduce((sum, p) => sum + p.amount, 0)
const MONTHLY_EXPENSES = 2_950_000 // arriendo, servicios, mantenimiento de equipos
const NET_PROFIT = MONTHLY_REVENUE - MONTHLY_EXPENSES - PAYROLL_TOTAL

export const DEMO_FINANCE: DemoFinanceSummary = {
  monthly_revenue: MONTHLY_REVENUE,
  monthly_expenses: MONTHLY_EXPENSES,
  payroll_total: PAYROLL_TOTAL,
  net_profit: NET_PROFIT,
  revenue_by_day: [1_250_000, 1_480_000, 980_000, 1_620_000, 1_750_000, 2_100_000, 1_340_000],
  payroll: PAYROLL,
  pending_vouchers: [
    { id: 'voucher-01', student_name: 'Carlos Alberto Perea', concept: 'Mensualidad noviembre', amount: 180_000, submitted_at: '2026-11-03T14:20:00-05:00' },
    { id: 'voucher-02', student_name: 'Sara Sofía Marulanda', concept: 'Paquete 10 clases', amount: 150_000, submitted_at: '2026-11-03T16:05:00-05:00' },
    { id: 'voucher-03', student_name: 'Jorge Iván Betancur', concept: 'Mensualidad noviembre', amount: 180_000, submitted_at: '2026-11-04T08:10:00-05:00' },
  ],
  partners: [
    { id: 'partner-01', name: 'Esteban Arias', percentage: 50, amount: Math.round(NET_PROFIT * 0.5) },
    { id: 'partner-02', name: 'Laura Patricia Gómez', percentage: 30, amount: Math.round(NET_PROFIT * 0.3) },
    { id: 'partner-03', name: 'Ricardo Andrés Villa', percentage: 20, amount: Math.round(NET_PROFIT * 0.2) },
  ],
}

// ---------------------------------------------------------------------------
// Entrenadores (especialidad, tarifas y actividad del mes para el dashboard
// y el perfil del rol COACH). Los montos de ejemplo se eligieron para que
// classes_this_month * rate_per_class + students_this_month * rate_per_student
// coincida con el monto ya registrado en DEMO_FINANCE.payroll para esa persona.
// ---------------------------------------------------------------------------

export interface DemoCoach {
  id: string
  full_name: string
  specialty: string
  /** Frase corta con personalidad real del entrenador -- se muestra en la
   * landing publica debajo del nombre/especialidad, inspirada en como los
   * gimnasios competidores le dan cara humana a su cuerpo tecnico. */
  bio: string
  rate_per_class: number
  rate_per_student: number
  classes_this_month: number
  students_this_month: number
}

export const DEMO_COACHES: DemoCoach[] = [
  {
    id: 'demo-coach',
    full_name: 'Yeison Mosquera',
    specialty: 'Boxeo técnico',
    bio: 'Serio hasta que coge confianza, exigente y full técnico. Si te corrige la guardia 10 veces es porque le importa.',
    rate_per_class: 40_000,
    rate_per_student: 5_000,
    classes_this_month: 20,
    students_this_month: 160,
  },
  {
    id: 'coach-02',
    full_name: 'Katherine Lozano',
    specialty: 'Preparación física',
    bio: 'La que te saca el último repique cuando ya no creías tener más. Motivadora nata, cero excusas.',
    rate_per_class: 30_000,
    rate_per_student: 5_000,
    classes_this_month: 18,
    students_this_month: 152,
  },
  {
    id: 'coach-03',
    full_name: 'Esteban Arias',
    specialty: 'Sparring y boxeo competitivo',
    bio: 'Excompetitivo, directo y sin rodeos. Te enseña a pegar bien, pero sobre todo a no dejarte pegar.',
    rate_per_class: 40_000,
    rate_per_student: 5_000,
    classes_this_month: 15,
    students_this_month: 160,
  },
]

// ---------------------------------------------------------------------------
// Ranking de alumnos (gamificacion inspirada en las clasificaciones de las
// ligas de boxeo): puntos acumulados por constancia/asistencia este mes.
// `previous_position` permite mostrar si el alumno subio o bajo puestos
// frente al corte anterior. Coherente con DEMO_STUDENTS: quienes aparecen
// arriba tienen buena racha (GREEN, muchas clases restantes, asistencia
// reciente) y quien aparece de ultimo es la alumna "zombie" (student-09,
// que ya aparece en DEMO_STUDENTS con 25 dias sin pisar el gimnasio).
// ---------------------------------------------------------------------------

export interface DemoStudentRankingEntry {
  student_id: string
  full_name: string
  /** Puntos acumulados este mes (1 punto por clase asistida, con bono por racha). */
  points: number
  streak_weeks: number
  position: number
  previous_position: number
}

export const DEMO_STUDENT_RANKING: DemoStudentRankingEntry[] = [
  { student_id: 'student-14', full_name: 'Juan Pablo Henao', points: 42, streak_weeks: 8, position: 1, previous_position: 1 },
  { student_id: 'student-03', full_name: 'Valentina Ríos Caicedo', points: 39, streak_weeks: 6, position: 2, previous_position: 2 },
  { student_id: 'student-07', full_name: 'Daniela Herrera Suárez', points: 37, streak_weeks: 5, position: 3, previous_position: 4 },
  { student_id: 'student-11', full_name: 'Luisa Fernanda Arango', points: 33, streak_weeks: 4, position: 4, previous_position: 3 },
  // Mariana (alumna demo que inicia sesion) subio del puesto 6 al 5 este corte.
  { student_id: 'student-01', full_name: 'Mariana Zuluaga Restrepo', points: 31, streak_weeks: 3, position: 5, previous_position: 6 },
  { student_id: 'student-17', full_name: 'Paula Andrea Villegas', points: 29, streak_weeks: 4, position: 6, previous_position: 5 },
  { student_id: 'student-05', full_name: 'Camila Andrea Londoño', points: 24, streak_weeks: 2, position: 7, previous_position: 7 },
  { student_id: 'student-02', full_name: 'Juan Esteban Gómez Patiño', points: 20, streak_weeks: 2, position: 8, previous_position: 8 },
  { student_id: 'student-09', full_name: 'Isabella Ramírez Ocampo', points: 11, streak_weeks: 0, position: 9, previous_position: 9 },
]

// ---------------------------------------------------------------------------
// Dashboard (deriva conteos de los demas datasets para que todo sea coherente)
// ---------------------------------------------------------------------------

export interface DemoDashboard {
  activeStudents: number
  classesToday: number
  monthlyRevenue: number
  newLeads: number
  retentionRate: number
  variation: {
    activeStudents: number
    monthlyRevenue: number
    newLeads: number
    retentionRate: number
  }
  riskCounts: Record<RiskLevel, number>
  revenueByDay: number[]
}

export const DEMO_DASHBOARD: DemoDashboard = {
  activeStudents: DEMO_STUDENTS.length + 110, // base de alumnos activos + la muestra visible
  classesToday: DEMO_CLASSES.filter((c) => c.starts_at.startsWith('2026-11-04')).length,
  monthlyRevenue: DEMO_FINANCE.monthly_revenue,
  newLeads: DEMO_LEADS.filter((l) => l.status === 'NEW' || l.status === 'CONTACTED').length,
  retentionRate: 0.87,
  variation: {
    activeStudents: 0.08,
    monthlyRevenue: 0.12,
    newLeads: -0.05,
    retentionRate: 0.03,
  },
  riskCounts: DEMO_RISK_COUNTS,
  revenueByDay: DEMO_FINANCE.revenue_by_day,
}

// ---------------------------------------------------------------------------
// Eventos de boxeo
// ---------------------------------------------------------------------------

export type TicketType = 'GENERAL' | 'RINGSIDE' | 'PELEADOR'

export interface DemoTicketTier {
  type: TicketType
  label: string
  price: number
  sold: number
  capacity: number
}

export interface DemoEvent {
  id: string
  name: string
  starts_at: string
  venue: string
  ticket_types: DemoTicketTier[]
}

// Nombres, sede y precios de "RING & BEATS Vol. 2" tomados de la promocion
// real del gimnasio (boleta publico $25.000, inscripcion boxeadores
// $50.000) -- Ringside queda como tier adicional de upsell, no confirmado
// en la promocion original pero coherente con el formato del evento.
export const DEMO_EVENTS: DemoEvent[] = [
  {
    id: 'event-01',
    name: 'RING & BEATS Vol. 2',
    starts_at: '2026-11-22T14:00:00-05:00',
    venue: 'Blue House Boxing, Cl. 72A #74A-77, Piso 4, Engativá, Bogotá',
    ticket_types: [
      { type: 'GENERAL', label: 'Boleta Público', price: 25_000, sold: 212, capacity: 300 },
      { type: 'RINGSIDE', label: 'Ringside VIP', price: 60_000, sold: 38, capacity: 50 },
      { type: 'PELEADOR', label: 'Inscripción Boxeador', price: 50_000, sold: 14, capacity: 20 },
    ],
  },
  {
    id: 'event-02',
    name: 'Copa Capital de Campeones V',
    starts_at: '2026-12-13T15:00:00-05:00',
    venue: 'Blue House Boxing, Cl. 72A #74A-77, Piso 4, Engativá, Bogotá',
    ticket_types: [
      { type: 'GENERAL', label: 'Boleta Público', price: 20_000, sold: 64, capacity: 250 },
      { type: 'RINGSIDE', label: 'Ringside VIP', price: 50_000, sold: 9, capacity: 40 },
      { type: 'PELEADOR', label: 'Inscripción Boxeador', price: 50_000, sold: 6, capacity: 16 },
    ],
  },
]

// ---------------------------------------------------------------------------
// Boletas individuales de eventos (para el modal "Ver boletas" + preview de QR).
// Es un detalle a nivel de boleta separado de DEMO_EVENTS.ticket_types, que solo
// trae los agregados (vendidas/capacidad) usados en la barra de progreso.
// ---------------------------------------------------------------------------

export type TicketStatus = 'RESERVADA' | 'PAGADA' | 'ESCANEADA'

export interface DemoTicket {
  id: string
  event_id: string
  buyer_name: string
  type: TicketType
  status: TicketStatus
}

export const DEMO_TICKETS: DemoTicket[] = [
  { id: 'ticket-01', event_id: 'event-01', buyer_name: 'Mariana Zuluaga Restrepo', type: 'GENERAL', status: 'ESCANEADA' },
  { id: 'ticket-02', event_id: 'event-01', buyer_name: 'Juan Esteban Gómez Patiño', type: 'GENERAL', status: 'PAGADA' },
  { id: 'ticket-03', event_id: 'event-01', buyer_name: 'Valentina Ríos Caicedo', type: 'RINGSIDE', status: 'PAGADA' },
  { id: 'ticket-04', event_id: 'event-01', buyer_name: 'Sebastián Correa', type: 'GENERAL', status: 'RESERVADA' },
  { id: 'ticket-05', event_id: 'event-01', buyer_name: 'Melissa Torres', type: 'GENERAL', status: 'PAGADA' },
  { id: 'ticket-06', event_id: 'event-01', buyer_name: 'Andrés Felipe Cárdenas', type: 'RINGSIDE', status: 'ESCANEADA' },
  { id: 'ticket-07', event_id: 'event-01', buyer_name: 'Yeison Mosquera', type: 'PELEADOR', status: 'PAGADA' },
  { id: 'ticket-08', event_id: 'event-01', buyer_name: 'Daniela Herrera Suárez', type: 'GENERAL', status: 'PAGADA' },
  { id: 'ticket-09', event_id: 'event-02', buyer_name: 'Carlos Alberto Perea', type: 'GENERAL', status: 'PAGADA' },
  { id: 'ticket-10', event_id: 'event-02', buyer_name: 'Isabella Ramírez Ocampo', type: 'GENERAL', status: 'RESERVADA' },
  { id: 'ticket-11', event_id: 'event-02', buyer_name: 'Oscar Iván Delgado', type: 'RINGSIDE', status: 'PAGADA' },
  { id: 'ticket-12', event_id: 'event-02', buyer_name: 'Katherine Lozano', type: 'PELEADOR', status: 'ESCANEADA' },
  { id: 'ticket-13', event_id: 'event-02', buyer_name: 'Karen Lizeth Mora', type: 'GENERAL', status: 'PAGADA' },
]

// ---------------------------------------------------------------------------
// WhatsApp
// ---------------------------------------------------------------------------

export interface DemoWhatsappMessage {
  id: string
  to_name: string
  text: string
  sent_at: string
  status: 'ENVIADO' | 'LEIDO'
}

export interface DemoWhatsappStatus {
  connected: boolean
  phone_e164: string
  qr_image_base64?: string
  last_messages: DemoWhatsappMessage[]
}

export const DEMO_WHATSAPP: DemoWhatsappStatus = {
  connected: true,
  phone_e164: '+57 300 456 7890',
  last_messages: [
    { id: 'wa-01', to_name: 'Santiago Mosquera Valencia', text: 'Hola Santiago, te quedan 4 clases y tu membresía vence pronto. Te esperamos!', sent_at: '2026-11-04T07:05:00-05:00', status: 'LEIDO' },
    { id: 'wa-02', to_name: 'Sebastián Correa', text: 'Hola Sebastián, gracias por tu interés en Blue House. Tenemos una clase de prueba gratis esta semana.', sent_at: '2026-11-04T08:42:00-05:00', status: 'ENVIADO' },
    { id: 'wa-03', to_name: 'Jorge Iván Betancur', text: 'Recibimos tu comprobante de pago, en breve lo validamos.', sent_at: '2026-11-04T08:12:00-05:00', status: 'LEIDO' },
    { id: 'wa-04', to_name: 'Andrés Felipe Cárdenas', text: 'Hola Andrés, notamos que no has venido en varios días. ¿Todo bien? Cuéntanos si necesitas reprogramar.', sent_at: '2026-11-03T18:30:00-05:00', status: 'LEIDO' },
    { id: 'wa-05', to_name: 'Melissa Torres', text: 'Hola Melissa! Este es el horario de nuestras clases de principiantes para esta semana.', sent_at: '2026-11-03T16:00:00-05:00', status: 'ENVIADO' },
  ],
}

// ---------------------------------------------------------------------------
// Notificaciones (centro de notificaciones del header)
// ---------------------------------------------------------------------------

export interface DemoNotification {
  id: string
  kind: 'PAYMENT' | 'RISK' | 'LEAD' | 'BOOKING' | 'RATING' | 'CLASS_REMINDER' | 'MEMBERSHIP' | 'SCHEDULE'
  title: string
  description: string
  created_at: string
  read: boolean
  /** A que roles les aparece esta notificacion -- sin esto, un alumno veia
      alertas de negocio (pagos, leads, riesgo de otros alumnos) que no le
      corresponden. Cada rol solo debe ver lo relevante a su trabajo. */
  audience: Role[]
}

export const DEMO_NOTIFICATIONS: DemoNotification[] = [
  // Negocio -- solo dueño/socios (y coach donde aplique a su operacion).
  { id: 'notif-01', kind: 'PAYMENT', title: 'Nuevo comprobante de pago', description: 'Carlos Alberto Perea envió un comprobante de Nequi por $180.000.', created_at: '2026-11-04T08:10:00-05:00', read: false, audience: ['SUPERADMIN'] },
  { id: 'notif-02', kind: 'RISK', title: 'Alumno en riesgo crítico', description: 'Jhon Alexander Castaño lleva 25 días sin asistir y su membresía vence hoy.', created_at: '2026-11-04T07:00:00-05:00', read: false, audience: ['SUPERADMIN', 'COACH'] },
  { id: 'notif-03', kind: 'LEAD', title: 'Nuevo prospecto por WhatsApp', description: 'Sebastián Correa escribió preguntando por los planes.', created_at: '2026-11-04T06:40:00-05:00', read: false, audience: ['SUPERADMIN'] },
  { id: 'notif-04', kind: 'BOOKING', title: 'Clase casi llena', description: 'Boxeo Fundamentos de mañana 6:00 a.m. tiene 12/15 cupos ocupados.', created_at: '2026-11-03T20:15:00-05:00', read: true, audience: ['SUPERADMIN', 'COACH'] },
  { id: 'notif-05', kind: 'RATING', title: 'Calificación baja en una clase', description: 'HIIT + Sacos del miércoles promedió 2.5 estrellas.', created_at: '2026-11-03T19:00:00-05:00', read: true, audience: ['SUPERADMIN', 'COACH'] },
  { id: 'notif-06', kind: 'PAYMENT', title: 'Pago aprobado', description: 'Se aprobó la mensualidad de Sara Sofía Marulanda.', created_at: '2026-11-03T15:30:00-05:00', read: true, audience: ['SUPERADMIN'] },
  // Alumno -- solo lo que le pasa a el mismo.
  { id: 'notif-07', kind: 'CLASS_REMINDER', title: 'Tu clase es mañana', description: 'HIIT + Sacos, jueves 6:00 a.m. con Yeison Mosquera.', created_at: '2026-11-04T18:00:00-05:00', read: false, audience: ['STUDENT'] },
  { id: 'notif-08', kind: 'MEMBERSHIP', title: 'Tu membresía vence pronto', description: 'Te quedan 14 clases y tu plan vence el 2026-12-15.', created_at: '2026-11-03T09:00:00-05:00', read: false, audience: ['STUDENT'] },
  { id: 'notif-09', kind: 'BOOKING', title: '¡Entraste a la clase!', description: 'Se liberó un cupo en Boxeo Fundamentos de mañana y pasaste de lista de espera a confirmado.', created_at: '2026-11-02T20:00:00-05:00', read: true, audience: ['STUDENT'] },
]

// ---------------------------------------------------------------------------
// Bitacora de auditoria (audit_logs del backend, reflejado en el demo)
// ---------------------------------------------------------------------------

export interface DemoAuditEntry {
  id: string
  actor_name: string
  actor_role: string
  actor_ip: string
  action: string
  entity_type: string
  entity_label: string
  created_at: string
}

export const DEMO_AUDIT_LOG: DemoAuditEntry[] = [
  { id: 'audit-01', actor_name: 'Esteban Arias', actor_role: 'SUPERADMIN', actor_ip: '190.85.12.44', action: 'PAYMENT_APPROVED', entity_type: 'Payment', entity_label: 'Mensualidad · Carlos Alberto Perea · $180.000', created_at: '2026-11-04T08:15:00-05:00' },
  { id: 'audit-02', actor_name: 'Yeison Mosquera', actor_role: 'COACH', actor_ip: '190.85.12.98', action: 'BOOKING_CHECKED_IN', entity_type: 'Booking', entity_label: 'Mariana Zuluaga Restrepo · Boxeo Fundamentos', created_at: '2026-11-04T06:05:00-05:00' },
  { id: 'audit-03', actor_name: 'Esteban Arias', actor_role: 'SUPERADMIN', actor_ip: '190.85.12.44', action: 'MONTHLY_CLOSING_CREATED', entity_type: 'MonthlyClosing', entity_label: 'Cierre de octubre 2026', created_at: '2026-11-01T09:00:00-05:00' },
  { id: 'audit-04', actor_name: 'Esteban Arias', actor_role: 'SUPERADMIN', actor_ip: '190.85.12.44', action: 'CLASS_SESSION_CREATED', entity_type: 'ClassSession', entity_label: 'Sparring Controlado · sábados 6:30 p.m.', created_at: '2026-10-30T11:20:00-05:00' },
  { id: 'audit-05', actor_name: 'Laura Patricia Gómez', actor_role: 'PARTNER', actor_ip: '201.244.33.17', action: 'LOGIN_SUCCESS', entity_type: 'User', entity_label: 'Laura Patricia Gómez', created_at: '2026-10-29T18:45:00-05:00' },
  { id: 'audit-06', actor_name: 'Esteban Arias', actor_role: 'SUPERADMIN', actor_ip: '190.85.12.44', action: 'TICKET_SCANNED', entity_type: 'EventTicket', entity_label: 'Boleta Ringside · Andrés Felipe Cárdenas', created_at: '2026-10-28T19:10:00-05:00' },
  { id: 'audit-07', actor_name: 'Esteban Arias', actor_role: 'SUPERADMIN', actor_ip: '190.85.12.44', action: 'PAYMENT_REJECTED', entity_type: 'Payment', entity_label: 'Comprobante ilegible · Jhon Alexander Castaño', created_at: '2026-10-27T10:30:00-05:00' },
  { id: 'audit-08', actor_name: 'Yeison Mosquera', actor_role: 'COACH', actor_ip: '190.85.12.98', action: 'LOGIN_SUCCESS', entity_type: 'User', entity_label: 'Yeison Mosquera', created_at: '2026-10-27T05:55:00-05:00' },
]
