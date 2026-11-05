interface SkeletonProps {
  className?: string
}

/** Bloque con animacion de shimmer, usado como placeholder de carga en vez de "Cargando...". */
export default function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />
}

/** Variante lista para una tarjeta de KPI (icono + valor + variacion). */
export function SkeletonCard() {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </div>
      <Skeleton className="mb-2 h-6 w-20" />
      <Skeleton className="h-3 w-28" />
    </div>
  )
}

/** Variante lista para una fila de lista (avatar + dos lineas de texto). */
export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-3">
      <Skeleton className="h-9 w-9 flex-shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  )
}
