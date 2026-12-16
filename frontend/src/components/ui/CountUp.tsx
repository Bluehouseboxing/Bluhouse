import type { CSSProperties } from 'react'

interface CountUpProps {
  value: number
  /** Texto fijo despues de la cifra (p. ej. "%"). */
  suffix?: string
}

/** Cifra entera que cuenta desde 0 al montarse (CSS puro: .count en index.css).
 *  El numero real queda en texto para lectores de pantalla y pruebas; el animado es decorativo. */
export default function CountUp({ value, suffix = '' }: CountUpProps) {
  const n = Math.round(value)
  return (
    <>
      <span className="count" aria-hidden="true" style={{ '--to': n } as CSSProperties} />
      <span className="sr-only">{n}</span>
      {suffix}
    </>
  )
}
