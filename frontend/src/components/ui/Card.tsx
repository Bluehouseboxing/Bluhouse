import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** Color de borde superior (4px) para KPI cards / banners semanticos. */
  accentColor?: string
  /** Agrega affordance de "esto se puede clickear": elevacion + translado leve al hover. */
  interactive?: boolean
}

export default function Card({ children, accentColor, interactive = false, className = '', style, ...rest }: CardProps) {
  return (
    <div
      className={`rounded-2xl bg-white p-5 shadow-sm ${interactive ? 'card-interactive' : ''} ${className}`}
      style={{
        ...style,
        borderTop: accentColor ? `4px solid ${accentColor}` : undefined,
      }}
      {...rest}
    >
      {children}
    </div>
  )
}
