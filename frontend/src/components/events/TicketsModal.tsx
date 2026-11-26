import { DEMO_MODE } from '../../lib/demoMode'
import { useEffect, useState } from 'react'
import { ArrowLeft, QrCode, Ticket as TicketIcon } from 'lucide-react'
import Modal from '../ui/Modal'
import IconChip from '../ui/IconChip'
import FakeQr from '../ui/FakeQr'
import { DEMO_TICKETS, type DemoEvent, type DemoTicket, type TicketStatus } from '../../lib/demoData'

const STATUS_LABEL: Record<TicketStatus, { label: string; color: string; bg: string }> = {
  RESERVADA: { label: 'Reservada', color: 'var(--risk-yellow)', bg: 'rgba(245, 158, 11, 0.12)' },
  PAGADA: { label: 'Pagada', color: 'var(--risk-green)', bg: 'rgba(16, 185, 129, 0.12)' },
  ESCANEADA: { label: 'Escaneada', color: 'var(--brand-primary)', bg: 'rgba(30, 79, 235, 0.1)' },
}

interface TicketsModalProps {
  event: DemoEvent | null
  onClose: () => void
}

/** Modal "Ver boletas": lista de boletas vendidas; al hacer click en una se ve su preview con QR. */
export default function TicketsModal({ event, onClose }: TicketsModalProps) {
  const [selectedTicket, setSelectedTicket] = useState<DemoTicket | null>(null)

  useEffect(() => {
    setSelectedTicket(null)
  }, [event?.id])

  const tickets = event && DEMO_MODE ? DEMO_TICKETS.filter((t) => t.event_id === event.id) : []

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title={selectedTicket ? 'Vista previa de boleta' : event ? `Boletas · ${event.name}` : 'Boletas'}
    >
      {event && !selectedTicket && (
        <div className="divide-y divide-slate-100">
          {tickets.map((ticket) => {
            const status = STATUS_LABEL[ticket.status]
            return (
              <button
                key={ticket.id}
                type="button"
                onClick={() => setSelectedTicket(ticket)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <IconChip icon={TicketIcon} color="blue" size="sm" shape="circle" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{ticket.buyer_name}</p>
                    <p className="text-xs text-slate-500">{ticket.type}</p>
                  </div>
                </div>
                <span
                  className="flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium"
                  style={{ color: status.color, backgroundColor: status.bg }}
                >
                  {status.label}
                </span>
              </button>
            )
          })}
          {tickets.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
              <IconChip icon={TicketIcon} color="slate" size="lg" />
              <p className="text-sm">Todavia no se han vendido boletas para este evento.</p>
            </div>
          )}
        </div>
      )}

      {event && selectedTicket && (
        <div>
          <button
            type="button"
            onClick={() => setSelectedTicket(null)}
            className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[var(--brand-primary)]"
          >
            <ArrowLeft strokeWidth={1.75} size={14} />
            Volver a la lista
          </button>

          <div className="rounded-2xl bg-gradient-to-br from-[var(--brand-navy)] to-[var(--brand-primary)] p-5 text-white">
            <p className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/70">
              <QrCode strokeWidth={1.75} size={12} />
              Boleta digital
            </p>
            <p className="mb-3 text-base font-semibold">{event.name}</p>

            <div className="flex items-center gap-4 rounded-xl bg-white/10 p-4">
              <FakeQr seed={selectedTicket.id} size={104} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{selectedTicket.buyer_name}</p>
                <p className="text-xs text-white/70">{selectedTicket.type}</p>
                <p
                  className="mt-2 inline-block rounded-full px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    color: STATUS_LABEL[selectedTicket.status].color,
                    backgroundColor: '#ffffff',
                  }}
                >
                  {STATUS_LABEL[selectedTicket.status].label}
                </p>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-white/60">ID de boleta: {selectedTicket.id}</p>
          </div>
        </div>
      )}
    </Modal>
  )
}
