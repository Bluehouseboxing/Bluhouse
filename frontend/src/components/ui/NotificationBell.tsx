import { DEMO_MODE } from '../../lib/demoMode'
import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, BellOff, Banknote, AlertTriangle, UserPlus, CalendarClock, Star, Dumbbell, Clock3 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DEMO_NOTIFICATIONS } from '../../lib/demoData'
import type { DemoNotification } from '../../lib/demoData'
import { useAuth } from '../../hooks/useAuth'
import { useResource } from '../../hooks/useResource'
import { api } from '../../lib/api'
import type { ApiNotification } from '../../lib/apiTypes'
import IconChip from './IconChip'
import type { IconChipColor } from './IconChip'

function readStored(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

/** Icono + color de IconChip segun el tipo de notificacion. */
const KIND_META: Record<DemoNotification['kind'], { icon: LucideIcon; color: IconChipColor }> = {
  PAYMENT: { icon: Banknote, color: 'green' },
  RISK: { icon: AlertTriangle, color: 'red' },
  LEAD: { icon: UserPlus, color: 'blue' },
  BOOKING: { icon: CalendarClock, color: 'purple' },
  RATING: { icon: Star, color: 'amber' },
  CLASS_REMINDER: { icon: Dumbbell, color: 'teal' },
  MEMBERSHIP: { icon: Clock3, color: 'amber' },
  SCHEDULE: { icon: CalendarClock, color: 'purple' },
}

/**
 * "hace X" en español sin libreria nueva - calculo simple por diferencia de
 * milisegundos, igual de espiritu a los helpers de fecha ya usados en demoData.ts.
 */
function relativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const minutes = Math.floor(diffMs / (1000 * 60))
  if (minutes < 1) return 'hace un momento'
  if (minutes < 60) return `hace ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  const days = Math.floor(hours / 24)
  return `hace ${days} ${days === 1 ? 'dia' : 'dias'}`
}

/**
 * Campanita de notificaciones del header: badge con el conteo de no leidas y
 * un panel desplegable (mismo patron de animacion que DemoRoleSwitcher) con el
 * listado de DEMO_NOTIFICATIONS. El estado de "leido" es local a la sesion -
 * no hay backend de notificaciones todavia.
 */
export default function NotificationBell() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  // Filtrado por audience: cada rol solo ve lo que le corresponde (un alumno
  // no debe ver pagos/leads/riesgo de otros alumnos). Recalcula si el rol
  // cambia en caliente (DemoRoleSwitcher cambia de usuario sin recargar).
  // Modo real: avisos derivados por la API (GET /notifications). "Leido" es por navegador (localStorage).
  const loadReal = useCallback(() => api.get<ApiNotification[]>('/notifications'), [])
  const real = useResource(loadReal, !DEMO_MODE && !!user)
  const { reload } = real
  const storageKey = `bh:notif-read:${user?.id ?? 'anon'}`
  const [readIds, setReadIds] = useState<Set<string>>(() => readStored(storageKey))
  useEffect(() => setReadIds(readStored(storageKey)), [storageKey])

  // Se refresca al abrir la app y cada minuto (sin parpadeo: los datos previos se conservan).
  useEffect(() => {
    if (DEMO_MODE) return
    const id = window.setInterval(reload, 60_000)
    return () => window.clearInterval(id)
  }, [reload])

  const [demoNotifications, setDemoNotifications] = useState<DemoNotification[]>([])
  useEffect(() => {
    if (!DEMO_MODE) return
    setDemoNotifications(DEMO_NOTIFICATIONS.filter((n) => !user || n.audience.includes(user.role)))
  }, [user?.role])

  const notifications: DemoNotification[] = DEMO_MODE
    ? demoNotifications
    : (real.data ?? []).map((n) => ({ ...n, read: readIds.has(n.id), audience: [] }))

  const unreadCount = notifications.filter((n) => !n.read).length
  const sorted = [...notifications].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )

  // Cierra el panel al hacer click afuera (igual que el overlay de Modal, pero
  // sin backdrop visible porque es un dropdown anclado, no un modal centrado).
  useEffect(() => {
    if (!open) return
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement
      if (!target.closest('[data-notification-bell]')) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  function markAllAsRead() {
    if (DEMO_MODE) {
      setDemoNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      return
    }
    const next = new Set([...readIds, ...notifications.map((n) => n.id)])
    setReadIds(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next].slice(-200)))
    } catch {
      /* sin almacenamiento (modo privado): se queda en memoria */
    }
  }

  return (
    <div className="relative" data-notification-bell>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notificaciones"
        className="relative rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100"
      >
        <Bell strokeWidth={1.75} size={20} />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <span className="text-sm font-semibold text-slate-900">Notificaciones</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-xs font-medium text-[var(--brand-primary)] transition-opacity hover:opacity-80"
                >
                  Marcar todas como leidas
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {real.error && !real.data && !DEMO_MODE ? (
                <div role="alert" className="px-4 py-8 text-center">
                  <p className="text-sm text-slate-500">No pudimos cargar las notificaciones.</p>
                  <button type="button" onClick={reload} className="mt-2 min-h-[44px] text-sm font-semibold text-[var(--brand-primary)]">
                    Reintentar
                  </button>
                </div>
              ) : sorted.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                  <BellOff strokeWidth={1.75} size={28} className="text-slate-300" />
                  <p className="text-sm text-slate-400">No tienes notificaciones</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {sorted.map((notification) => {
                    const meta = KIND_META[notification.kind]
                    return (
                      <li
                        key={notification.id}
                        className={`flex gap-3 px-4 py-3 ${notification.read ? '' : 'bg-[var(--brand-primary)]/5'}`}
                      >
                        <IconChip icon={meta.icon} color={meta.color} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-900">{notification.title}</p>
                            {!notification.read && (
                              <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-[var(--brand-primary)]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{notification.description}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{relativeTime(notification.created_at)}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
