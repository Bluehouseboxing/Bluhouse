import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock3 } from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '../ui/Card'
import IconChip from '../ui/IconChip'
import { SkeletonCard } from '../ui/Skeleton'
import { useToast } from '../ui/Toast'
import { api } from '../../lib/api'
import { DEMO_MODE } from '../../lib/demoMode'
import { PROGRAM_EMOJI, PROGRAM_LABEL, type ClassProgram, type DemoScheduleCompliance } from '../../lib/demoData'

const NEXT_MONTH_LABEL = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('es-CO', {
  month: 'long',
  year: 'numeric',
})

interface ScheduleComplianceBannerProps {
  compliance: DemoScheduleCompliance[] | null
  /** Se llama tras generar clases de verdad, para que el calendario y los avisos se recarguen. */
  onPublished?: () => void
}

/**
 * Banner de "Cumplimiento de programacion" para SUPERADMIN/COACH: por cada
 * programa (BOX/BETS/BOX_KIDS) muestra si ya se publico la programacion del
 * mes siguiente -- regla de negocio obligatoria: a mas tardar 2 dias antes de
 * que termine el mes actual. Vencido = alerta roja pulsante.
 */
export default function ScheduleComplianceBanner({ compliance, onPublished }: ScheduleComplianceBannerProps) {
  const { showToast } = useToast()
  // Override local y solo visual: al "publicar" desde el demo, la tarjeta
  // pasa a verse publicada sin que haya una API real de generacion de clases.
  const [publishedOverride, setPublishedOverride] = useState<Set<ClassProgram>>(new Set())

  const [publishing, setPublishing] = useState(false)

  async function handlePublish(program: ClassProgram) {
    if (!DEMO_MODE) {
      // Modo real: genera las clases del mes desde las plantillas activas. Nada de "publicada" de mentira.
      setPublishing(true)
      try {
        const res = await api.post<{ created_count: number; skipped_existing_count: number }>('/classes/templates/generate', { weeks_ahead: 6 })
        if (res.created_count === 0 && res.skipped_existing_count === 0) {
          showToast('No hay plantillas de horario activas. Crea las plantillas de cada programa y vuelve a intentarlo.', 'info')
        } else {
          showToast(`${res.created_count} clases creadas para las proximas semanas.`, 'success')
        }
        onPublished?.()
      } catch {
        showToast('No se pudo generar el horario. Intenta de nuevo.', 'error')
      } finally {
        setPublishing(false)
      }
      return
    }
    setPublishedOverride((prev) => new Set(prev).add(program))
    showToast(`Programación de ${PROGRAM_LABEL[program]} para ${NEXT_MONTH_LABEL} publicada.`, 'success')
  }

  if (compliance === null) {
    return (
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  const allPublished = compliance.every((e) => e.next_month_published || publishedOverride.has(e.program))
  if (allPublished) {
    return (
      <p className="mb-6 flex items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--ink)]">
        <CheckCircle2 size={18} strokeWidth={1.75} className="text-[var(--risk-green)]" aria-hidden="true" />
        Horario de {NEXT_MONTH_LABEL} publicado en todos los programas ({compliance.reduce((n, e) => n + e.sessions_published, 0)} clases).
      </p>
    )
  }

  return (
    <div className="mb-6">
      <h2 className="eyebrow mb-3">Programacion del proximo mes</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {compliance.map((entry) => {
          const isPublished = entry.next_month_published || publishedOverride.has(entry.program)
          const isUrgent = !isPublished && !entry.is_overdue && entry.days_until_deadline <= 5
          const isOverdue = !isPublished && entry.is_overdue

          return (
            <Card
              key={entry.program}
              accentColor={isOverdue ? 'var(--risk-red)' : isUrgent ? 'var(--risk-yellow)' : 'var(--risk-green)'}
              className={isOverdue ? 'risk-pulse' : ''}
            >
              <div className="mb-3 flex items-center gap-2.5">
                <IconChip
                  icon={isPublished ? CheckCircle2 : isOverdue ? AlertTriangle : Clock3}
                  color={isPublished ? 'green' : isOverdue ? 'red' : isUrgent ? 'amber' : 'slate'}
                  size="sm"
                />
                <p className="text-sm font-semibold text-slate-900">
                  {PROGRAM_EMOJI[entry.program]} {PROGRAM_LABEL[entry.program]}
                </p>
              </div>

              {isPublished ? (
                <p className="text-sm text-[var(--risk-green)]">
                  Programación de {NEXT_MONTH_LABEL} publicada
                  {entry.sessions_published > 0 && ` · ${entry.sessions_published} ${entry.sessions_published === 1 ? 'clase' : 'clases'}`}.
                </p>
              ) : (
                <>
                  <p
                    className={`mb-3 text-sm font-medium ${
                      isOverdue ? 'text-[var(--risk-red)]' : isUrgent ? 'text-[var(--risk-yellow)]' : 'text-slate-600'
                    }`}
                  >
                    {isOverdue
                      ? `Vencido hace ${Math.abs(entry.days_until_deadline)} ${Math.abs(entry.days_until_deadline) === 1 ? 'dia' : 'dias'} -- sin publicar.`
                      : `Faltan ${entry.days_until_deadline} ${entry.days_until_deadline === 1 ? 'dia' : 'dias'} para el limite (${entry.deadline}).`}
                  </p>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handlePublish(entry.program)}
                    disabled={publishing}
                    className={`min-h-[44px] w-full rounded-lg py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 ${
                      isOverdue ? 'bg-[var(--risk-red)]' : 'bg-[var(--brand-primary)]'
                    }`}
                  >
                    {publishing ? 'Generando...' : `Generar horario de ${NEXT_MONTH_LABEL}`}
                  </motion.button>
                </>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
