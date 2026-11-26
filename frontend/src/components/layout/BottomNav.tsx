import { NavLink } from 'react-router-dom'
import { CalendarCheck, CalendarDays, LayoutDashboard, Menu, Receipt, Users, Wallet, type LucideIcon } from 'lucide-react'
import { useAuth, type Role } from '../../hooks/useAuth'

interface Tab {
  to: string
  label: string
  icon: LucideIcon
}

// En el celular lo que mas se usa va a un pulgar de distancia (el coach marca asistencia de pie en el gimnasio,
// el alumno reserva desde el bus). El resto de secciones queda en "Menu".
const TABS: Record<Role, Tab[]> = {
  STUDENT: [
    { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
    { to: '/reservas', label: 'Reservas', icon: CalendarCheck },
    { to: '/pagos', label: 'Pagos', icon: Receipt },
  ],
  COACH: [
    { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
    { to: '/clases', label: 'Calendario', icon: CalendarDays },
    { to: '/alumnos', label: 'Alumnos', icon: Users },
  ],
  SUPERADMIN: [
    { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
    { to: '/alumnos', label: 'Alumnos', icon: Users },
    { to: '/finanzas', label: 'Finanzas', icon: Wallet },
  ],
  PARTNER: [
    { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
    { to: '/finanzas', label: 'Finanzas', icon: Wallet },
    { to: '/alumnos', label: 'Alumnos', icon: Users },
  ],
}

/** Barra inferior solo en pantallas chicas: 3 destinos clave + Menu (abre el resto). Objetivos de 56 px. */
export default function BottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user } = useAuth()
  if (!user) return null
  const tabs = TABS[user.role] ?? []

  const item = 'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors'
  return (
    <nav
      aria-label="Navegacion principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--line)] bg-white print:hidden lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="vendas" aria-hidden="true" />
      <div className="flex">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            className={({ isActive }) => `${item} ${isActive ? 'text-[var(--brand-primary)]' : 'text-[var(--muted)]'}`}
          >
            <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
        <button type="button" onClick={onOpenMenu} className={`${item} text-[var(--muted)]`}>
          <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
          Menu
        </button>
      </div>
    </nav>
  )
}
