import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, XCircle, Info, X } from 'lucide-react'
import { DATA_LOAD_FAILED_EVENT } from '../../lib/demoMode'

export type ToastVariant = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  message: string
  variant: ToastVariant
}

interface ToastContextValue {
  /** Muestra una notificacion flotante que se autodescarta en ~3s. */
  showToast: (message: string, variant?: ToastVariant) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

const VARIANT_STYLE: Record<ToastVariant, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  success: { icon: CheckCircle2, color: 'var(--risk-green)', bg: '#ffffff' },
  error: { icon: XCircle, color: 'var(--risk-red)', bg: '#ffffff' },
  info: { icon: Info, color: 'var(--brand-primary)', bg: '#ffffff' },
}

const AUTO_DISMISS_MS = 3000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = nextId.current++
      setToasts((prev) => [...prev, { id, message, variant }])
      setTimeout(() => dismiss(id), AUTO_DISMISS_MS)
    },
    [dismiss],
  )

  // Una carga de datos fallo (ver withDemoFallback): aviso unico, sin apilar uno por cada llamada.
  useEffect(() => {
    let last = 0
    const onFail = () => {
      if (Date.now() - last < 4000) return
      last = Date.now()
      showToast('No se pudieron cargar los datos. Revisa la conexión con el servidor e intenta de nuevo.', 'error')
    }
    window.addEventListener(DATA_LOAD_FAILED_EVENT, onFail)
    return () => window.removeEventListener(DATA_LOAD_FAILED_EVENT, onFail)
  }, [showToast])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
        <AnimatePresence>
          {toasts.map((toast) => {
            const { icon: Icon, color, bg } = VARIANT_STYLE[toast.variant]
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl p-3.5 shadow-lg ring-1 ring-slate-200"
                style={{ backgroundColor: bg }}
              >
                <Icon strokeWidth={1.75} size={18} className="mt-0.5 flex-shrink-0" style={{ color }} />
                <p className="min-w-0 flex-1 text-sm font-medium text-slate-800">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Cerrar notificacion"
                  className="flex-shrink-0 rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                >
                  <X strokeWidth={1.75} size={14} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast debe usarse dentro de un ToastProvider')
  }
  return ctx
}
