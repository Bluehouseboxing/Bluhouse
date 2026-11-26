import {
  CalendarCheck,
  CalendarDays,
  LayoutDashboard,
  MessageCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  User,
  Users,
  Wallet,
  X,
  type LucideIcon,
  Receipt,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import BhbLogo from '../ui/BhbLogo'
import Avatar from '../ui/Avatar'
import gymConfig from '../../config/gym.config'
import { useAuth, type Role } from '../../hooks/useAuth'
import { useDemoDataActive } from '../../lib/demoMode'
import { ROLE_LABEL_ES } from '../../lib/demoData'

interface NavItem {
  to: string
  label: string
  /** Icono de linea unico (lucide), mismo trazo en todo el menu: consistente entre sistemas. */
  icon: LucideIcon
  roles?: Role[]
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/clases', label: 'Calendario', icon: CalendarDays },
  { to: '/reservas', label: 'Reservas', icon: CalendarCheck, roles: ['STUDENT'] },
  { to: '/pagos', label: 'Mis pagos', icon: Receipt, roles: ['STUDENT'] },
  { to: '/alumnos', label: 'Alumnos', icon: Users, roles: ['SUPERADMIN', 'PARTNER', 'COACH'] },
  { to: '/crm', label: 'CRM', icon: Target, roles: ['SUPERADMIN', 'COACH'] },
  { to: '/finanzas', label: 'Finanzas', icon: Wallet, roles: ['SUPERADMIN', 'PARTNER'] },
  { to: '/eventos', label: 'Eventos', icon: Trophy },
  { to: '/whatsapp', label: 'Conexión WhatsApp', icon: MessageCircle, roles: ['SUPERADMIN'] },
  { to: '/auditoria', label: 'Auditoría', icon: ShieldCheck, roles: ['SUPERADMIN'] },
  { to: '/configuracion', label: 'Configuración', icon: Settings, roles: ['SUPERADMIN'] },
  { to: '/perfil', label: 'Mi perfil', icon: User },
]

interface SidebarProps {
  mobileOpen: boolean
  onClose: () => void
}

function SidebarContent({ onClose }: { onClose: () => void }) {
  const { user } = useAuth()
  const demoDataActive = useDemoDataActive()
  const showDemoBadge = demoDataActive

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)))

  return (
    <>
      <div className="vendas flex-shrink-0" aria-hidden="true" />
      <div className="flex items-center justify-between gap-2 px-5 py-6">
        <div className="flex items-center gap-2.5">
          <BhbLogo variant="white" size={32} />
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold uppercase tracking-wide text-white">{gymConfig.gymName}</span>
            <span className="text-[11px] uppercase tracking-wider text-slate-400">{gymConfig.tagline}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menu"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/5 hover:text-white lg:hidden"
        >
          <X strokeWidth={1.75} size={18} />
        </button>
      </div>

      {showDemoBadge && (
        <div className="mx-4 mb-3 flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)]/15 px-3 py-1.5 text-xs font-medium text-[var(--brand-cyan)]">
          <Sparkles strokeWidth={1.75} size={12} />
          Modo demo
        </div>
      )}

      {/* overflow-y-auto: con 11 items + badge demo, el menu ya no cabe
          completo en pantallas bajas -- sin esto el contenido se salia del
          fondo oscuro del aside (h-screen fijo) y quedaba flotando sobre el
          fondo blanco de la pagina. min-h-0 es necesario para que un hijo
          flex con overflow realmente se encoja en vez de forzar al padre. */}
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2">
        {visibleItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            onClick={onClose}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg border-l-[3px] py-2 pl-2.5 pr-3 text-sm transition-colors ${
                isActive
                  ? 'border-[var(--brand-cyan)] bg-white/5 text-white'
                  : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive ? 'bg-[var(--brand-primary)] text-white' : 'bg-white/5 text-slate-300 group-hover:text-white'
                  }`}
                >
                  <Icon strokeWidth={1.75} size={18} />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {user && (
        <div className="flex items-center gap-2.5 border-t border-white/10 px-5 py-4 text-xs text-slate-400">
          <Avatar name={user.full_name} size={32} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-300">{user.full_name}</p>
            <p>{ROLE_LABEL_ES[user.role] ?? user.role}</p>
          </div>
        </div>
      )}
    </>
  )
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Sidebar fija en desktop (oculta al imprimir/exportar PDF) */}
      <aside className="ladder-bg hidden h-screen w-64 flex-shrink-0 flex-col bg-[var(--bg-dark-sidebar)] text-slate-300 print:hidden lg:static lg:flex">
        <SidebarContent onClose={onClose} />
      </aside>

      {/* Drawer animado en mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="backdrop"
              onClick={onClose}
              className="fixed inset-0 z-30 bg-black/40 lg:hidden"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />
            <motion.aside
              key="drawer"
              // Sin `h-screen` a proposito: en navegadores moviles reales 100vh
              // no coincide con el viewport visible (la barra del navegador lo
              // descuadra), dejando un hueco blanco debajo del drawer. `fixed`
              // + `inset-y-0` (sin alto explicito) ya estira el elemento entre
              // top:0 y bottom:0 de forma consistente, sin ese problema.
              className="fixed inset-y-0 left-0 z-40 flex w-64 flex-shrink-0 flex-col bg-[var(--bg-dark-sidebar)] text-slate-300 print:hidden lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <SidebarContent onClose={onClose} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
