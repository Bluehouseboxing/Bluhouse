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
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import BhbLogo from '../ui/BhbLogo'
import Avatar from '../ui/Avatar'
import gymConfig from '../../config/gym.config'
import { useAuth, type Role } from '../../hooks/useAuth'
import { useDemoDataActive } from '../../lib/demoMode'
import { ROLE_LABEL_ES } from '../../lib/demoData'

// El menu se agrupa por lo que la persona quiere hacer, no por modulo tecnico: asi el dueño encuentra
// "Finanzas" junto a "Eventos" (dinero) y "Alumnos" junto al CRM (personas) sin leer toda la lista.
type Group = 'Hoy' | 'Personas' | 'Dinero' | 'Sistema' | 'Cuenta'
const GROUPS: Group[] = ['Hoy', 'Personas', 'Dinero', 'Sistema', 'Cuenta']

interface NavItem {
  to: string
  label: string
  /** Icono de linea unico (lucide), mismo trazo en todo el menu: consistente entre sistemas. */
  icon: LucideIcon
  roles?: Role[]
  group: Group
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard, group: 'Hoy' },
  { to: '/clases', label: 'Calendario', icon: CalendarDays, group: 'Hoy' },
  { to: '/reservas', label: 'Reservas', icon: CalendarCheck, roles: ['STUDENT'], group: 'Hoy' },
  { to: '/alumnos', label: 'Alumnos', icon: Users, roles: ['SUPERADMIN', 'PARTNER', 'COACH'], group: 'Personas' },
  { to: '/crm', label: 'CRM', icon: Target, roles: ['SUPERADMIN', 'COACH'], group: 'Personas' },
  { to: '/pagos', label: 'Mis pagos', icon: Receipt, roles: ['STUDENT'], group: 'Dinero' },
  { to: '/finanzas', label: 'Finanzas', icon: Wallet, roles: ['SUPERADMIN', 'PARTNER'], group: 'Dinero' },
  { to: '/eventos', label: 'Eventos', icon: Trophy, group: 'Dinero' },
  { to: '/whatsapp', label: 'Conexión WhatsApp', icon: MessageCircle, roles: ['SUPERADMIN'], group: 'Sistema' },
  { to: '/auditoria', label: 'Auditoría', icon: ShieldCheck, roles: ['SUPERADMIN'], group: 'Sistema' },
  { to: '/configuracion', label: 'Configuración', icon: Settings, roles: ['SUPERADMIN'], group: 'Sistema' },
  { to: '/perfil', label: 'Mi perfil', icon: User, group: 'Cuenta' },
]

interface SidebarProps {
  mobileOpen: boolean
  onClose: () => void
}

function SidebarContent({ onClose, instance }: { onClose: () => void; instance: string }) {
  const { user } = useAuth()
  const demoDataActive = useDemoDataActive()
  const showDemoBadge = demoDataActive

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)))

  return (
    <>
      <div className="flex items-center justify-between gap-2 px-5 py-6">
        <div className="flex items-center gap-2.5">
          <BhbLogo variant="white" size={34} />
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

      {/* overflow-y-auto + min-h-0: el menu completo no cabe en pantallas bajas; el aside no debe crecer. */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {/* LayoutGroup aisla el indicador activo de cada instancia (fija y cajon movil) para que no se mezclen. */}
        <LayoutGroup id={instance}>
          {GROUPS.map((group) => {
            const items = visibleItems.filter((item) => item.group === group)
            if (items.length === 0) return null
            return (
              <div key={group} className="mb-3">
                <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">{group}</p>
                <ul className="space-y-0.5">
                  {items.map(({ to, label, icon: Icon }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={to === '/dashboard'}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                            isActive ? 'text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                layoutId="nav-active"
                                aria-hidden="true"
                                className="nav-active-glow absolute inset-0 rounded-lg bg-gradient-to-r from-[#0053cc] to-[#0a7ae6]"
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                              />
                            )}
                            <span
                              aria-hidden="true"
                              className={`relative flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md transition-all group-hover:scale-105 ${
                                isActive ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-300 group-hover:bg-white/10 group-hover:text-white'
                              }`}
                            >
                              <Icon strokeWidth={2} size={17} />
                            </span>
                            <span className="relative">{label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </LayoutGroup>
      </nav>

      {user && (
        <div className="m-3 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-xs text-slate-400">
          <Avatar name={user.full_name} size={34} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{user.full_name}</p>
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
      <aside className="sidebar-grad hidden h-screen w-64 flex-shrink-0 flex-col text-slate-300 print:hidden lg:static lg:flex">
        <SidebarContent onClose={onClose} instance="fija" />
      </aside>

      {/* Drawer animado en mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="backdrop"
              onClick={onClose}
              className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] lg:hidden"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />
            <motion.aside
              key="drawer"
              // Sin `h-screen` a proposito: en navegadores moviles reales 100vh no coincide con el viewport visible;
              // `fixed` + `inset-y-0` estira el elemento entre top:0 y bottom:0 sin ese problema.
              className="sidebar-grad fixed inset-y-0 left-0 z-40 flex w-64 flex-shrink-0 flex-col text-slate-300 shadow-2xl print:hidden lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <SidebarContent onClose={onClose} instance="cajon" />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
