import type { LucideIcon } from 'lucide-react'

export type IconChipColor = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'navy' | 'slate' | 'teal'

interface IconChipProps {
  icon: LucideIcon
  color?: IconChipColor
  /** 'sm' para filas de tabla/lista, 'md' para headers de tarjeta (default), 'lg' para hero/empty states. */
  size?: 'sm' | 'md' | 'lg'
  /** 'rounded' (cuadrado con esquinas, default) o 'circle'. */
  shape?: 'rounded' | 'circle'
  className?: string
}

// Clases completas y literales (no interpoladas) para que Tailwind JIT las
// detecte al escanear el codigo fuente: construir el nombre de clase con
// `bg-${color}-50` en runtime no funciona porque Tailwind no evalua JS.
const COLOR_CLASSES: Record<IconChipColor, string> = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
  purple: 'bg-purple-50 text-purple-600',
  navy: 'bg-[rgba(11,31,77,0.08)] text-[var(--brand-navy)]',
  slate: 'bg-slate-100 text-slate-500',
  teal: 'bg-teal-50 text-teal-600',
}

const SIZE_CLASSES: Record<NonNullable<IconChipProps['size']>, { box: string; icon: number }> = {
  sm: { box: 'h-7 w-7', icon: 14 },
  md: { box: 'h-10 w-10', icon: 18 },
  lg: { box: 'h-14 w-14', icon: 24 },
}

/**
 * Chip de color detras de un icono lucide-react (patron SaaS moderno), en
 * lugar de un trazo suelto flotando sin fondo. Centraliza la combinacion
 * fondo-tenue + icono-solido para no repetir las mismas clases por toda la app.
 */
export default function IconChip({ icon: Icon, color = 'blue', size = 'md', shape = 'rounded', className = '' }: IconChipProps) {
  const { box, icon: iconSize } = SIZE_CLASSES[size]
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl'

  return (
    <span className={`inline-flex flex-shrink-0 items-center justify-center ${box} ${shapeClass} ${COLOR_CLASSES[color]} ${className}`}>
      <Icon strokeWidth={1.75} size={iconSize} />
    </span>
  )
}
