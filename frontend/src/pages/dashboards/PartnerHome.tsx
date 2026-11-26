import { useCallback } from 'react'
import { Info, Percent, PieChart, Receipt, TrendingUp, Users2, Wallet } from 'lucide-react'
import Card from '../../components/ui/Card'
import IconChip, { type IconChipColor } from '../../components/ui/IconChip'
import LoadError from '../../components/ui/LoadError'
import Skeleton from '../../components/ui/Skeleton'
import { useResource } from '../../hooks/useResource'
import { api } from '../../lib/api'
import { financeSummaryToPesos } from '../../lib/apiTypes'
import type { DemoFinanceSummary } from '../../lib/demoData'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

/** Panel del socio con datos reales: GET /finance/summary (mes en curso) y su reparto. */
export default function PartnerHome({ fullName }: { fullName: string }) {
  const load = useCallback(async () => financeSummaryToPesos(await api.get<DemoFinanceSummary>('/finance/summary')), [])
  const { data, isLoading, error, reload } = useResource(load)
  const firstName = fullName.split(' ')[0]
  // El resumen identifica a los socios por nombre completo.
  const mine = data?.partners.find((p) => fullName.toLowerCase().startsWith(p.name.toLowerCase()) || p.name.toLowerCase().startsWith(fullName.toLowerCase()))

  const metrics: { label: string; value: number; icon: typeof Wallet; chip: IconChipColor }[] = data
    ? [
        { label: 'Ingresos del mes', value: data.monthly_revenue, icon: TrendingUp, chip: 'green' },
        { label: 'Gastos del mes', value: data.monthly_expenses, icon: Receipt, chip: 'red' },
        { label: 'Nomina', value: data.payroll_total, icon: Users2, chip: 'amber' },
        { label: 'Utilidad neta', value: data.net_profit, icon: Wallet, chip: 'teal' },
      ]
    : []

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Hola, {firstName}</h1>
        <p className="mt-1 text-sm text-slate-500">Reporte de socio · Blue House Boxing · mes en curso</p>
      </div>

      {error && !data && <LoadError what="el reporte de socio" error={error} onRetry={reload} />}
      {isLoading && !data && <Skeleton className="h-32 w-full" />}

      {data && (
        <>
          <Card accentColor="var(--brand-navy)" className="mb-6 !bg-[var(--brand-navy)]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-300">Tu utilidad este mes</span>
              <PieChart strokeWidth={1.75} size={18} className="text-slate-300" aria-hidden="true" />
            </div>
            <p className="mb-1 text-3xl font-bold text-white">{mine ? money.format(mine.amount) : '—'}</p>
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-slate-300">
              {mine ? (
                <>
                  <Percent strokeWidth={1.75} size={14} aria-hidden="true" />
                  {mine.percentage}% de participacion sobre una utilidad neta de {money.format(data.net_profit)}
                </>
              ) : (
                'No encontramos tu participacion registrada todavia.'
              )}
            </p>
          </Card>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map(({ label, value, icon, chip }) => (
              <Card key={label}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase text-slate-500">{label}</span>
                  <IconChip icon={icon} color={chip} size="sm" />
                </div>
                <p className="text-xl font-semibold text-slate-900">{money.format(value)}</p>
              </Card>
            ))}
          </div>
        </>
      )}

      <p className="flex items-start gap-2.5 rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-500">
        <Info strokeWidth={1.75} size={15} className="mt-0.5 flex-shrink-0 text-slate-400" aria-hidden="true" />
        Cifras del mes en curso, consolidadas por el equipo administrativo. El reparto definitivo se confirma en el cierre mensual.
      </p>
    </div>
  )
}
