import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock3 } from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '../ui/Card'
import IconChip from '../ui/IconChip'
import { SkeletonCard } from '../ui/Skeleton'
import { useToast } from '../ui/Toast'
import { PROGRAM_EMOJI, PROGRAM_LABEL, type ClassProgram, type DemoScheduleCompliance } from '../../lib/demoData'

const NEXT_MONTH_LABEL = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('es-CO', {
  month: 'long',
  year: 'numeric',
})

interface ScheduleComplianceBannerProps {
  compliance: DemoScheduleCompliance[] | null
}

/**
 * Banner de "Cumplimiento de programacion" para SUPERADMIN/COACH: por cada
 * programa (BOX/BETS/BOX_KIDS) muestra si ya se publico la programacion del
 * mes siguiente -- regla de negocio obligatoria: a mas tardar 2 dias antes de
 * que termine el mes actual. Vencido = alerta roja pulsante.
 */
export default function ScheduleComplianceBanner({ compliance }: ScheduleComplianceBannerProps) {
  const { showToast } = useToast()
  // Override local y solo visual: al "publicar" desde el demo, la tarjeta
  // pasa a verse publicada sin que haya una API real de generacion de clases.
  const [publishedOverride, setPublishedOverride] = useState<Set<ClassProgram>>(new Set())

  function handlePublish(program: ClassProgram) {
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

  return (
    <div className="mb-6">
      <h2 className="mb-3 text-sm font-semibold text-slate-900">Cumplimiento de programación</h2>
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
                  {entry.sessions_published > 0 && ` · ${entry.sessions_published} clases`}.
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
                    className={`w-full rounded-lg py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 ${
                      isOverdue ? 'bg-[var(--risk-red)]' : 'bg-[var(--brand-primary)]'
                    }`}
                  >
                    Publicar programación de {NEXT_MONTH_LABEL}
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
