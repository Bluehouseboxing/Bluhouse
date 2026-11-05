import { useState } from 'react'
import { Star } from 'lucide-react'

interface StarRatingProps {
  /** Calificacion actual (1-5). 0 significa "sin calificar todavia". */
  value: number
  /** Si se define, el componente es interactivo (click para calificar). */
  onChange?: (value: number) => void
  /** Fuerza el modo solo-lectura aunque se pase onChange (por claridad en el call-site). */
  readOnly?: boolean
  size?: number
  className?: string
}

const STAR_COUNT = 5

/**
 * Estrellas reutilizables para calificar una clase. En modo interactivo
 * (onChange + !readOnly) permite hacer hover para previsualizar el valor
 * antes de confirmarlo con click; en modo solo-lectura solo pinta el valor.
 */
export default function StarRating({ value, onChange, readOnly = false, size = 20, className = '' }: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null)
  const isInteractive = Boolean(onChange) && !readOnly
  const displayValue = isInteractive && hoverValue !== null ? hoverValue : value

  return (
    <div
      className={`inline-flex items-center gap-0.5 ${className}`}
      role={isInteractive ? 'radiogroup' : undefined}
      aria-label={isInteractive ? 'Calificar clase' : `Calificacion: ${value} de ${STAR_COUNT} estrellas`}
    >
      {Array.from({ length: STAR_COUNT }, (_, i) => i + 1).map((starValue) => {
        const filled = starValue <= displayValue
        return (
          <button
            key={starValue}
            type="button"
            disabled={!isInteractive}
            onClick={() => onChange?.(starValue)}
            onMouseEnter={() => isInteractive && setHoverValue(starValue)}
            onMouseLeave={() => isInteractive && setHoverValue(null)}
            aria-label={`${starValue} estrella${starValue > 1 ? 's' : ''}`}
            className={isInteractive ? 'cursor-pointer' : 'cursor-default'}
            style={{ lineHeight: 0 }}
          >
            <Star
              size={size}
              fill={filled ? 'var(--risk-yellow, #f59e0b)' : 'none'}
              stroke={filled ? 'var(--risk-yellow, #f59e0b)' : '#cbd5e1'}
              strokeWidth={1.75}
            />
          </button>
        )
      })}
    </div>
  )
}
