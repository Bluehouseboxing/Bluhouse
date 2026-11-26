import { useEffect, useState } from 'react'
import { Wallet, Receipt, Users2, TrendingUp, Check, X, FileDown, Printer } from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '../components/ui/Card'
import IconChip, { type IconChipColor } from '../components/ui/IconChip'
import Avatar from '../components/ui/Avatar'
import Skeleton, { SkeletonCard, SkeletonRow } from '../components/ui/Skeleton'
import PrintableReport, { printReport } from '../components/ui/PrintableReport'
import { useToast } from '../components/ui/Toast'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { api } from '../lib/api'
import { DEMO_MODE, withDemoFallback } from '../lib/demoMode'
import { financeSummaryToPesos } from '../lib/apiTypes'
import { downloadCsv } from '../lib/exportCsv'
import { DEMO_FINANCE, type DemoFinanceSummary, type DemoVoucher } from '../lib/demoData'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

async function fetchFinanceSummary(): Promise<DemoFinanceSummary> {
  // En modo real la API entrega centavos de COP: se convierte a pesos aqui, una sola vez.
  return withDemoFallback(
    async () => financeSummaryToPesos(await api.get<DemoFinanceSummary>('/finance/summary')),
    DEMO_FINANCE,
  )
}

export default function FinancePage() {
  const { showToast } = useToast()
  const { data: summary, error, reload } = useResource(fetchFinanceSummary)
  const [vouchers, setVouchers] = useState<DemoVoucher[]>([])
  const [resolvedVoucherIds, setResolvedVoucherIds] = useState<Record<string, 'APPROVED' | 'REJECTED'>>({})

  useEffect(() => {
    if (summary) setVouchers(summary.pending_vouchers)
  }, [summary])

  function handleExportCsv() {
    if (!summary) return
    downloadCsv('comprobantes-blue-house', [
      ...vouchers.map((voucher) => ({
        Tipo: 'Comprobante',
        Alumno_o_concepto: voucher.student_name,
        Detalle: voucher.concept,
        Monto: voucher.amount,
        Estado: resolvedVoucherIds[voucher.id] === 'APPROVED' ? 'Aprobado' : resolvedVoucherIds[voucher.id] === 'REJECTED' ? 'Rechazado' : 'Pendiente',
      })),
      { Tipo: 'Resumen', Alumno_o_concepto: 'Ingresos del mes', Detalle: '', Monto: summary.monthly_revenue, Estado: '' },
      { Tipo: 'Resumen', Alumno_o_concepto: 'Gastos del mes', Detalle: '', Monto: summary.monthly_expenses, Estado: '' },
      { Tipo: 'Resumen', Alumno_o_concepto: 'Nomina', Detalle: '', Monto: summary.payroll_total, Estado: '' },
      { Tipo: 'Resumen', Alumno_o_concepto: 'Utilidad neta', Detalle: '', Monto: summary.net_profit, Estado: '' },
    ])
  }

  // Aprobar un pago mueve dinero y extiende membresias: la UI solo se actualiza cuando el
  // backend confirma. Antes se mostraba el exito primero y se tragaba el error, de modo que
  // el dueño podia creer que aprobo un pago que nunca se registro. En modo demo no hay backend.
  const [busyVoucherIds, setBusyVoucherIds] = useState<Record<string, boolean>>({})

  async function resolveVoucher(voucher: DemoVoucher, decision: 'APPROVED' | 'REJECTED') {
    if (busyVoucherIds[voucher.id]) return
    setBusyVoucherIds((prev) => ({ ...prev, [voucher.id]: true }))
    try {
      if (!DEMO_MODE) {
        await api.post(`/finance/payments/${voucher.id}/${decision === 'APPROVED' ? 'approve' : 'reject'}`, {})
      }
      setResolvedVoucherIds((prev) => ({ ...prev, [voucher.id]: decision }))
      showToast(
        decision === 'APPROVED'
          ? `Comprobante de ${voucher.student_name} aprobado.`
          : `Comprobante de ${voucher.student_name} rechazado.`,
        decision === 'APPROVED' ? 'success' : 'error',
      )
    } catch {
      showToast(`No se pudo ${decision === 'APPROVED' ? 'aprobar' : 'rechazar'} el comprobante de ${voucher.student_name}. Intenta de nuevo.`, 'error')
    } finally {
      setBusyVoucherIds((prev) => ({ ...prev, [voucher.id]: false }))
    }
  }

  if (!summary && error) {
    return (
      <div>
        <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Finanzas</h1>
        <LoadError what="las finanzas" error={error} onRetry={reload} />
      </div>
    )
  }

  if (!summary) {
    return (
      <div>
        <Skeleton className="mb-6 h-7 w-32" />
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <Card>
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </Card>
      </div>
    )
  }

  const kpis: { label: string; value: string; icon: typeof Wallet; accent: string; chipColor: IconChipColor }[] = [
    { label: 'Ingresos del mes', value: money.format(summary.monthly_revenue), icon: Wallet, accent: 'var(--risk-green)', chipColor: 'green' },
    { label: 'Gastos del mes', value: money.format(summary.monthly_expenses), icon: Receipt, accent: 'var(--risk-red)', chipColor: 'red' },
    { label: 'Nomina', value: money.format(summary.payroll_total), icon: Users2, accent: 'var(--risk-yellow)', chipColor: 'amber' },
    { label: 'Utilidad neta', value: money.format(summary.net_profit), icon: TrendingUp, accent: 'var(--brand-primary)', chipColor: 'blue' },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Finanzas</h1>
        <div className="flex gap-2 print:hidden">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <FileDown strokeWidth={1.75} size={14} />
            Exportar CSV
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={printReport}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Printer strokeWidth={1.75} size={14} />
            Imprimir / PDF
          </motion.button>
        </div>
      </div>

      <PrintableReport title="Cierre financiero - Blue House Boxing" subtitle="Ingresos, comprobantes y reparto de socios del mes">

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, accent, chipColor }) => (
          <Card key={label} accentColor={accent} className="transition-shadow hover:shadow-md">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">{label}</span>
              <IconChip icon={Icon} color={chipColor} size="sm" />
            </div>
            <p className="text-xl font-semibold text-slate-900">{value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={Receipt} color="amber" size="sm" />
            <p className="text-sm font-medium text-slate-900">Comprobantes pendientes de aprobar</p>
          </div>
          <div className="divide-y divide-slate-100">
            {vouchers.map((voucher) => {
              const decision = resolvedVoucherIds[voucher.id]
              return (
                <div key={voucher.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={voucher.student_name} size={32} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{voucher.student_name}</p>
                      <p className="text-xs text-slate-500">
                        {voucher.concept} · {money.format(voucher.amount)}
                      </p>
                    </div>
                  </div>
                  {decision ? (
                    <span
                      className="text-xs font-medium"
                      style={{ color: decision === 'APPROVED' ? 'var(--risk-green)' : 'var(--risk-red)' }}
                    >
                      {decision === 'APPROVED' ? 'Aprobado' : 'Rechazado'}
                    </span>
                  ) : (
                    <div className="flex gap-2">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={() => resolveVoucher(voucher, 'APPROVED')}
                        disabled={busyVoucherIds[voucher.id]}
                        className="flex min-h-10 items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-[var(--risk-green)] hover:text-[#0a7a4b] disabled:cursor-wait disabled:opacity-50"
                      >
                        <Check strokeWidth={1.75} size={12} />
                        Aprobar
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={() => resolveVoucher(voucher, 'REJECTED')}
                        disabled={busyVoucherIds[voucher.id]}
                        className="flex min-h-10 items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-[var(--risk-red)] hover:text-[#b3261e] disabled:cursor-wait disabled:opacity-50"
                      >
                        <X strokeWidth={1.75} size={12} />
                        Rechazar
                      </motion.button>
                    </div>
                  )}
                </div>
              )
            })}
            {vouchers.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
                <IconChip icon={Receipt} color="green" size="lg" />
                <p className="text-sm">No hay comprobantes pendientes.</p>
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={Users2} color="navy" size="sm" />
            <p className="text-sm font-medium text-slate-900">Reparto de socios</p>
          </div>
          <div className="space-y-3">
            {summary.partners.map((partner) => (
              <div key={partner.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar name={partner.name} size={24} />
                    <span className="truncate font-medium text-slate-900">{partner.name}</span>
                  </span>
                  <span className="text-slate-500">{partner.percentage}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${partner.percentage}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">{money.format(partner.amount)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
      </PrintableReport>
    </div>
  )
}
