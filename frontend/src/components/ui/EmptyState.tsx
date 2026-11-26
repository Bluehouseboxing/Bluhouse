import type { ReactNode } from 'react'
import type { SVGProps } from 'react'

interface EmptyStateProps {
  art: (props: SVGProps<SVGSVGElement>) => ReactNode
  title: string
  /** Que pasa o que hacer despues: un estado vacio sin siguiente paso es un callejon sin salida. */
  description?: string
  action?: ReactNode
  className?: string
}

/** Estado vacio con ilustracion de marca, mensaje y (cuando existe) el siguiente paso. */
export default function EmptyState({ art: Art, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center gap-3 px-4 py-10 text-center ${className}`}>
      <Art className="h-20 w-20 text-[var(--brand-navy)]" />
      <div>
        <p className="font-display text-lg font-semibold text-[var(--ink)]">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--muted)]">{description}</p>}
      </div>
      {action}
    </div>
  )
}
