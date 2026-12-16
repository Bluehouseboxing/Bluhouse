import { useCallback, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import { Phone, Plus } from 'lucide-react'
import { motion } from 'framer-motion'
import Avatar from '../components/ui/Avatar'
import Modal from '../components/ui/Modal'
import Skeleton from '../components/ui/Skeleton'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { useToast } from '../components/ui/Toast'
import { api, ApiError } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import { DEMO_LEADS, LEAD_CHANNEL_LABEL, type DemoLead, type LeadChannel, type LeadStatus } from '../lib/demoData'

const MANUAL_CHANNELS: LeadChannel[] = ['WHATSAPP', 'INSTAGRAM', 'REFERIDO', 'WALK_IN', 'MANUAL']

const COLUMNS: { status: LeadStatus; label: string; accent: string }[] = [
  { status: 'NEW', label: 'Nuevo', accent: 'var(--brand-primary)' },
  { status: 'CONTACTED', label: 'Contactado', accent: '#7c3aed' },
  { status: 'QUOTED', label: 'Cotizado', accent: '#0891b2' },
  { status: 'TRIAL_SCHEDULED', label: 'Clase de prueba', accent: 'var(--risk-yellow)' },
  { status: 'WON', label: 'Ganado', accent: 'var(--risk-green)' },
  { status: 'LOST', label: 'Perdido', accent: 'var(--risk-red)' },
]

function timeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const hours = Math.round(diffMs / (1000 * 60 * 60))
  if (hours < 1) return 'hace minutos'
  if (hours < 24) return `hace ${hours}h`
  return `hace ${Math.round(hours / 24)}d`
}

async function fetchLeads(): Promise<DemoLead[]> {
  return withDemoFallback(() => api.get<DemoLead[]>('/crm/leads'), DEMO_LEADS)
}

const NO_LEADS: DemoLead[] = []

