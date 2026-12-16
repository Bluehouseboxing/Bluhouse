import { useState } from 'react'
import type { ReactNode } from 'react'
import { Menu, ShieldAlert } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'
import NotificationBell from '../ui/NotificationBell'
import BhbLogo from '../ui/BhbLogo'
import gymConfig from '../../config/gym.config'

export default function AppLayout({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()

  // Patron de "app shell": el contenedor exterior se fija a la altura del
  // viewport UNA sola vez (h-screen + overflow-hidden) y es lo unico que la
  // define; el sidebar y el header nunca necesitan "seguir" el alto del
  // contenido. Solo <main> hace scroll (overflow-y-auto) -- asi el sidebar
  // oscuro siempre cubre toda la pantalla sin importar que tan larga sea la
  // pagina, en vez de tener su propia h-screen fija que se quedaba corta
  // apenas el contenido crecia mas de una pantalla (el bug reportado varias
  // veces: hueco blanco debajo del sidebar al hacer scroll).
  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-light-workspace)]">
      <Sidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="flex h-screen flex-1 flex-col overflow-hidden">
        <header className="flex-shrink-0 print:hidden">
          <div className="sidebar-grad flex items-center justify-between gap-3 px-4 py-2.5 text-white lg:bg-none lg:bg-[var(--bg-light-workspace)] lg:py-2">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Abrir menu"
                className="rounded-lg p-2 text-white transition-colors hover:bg-white/10"
              >
                <Menu strokeWidth={1.75} size={22} />
              </button>
              <BhbLogo variant="white" size={28} />
              <span className="font-display text-lg font-bold uppercase tracking-wide text-white">{gymConfig.gymName}</span>
            </div>

            <div className="ml-auto [&_button]:text-white lg:[&_button]:text-slate-600">
              <NotificationBell />
            </div>
          </div>
        </header>

        {user?.mfa_setup_required && location.pathname !== '/perfil' && (
          <div role="status" className="flex flex-shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-l-4 border-amber-500 bg-amber-50 px-4 py-2 text-sm text-amber-900 print:hidden">
            <ShieldAlert size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Activa la verificacion en dos pasos para aprobar pagos y cerrar el mes.</span>
            <Link to="/perfil" className="font-semibold underline">Activarla ahora</Link>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 print:overflow-visible print:p-0 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav onOpenMenu={() => setMobileNavOpen(true)} />
    </div>
  )
}
