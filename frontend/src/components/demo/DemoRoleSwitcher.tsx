import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, ChevronUp, Check } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { DEMO_USERS, ROLE_LABEL_ES } from '../../lib/demoData'
import Avatar from '../ui/Avatar'

/**
 * Control flotante, solo visible en sesiones demo (user.isDemo), para saltar
 * instantaneamente entre los 4 usuarios de ejemplo sin pasar por logout/login
 * y asi poder presentar los distintos roles de forma fluida.
 */
export default function DemoRoleSwitcher() {
  const { user, loginDemo } = useAuth()
  const [open, setOpen] = useState(false)

  if (!user?.isDemo) return null

  const demoUsers = Object.values(DEMO_USERS)

  return (
    <div className="fixed bottom-4 right-4 z-50 print:hidden">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="mb-2 w-64 overflow-hidden rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200"
          >
            <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Cambiar a usuario demo
            </p>
            <div className="space-y-0.5">
              {demoUsers.map((demoUser) => {
                const isCurrent = user.id === demoUser.id
                return (
                  <button
                    key={demoUser.role}
                    type="button"
                    onClick={() => {
                      loginDemo(demoUser.role)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors ${
                      isCurrent ? 'bg-[var(--brand-primary)]/8' : 'hover:bg-slate-50'
                    }`}
                  >
                    <Avatar name={demoUser.full_name} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {ROLE_LABEL_ES[demoUser.role]}
                      </span>
                      <span className="block truncate text-xs text-slate-500">{demoUser.full_name}</span>
                    </span>
                    {isCurrent && <Check strokeWidth={1.75} size={14} className="flex-shrink-0 text-[var(--brand-primary)]" />}
                  </button>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full bg-[var(--brand-navy)] px-4 py-2.5 text-xs font-medium text-white shadow-lg transition-opacity hover:opacity-90"
      >
        <Sparkles strokeWidth={1.75} size={14} />
        {user.full_name.split(' ')[0]}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.15 }}>
          <ChevronUp strokeWidth={1.75} size={14} />
        </motion.span>
      </motion.button>
    </div>
  )
}
