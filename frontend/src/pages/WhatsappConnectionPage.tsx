import { MessageCircle, CheckCircle2, XCircle } from 'lucide-react'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import Avatar from '../components/ui/Avatar'
import EmptyState from '../components/ui/EmptyState'
import { BellArt } from '../components/ui/illustrations'
import { api } from '../lib/api'
import { withDemoFallback } from '../lib/demoMode'
import LoadError from '../components/ui/LoadError'
import { useResource } from '../hooks/useResource'
import { DEMO_WHATSAPP, type DemoWhatsappStatus } from '../lib/demoData'

async function fetchWhatsappStatus(): Promise<DemoWhatsappStatus> {
  return withDemoFallback(() => api.get<DemoWhatsappStatus>('/whatsapp/status'), DEMO_WHATSAPP)
}

export default function WhatsappConnectionPage() {
  const { data: status, error, reload } = useResource(fetchWhatsappStatus)

  return (
    <div>
      <h1 className="mb-6 page-title">Conexion WhatsApp</h1>

      {error && !status && <LoadError what="el estado de WhatsApp" error={error} onRetry={reload} />}
      {status === null && !error && <p className="text-sm text-slate-500">Consultando estado...</p>}

      {status && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-2">
            {status.connected ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <IconChip icon={CheckCircle2} color="green" size="lg" shape="circle" />
                <p className="text-sm font-medium text-slate-900">WhatsApp conectado</p>
                <p className="text-xs text-slate-500">{status.phone_e164}</p>

                <div className="mt-5 flex w-full gap-2">
                  <button
                    title="Deshabilitado en modo demo"
                    disabled
                    className="flex-1 cursor-not-allowed rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-400"
                  >
                    Desconectar
                  </button>
                  <button
                    title="Deshabilitado en modo demo"
                    disabled
                    className="flex-1 cursor-not-allowed rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-400"
                  >
                    Generar nuevo QR
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <IconChip icon={XCircle} color="red" size="lg" shape="circle" />
                <p className="text-sm text-slate-700">WhatsApp desconectado</p>
                {status.qr_image_base64 ? (
                  <img
                    src={`data:image/png;base64,${status.qr_image_base64}`}
                    alt="QR de vinculacion de WhatsApp"
                    className="h-48 w-48 rounded-lg border border-slate-200"
                  />
                ) : (
                  <p className="text-xs text-slate-400">Esperando codigo QR...</p>
                )}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-3">
            <div className="mb-4 flex items-center gap-2.5">
              <IconChip icon={MessageCircle} color="teal" size="sm" />
              <p className="text-sm font-medium text-slate-900">Ultimos mensajes enviados</p>
            </div>
            {status.last_messages.length === 0 && (
              <EmptyState art={BellArt} title="Aun no se han enviado mensajes" description="Cuando WhatsApp este conectado, aqui veras los ultimos recordatorios y confirmaciones enviados." />
            )}
            <div className="divide-y divide-slate-100">
              {status.last_messages.map((message) => (
                <div key={message.id} className="flex items-start gap-3 py-3">
                  <Avatar name={message.to_name} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900">{message.to_name}</p>
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: message.status === 'LEIDO' ? 'var(--risk-green)' : 'var(--brand-primary)' }}
                      >
                        {message.status === 'LEIDO' ? 'Leido' : 'Enviado'}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500">{message.text}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(message.sent_at).toLocaleString('es-CO', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
