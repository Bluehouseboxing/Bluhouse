import { RefreshCw, WifiOff } from 'lucide-react'
import { ApiError } from '../../lib/api'

interface LoadErrorProps {
  /** Que no se pudo cargar, en minuscula: "los alumnos", "el calendario". */
  what: string
  error?: Error | null
  onRetry: () => void
}

function reason(error?: Error | null): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return 'Tu rol no tiene permiso para ver esta informacion.'
    if (error.status >= 500) return 'El servidor tuvo un problema. Intenta de nuevo en un momento.'
  }
  return 'Revisa tu conexion e intenta de nuevo.'
}

/** Estado de error con reintento: reemplaza al esqueleto eterno / lista vacia cuando la API falla. */
export default function LoadError({ what, error, onRetry }: LoadErrorProps) {
  const forbidden = error instanceof ApiError && error.status === 403
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
        <WifiOff size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div>
        <p className="font-display text-lg font-bold text-slate-900">No pudimos cargar {what}</p>
        <p className="mt-1 text-sm text-slate-500">{reason(error)}</p>
      </div>
      {!forbidden && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--brand-navy)] px-4 text-sm font-semibold text-white transition-colors hover:opacity-90"
        >
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
          Reintentar
        </button>
      )}
    </div>
  )
}
