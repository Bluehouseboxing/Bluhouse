import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** Color de la barra superior (4px, recta) para KPI cards / banners semanticos. */
  accentColor?: string
  /** Agrega affordance de "esto se puede clickear": elevacion + translado leve al hover. */
  interactive?: boolean
}

export default function Card({ children, accentColor, interactive = false, className = '', ...rest }: CardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--line)] bg-white p-5 ${interactive ? 'card-interactive' : ''} ${className}`}
      {...rest}
    >
      {/* Barra recta (no un borde): un borde superior se curva en las esquinas redondeadas y se ve torcido. */}
      {accentColor && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ background: accentColor }} />}
      {children}
    </div>
  )
}
