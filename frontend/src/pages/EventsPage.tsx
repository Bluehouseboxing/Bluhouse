import { useState } from 'react'
import { Swords, MapPin, Ticket } from 'lucide-react'
import { motion } from 'framer-motion'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import Skeleton from '../components/ui/Skeleton'
import TicketsModal from '../components/events/TicketsModal'
import { api } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import { DEMO_EVENTS, type DemoEvent } from '../lib/demoData'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

// Forma real de GET /events (ver EventResponse/TicketTierResponse del
// backend): nombres de campo distintos a DemoEvent (price_cents en vez de
// price, total_quantity en vez de capacity, name en vez de label, y SIN
// `type` -- el backend no clasifica boletas en GENERAL/RINGSIDE/PELEADOR,
// solo tienen un nombre libre). Sin este adaptador, `event.ticket_types.map`
// ni siquiera existia en la respuesta real y tumbaba el componente entero.
interface RealTicketTier {
  id: string
  name: string
  price_cents: number
  total_quantity: number
  sold: number
}

interface RealEvent {
  id: string
  name: string
  venue: string | null
  starts_at: string
  ticket_types: RealTicketTier[]
}

function mapRealEventToDemoEvent(event: RealEvent): DemoEvent {
  return {
    id: event.id,
    name: event.name,
    venue: event.venue ?? '',
    starts_at: event.starts_at,
    ticket_types: event.ticket_types.map((tier) => ({
      // `type` solo se usa como React key en EventsPage -- el backend no
      // clasifica boletas en GENERAL/RINGSIDE/PELEADOR, el cast es seguro.
      type: tier.id as DemoEvent['ticket_types'][number]['type'],
      label: tier.name,
      price: tier.price_cents,
      sold: tier.sold,
      capacity: tier.total_quantity,
    })),
  }
}

async function fetchEvents(): Promise<DemoEvent[]> {
  const real = await withDemoFallback(() => api.get<RealEvent[]>('/events'), null)
  return real === null ? DEMO_EVENTS : real.map(mapRealEventToDemoEvent)
}

export default function EventsPage() {
  const { data: events, error, reload } = useResource(fetchEvents)
  const [ticketsEvent, setTicketsEvent] = useState<DemoEvent | null>(null)

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Eventos</h1>

      {error && !events && <LoadError what="los eventos" error={error} onRetry={reload} />}

      {events === null && !error && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="mb-2 h-4 w-48" />
              <Skeleton className="mb-4 h-3 w-36" />
              <Skeleton className="mb-3 h-2 w-full rounded-full" />
              <Skeleton className="mb-3 h-2 w-full rounded-full" />
              <Skeleton className="h-2 w-full rounded-full" />
            </Card>
          ))}
        </div>
      )}

      {events !== null && events.length === 0 && (
        <Card className="max-w-sm">
          <div className="flex flex-col items-center gap-3 py-8 text-center text-slate-500">
            <IconChip icon={Swords} color="slate" size="lg" />
            <p className="text-sm">No hay eventos proximos.</p>
          </div>
        </Card>
      )}

      {events && events.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {events.map((event) => (
            <Card key={event.id} accentColor="var(--brand-primary)" className="transition-shadow hover:shadow-md">
              <div className="mb-3 flex items-center gap-2.5">
                <IconChip icon={Swords} color="purple" size="sm" />
                <p className="text-sm font-semibold text-slate-900">{event.name}</p>
              </div>
              <p className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin strokeWidth={1.75} size={12} />
                {event.venue} ·{' '}
                {new Date(event.starts_at).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>

              <div className="space-y-3">
                {event.ticket_types.map((tier) => {
                  const ratio = tier.capacity > 0 ? tier.sold / tier.capacity : 0
                  return (
                    <div key={tier.type}>
                      <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                        <span className="font-medium">{tier.label}</span>
                        <span>
                          {tier.sold}/{tier.capacity} vendidas
                          {tier.price > 0 ? ` · ${money.format(tier.price)}` : ' · cortesia'}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[var(--brand-primary)] transition-all"
                          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-5 flex gap-2">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setTicketsEvent(event)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Ticket strokeWidth={1.75} size={13} />
                  Ver boletas
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  className="flex-1 rounded-lg bg-[var(--brand-primary)] py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                >
                  Vender boleta
                </motion.button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <TicketsModal event={ticketsEvent} onClose={() => setTicketsEvent(null)} />
    </div>
  )
}
