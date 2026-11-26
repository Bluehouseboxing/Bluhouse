import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Search,
  FileDown,
  Printer,
  ShieldCheck,
  History,
  Wallet,
  CalendarClock,
  Landmark,
  LogIn,
  Ticket,
  type LucideIcon,
} from 'lucide-react'
import Card from '../components/ui/Card'
import IconChip, { type IconChipColor } from '../components/ui/IconChip'
import Avatar from '../components/ui/Avatar'
import PrintableReport, { printReport } from '../components/ui/PrintableReport'
import Skeleton from '../components/ui/Skeleton'
import { downloadCsv } from '../lib/exportCsv'
import { api } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { DEMO_AUDIT_LOG, ROLE_LABEL_ES, type DemoAuditEntry } from '../lib/demoData'

async function fetchAuditLog(): Promise<DemoAuditEntry[]> {
  return withDemoFallback(() => api.get<DemoAuditEntry[]>('/audit-logs'), DEMO_AUDIT_LOG)
}

type ActionCategory = 'ALL' | 'PAYMENT' | 'BOOKING' | 'CLOSING' | 'ACCESS' | 'EVENT'

const CATEGORY_FILTERS: { value: ActionCategory; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'PAYMENT', label: 'Pagos' },
  { value: 'BOOKING', label: 'Reservas / Clases' },
  { value: 'CLOSING', label: 'Cierre financiero' },
  { value: 'ACCESS', label: 'Accesos' },
  { value: 'EVENT', label: 'Eventos' },
]

/** Agrupa cada valor crudo de `action` del backend en una categoria de filtro rapido. */
function categoryOf(action: string): ActionCategory {
  if (action.startsWith('PAYMENT_')) return 'PAYMENT'
  if (action.startsWith('BOOKING_') || action.startsWith('CLASS_SESSION_')) return 'BOOKING'
  if (action.startsWith('MONTHLY_CLOSING_')) return 'CLOSING'
  if (action.startsWith('LOGIN_')) return 'ACCESS'
  if (action.startsWith('TICKET_')) return 'EVENT'
  return 'ALL'
}

/** Traduccion legible de cada `action` del backend (tabla audit_logs) al español. */
const ACTION_LABEL_ES: Record<string, string> = {
  PAYMENT_APPROVED: 'Aprobó un pago',
  PAYMENT_REJECTED: 'Rechazó un pago',
  BOOKING_CHECKED_IN: 'Registró check-in',
  MONTHLY_CLOSING_CREATED: 'Generó el cierre mensual',
  CLASS_SESSION_CREATED: 'Creó una clase',
  LOGIN_SUCCESS: 'Inició sesión',
  TICKET_SCANNED: 'Escaneó una boleta',
}

function actionLabel(action: string): string {
  return ACTION_LABEL_ES[action] ?? action
}

const ACTION_ICON: Record<ActionCategory, { icon: LucideIcon; color: IconChipColor }> = {
  ALL: { icon: History, color: 'slate' },
  PAYMENT: { icon: Wallet, color: 'green' },
  BOOKING: { icon: CalendarClock, color: 'blue' },
  CLOSING: { icon: Landmark, color: 'navy' },
  ACCESS: { icon: LogIn, color: 'purple' },
  EVENT: { icon: Ticket, color: 'amber' },
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function roleLabel(role: string): string {
  return ROLE_LABEL_ES[role as keyof typeof ROLE_LABEL_ES] ?? role
}

const NO_AUDIT: DemoAuditEntry[] = []

export default function AuditLogPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<ActionCategory>('ALL')
  const { data, isLoading, error, reload } = useResource(fetchAuditLog)
  const auditLog = data ?? NO_AUDIT

  const sortedLog = useMemo(
    () => [...auditLog].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [auditLog],
  )

  const filteredLog = useMemo(() => {
    const term = search.trim().toLowerCase()
    return sortedLog.filter((entry) => {
      if (category !== 'ALL' && categoryOf(entry.action) !== category) return false
      if (term) {
        const haystack = `${entry.actor_name} ${entry.entity_label} ${entry.action}`.toLowerCase()
        if (!haystack.includes(term)) return false
      }
      return true
    })
  }, [sortedLog, search, category])

  function handleExportCsv() {
    downloadCsv(
      'bitacora-auditoria-blue-house',
      filteredLog.map((entry) => ({
        Fecha: entry.created_at,
        Usuario: entry.actor_name,
        Rol: roleLabel(entry.actor_role),
        IP: entry.actor_ip,
        Accion: actionLabel(entry.action),
        Detalle: entry.entity_label,
      })),
    )
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Bitacora de auditoria</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Registro inmutable de quien hizo que, cuando y desde donde. Ninguna accion sensible (pagos, cierres,
            accesos) se puede borrar ni editar una vez queda registrada.
          </p>
        </div>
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

      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <div className="relative flex-1 min-w-[220px]">
          <Search strokeWidth={1.75} size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por usuario, accion o detalle..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-[var(--brand-primary)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setCategory(filter.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                category === filter.value
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <PrintableReport
        title="Bitacora de auditoria - Blue House Boxing"
        subtitle={`Filtro: ${CATEGORY_FILTERS.find((f) => f.value === category)?.label ?? 'Todos'} · ${filteredLog.length} eventos`}
      >
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3 font-medium">Usuario</th>
                <th className="py-2 pr-3 font-medium">IP</th>
                <th className="py-2 pr-3 font-medium">Accion</th>
                <th className="py-2 pr-3 font-medium">Detalle</th>
                <th className="py-2 pr-3 font-medium">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-3" colSpan={5}>
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))}
              {!isLoading && filteredLog.map((entry: DemoAuditEntry, index) => {
                const { icon, color } = ACTION_ICON[categoryOf(entry.action)]
                return (
                  <motion.tr
                    key={entry.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.3) }}
                    className="transition-colors hover:bg-slate-50"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={entry.actor_name} size={30} />
                        <div>
                          <p className="font-medium text-slate-900">{entry.actor_name}</p>
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                            {roleLabel(entry.actor_role)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">{entry.actor_ip}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <IconChip icon={icon} color={color} size="sm" />
                        <span className="text-slate-700">{actionLabel(entry.action)}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{entry.entity_label}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">{formatDateTime(entry.created_at)}</td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
          {error && !data && (
            <div className="p-4">
              <LoadError what="el registro de auditoria" error={error} onRetry={reload} />
            </div>
          )}
          {!isLoading && !error && filteredLog.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-slate-500">
              <IconChip icon={ShieldCheck} color="slate" size="lg" />
              <p className="text-sm">No hay eventos que coincidan con el filtro.</p>
            </div>
          )}
        </Card>
      </PrintableReport>
    </div>
  )
}
