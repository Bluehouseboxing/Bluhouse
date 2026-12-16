import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** Agrega affordance de "esto se puede clickear": elevacion + translado leve al hover. */
  interactive?: boolean
}

export default function Card({ children, interactive = false, className = '', ...rest }: CardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--line)] bg-white p-5 shadow-[var(--shadow-card)] ${interactive ? 'card-interactive' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
