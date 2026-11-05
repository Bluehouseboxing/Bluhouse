import { useState } from 'react'
import type { ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import DemoRoleSwitcher from '../demo/DemoRoleSwitcher'
import NotificationBell from '../ui/NotificationBell'
import gymConfig from '../../config/gym.config'

export default function AppLayout({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const location = useLocation()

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
        <header className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 print:hidden">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir menu"
              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100"
            >
              <Menu strokeWidth={1.75} size={20} />
            </button>
            <span className="text-sm font-semibold text-slate-900">{gymConfig.gymName}</span>
          </div>

          <div className="ml-auto">
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 print:overflow-visible print:p-0">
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

      <DemoRoleSwitcher />
    </div>
  )
}