export default function CrmPage() {
  const { showToast } = useToast()
  const { data: leadsData, setData: setLeadsData, isLoading, error, reload } = useResource(fetchLeads)
  const leads = leadsData ?? NO_LEADS
  const setLeads = useCallback(
    (update: (prev: DemoLead[]) => DemoLead[]) => setLeadsData((prev) => update(prev ?? NO_LEADS)),
    [setLeadsData],
  )
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<LeadStatus | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addName, setAddName] = useState('')
  const [addPhone, setAddPhone] = useState('')
  const [addChannel, setAddChannel] = useState<LeadChannel>('WHATSAPP')
  const [addError, setAddError] = useState<string | null>(null)
  const [isSubmittingLead, setIsSubmittingLead] = useState(false)

  async function handleDrop(event: DragEvent<HTMLDivElement>, status: LeadStatus) {
    event.preventDefault()
    setDragOverStatus(null)
    const leadId = event.dataTransfer.getData('text/plain') || draggedLeadId
    if (!leadId) return
    const lead = leads.find((l) => l.id === leadId)
    if (!lead || lead.status === status) {
      setDraggedLeadId(null)
      return
    }
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)))
    setDraggedLeadId(null)
    const columnLabel = COLUMNS.find((c) => c.status === status)?.label ?? status
    showToast(`${lead.full_name} se movio a "${columnLabel}".`, 'success')

    // Best-effort: el movimiento ya se ve en pantalla (optimista). Si el
    // backend real esta disponible lo persiste; si no (modo demo, un COACH
    // sin permiso para mover -- PATCH es SUPERADMIN/PARTNER-only en el
    // backend, o cualquier otro fallo de red), se queda solo visual sin
    // romper la interaccion ni revertir el drag.
    try {
      await api.patch(`/crm/leads/${leadId}/status`, { status })
    } catch {
      // silencioso a proposito, ver comentario arriba.
    }
  }

  async function handleAddLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAddError(null)
    if (!addName.trim() || !addPhone.trim()) {
      setAddError('Nombre y telefono son obligatorios.')
      return
    }
    setIsSubmittingLead(true)
    try {
      const created = await api.post<DemoLead>('/crm/leads', {
        full_name: addName.trim(),
        phone_e164: addPhone.trim(),
        channel: addChannel,
      })
      setLeads((prev) => [created, ...prev])
      showToast(`${created.full_name} se agrego al CRM.`, 'success')
      setAddOpen(false)
      setAddName('')
      setAddPhone('')
      setAddChannel('WHATSAPP')
    } catch (err) {
      if (err instanceof ApiError) {
        setAddError('No se pudo crear el lead. Verifica los datos.')
      } else {
        // Sin backend real disponible (modo demo): lo agregamos localmente
        // igual, para que el flujo se vea completo en la presentacion.
        const localLead: DemoLead = {
          id: `local-${Date.now()}`,
          full_name: addName.trim(),
          phone_e164: addPhone.trim(),
          channel: addChannel,
          status: 'NEW',
          updated_at: new Date().toISOString(),
        }
        setLeads((prev) => [localLead, ...prev])
        showToast(`${localLead.full_name} se agrego al CRM (vista previa).`, 'success')
        setAddOpen(false)
        setAddName('')
        setAddPhone('')
        setAddChannel('WHATSAPP')
      }
    } finally {
      setIsSubmittingLead(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">CRM</h1>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
        >
          <Plus strokeWidth={1.75} size={14} />
          Agregar lead
        </motion.button>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Agregar lead">
        <form onSubmit={handleAddLead} className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nombre completo</label>
            <input
              required
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Telefono</label>
            <input
              required
              type="tel"
              placeholder="+573001234567"
              value={addPhone}
              onChange={(e) => setAddPhone(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Canal</label>
            <select
              value={addChannel}
              onChange={(e) => setAddChannel(e.target.value as LeadChannel)}
              className="input"
            >
              {MANUAL_CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {LEAD_CHANNEL_LABEL[channel]}
                </option>
              ))}
            </select>
          </div>
          {addError && <p className="text-sm text-[var(--risk-red)]">{addError}</p>}
          <motion.button
            type="submit"
            disabled={isSubmittingLead}
            whileTap={{ scale: 0.97 }}
            className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isSubmittingLead ? 'Guardando...' : 'Agregar lead'}
          </motion.button>
        </form>
      </Modal>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-2 sm:grid-cols-2 lg:grid-cols-[repeat(6,minmax(13rem,1fr))]">
          {COLUMNS.map((column) => (
            <div key={column.status} className="rounded-xl p-2">
              <Skeleton className="mb-2 h-3 w-20" />
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-2xl" />
                <Skeleton className="h-16 w-full rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
      ) : error && !leadsData ? (
        <LoadError what="los leads" error={error} onRetry={reload} />
      ) : (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-2 sm:grid-cols-2 lg:grid-cols-[repeat(6,minmax(13rem,1fr))]">
          {COLUMNS.map((column) => {
            const columnLeads = leads.filter((lead) => lead.status === column.status)
            const isDragOver = dragOverStatus === column.status
            return (
              <div
                key={column.status}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOverStatus(column.status)
                }}
                onDragLeave={() => setDragOverStatus((s) => (s === column.status ? null : s))}
                onDrop={(e) => handleDrop(e, column.status)}
                className={`rounded-xl p-2 transition-colors ${isDragOver ? 'bg-slate-100' : ''}`}
              >
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
                  <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: column.accent }} />
                  {column.label} ({columnLeads.length})
                </p>
                <div className="min-h-[60px] space-y-2">
                  {columnLeads.map((lead) => (
                    // El drag nativo (draggable/onDragStart) vive en el div exterior porque
                    // motion.div reserva esas props para su propio gesto de arrastre; la
                    // animacion de layout/hover se aplica en el motion.div interno.
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', lead.id)
                        setDraggedLeadId(lead.id)
                      }}
                      onDragEnd={() => setDraggedLeadId(null)}
                      className="cursor-grab active:cursor-grabbing"
                    >
                      <motion.div
                        layout
                        layoutId={lead.id}
                        whileHover={{ scale: 1.02 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-2xl bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          <Avatar name={lead.full_name} size={28} />
                          <p className="min-w-0 truncate text-sm font-medium text-slate-900">{lead.full_name}</p>
                        </div>
                        <p className="mb-1.5 flex items-center gap-1 text-xs text-slate-500">
                          <Phone strokeWidth={1.75} size={11} />
                          {lead.phone_e164}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{LEAD_CHANNEL_LABEL[lead.channel]}</span>
                          <span>{timeAgo(lead.updated_at)}</span>
                        </div>
                      </motion.div>
                    </div>
                  ))}
                  {columnLeads.length === 0 && <p className="text-xs text-slate-400">Sin leads</p>}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
