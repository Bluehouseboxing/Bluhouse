import { DEMO_MODE } from './demoMode'
import { DEMO_STUDENTS, type DemoClass, type DemoStudent } from './demoData'

export interface RosterEntry {
  student: DemoStudent
  status: 'CONFIRMED' | 'WAITLISTED'
}

function hashId(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  }
  return hash
}

/**
 * Deriva el roster completo (confirmados + lista de espera) de una clase para
 * el modal de detalle. Cuando la clase ya trae `roster_student_ids` (ver
 * demoData.ts) se usa tal cual; si no, se completa deterministicamente a
 * partir de DEMO_STUDENTS (mismo resultado siempre para la misma clase) para
 * que ninguna clase se vea vacia en la demo.
 */
export function buildRoster(classItem: DemoClass): RosterEntry[] {
  // Sin GET /classes/{id}/roster no hay lista real: en modo real no se fabrica una.
  if (!DEMO_MODE) return []
  const total = DEMO_STUDENTS.length
  const offset = hashId(classItem.id) % total

  let confirmed: DemoStudent[]
  if (classItem.roster_student_ids && classItem.roster_student_ids.length > 0) {
    confirmed = classItem.roster_student_ids
      .map((id) => DEMO_STUDENTS.find((s) => s.id === id))
      .filter((s): s is DemoStudent => Boolean(s))
  } else {
    const count = Math.min(classItem.booked_count, total)
    confirmed = Array.from({ length: count }, (_, i) => DEMO_STUDENTS[(offset + i) % total])
  }

  const confirmedIds = new Set(confirmed.map((s) => s.id))
  const waitlisted: DemoStudent[] = []
  let i = 0
  while (waitlisted.length < classItem.waitlist_count && i < total) {
    const candidate = DEMO_STUDENTS[(offset + confirmed.length + i) % total]
    if (!confirmedIds.has(candidate.id) && !waitlisted.some((w) => w.id === candidate.id)) {
      waitlisted.push(candidate)
    }
    i++
  }

  return [
    ...confirmed.map((student) => ({ student, status: 'CONFIRMED' as const })),
    ...waitlisted.map((student) => ({ student, status: 'WAITLISTED' as const })),
  ]
}
