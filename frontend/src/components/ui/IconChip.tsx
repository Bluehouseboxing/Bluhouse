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
  blue: 'bg-gradient-to-br from-[#0053cc] to-[#019eff] text-white shadow-[0_8px_16px_-8px_rgba(0,83,204,0.8)]',
  green: 'bg-gradient-to-br from-[#0a7a4b] to-[#22c55e] text-white shadow-[0_8px_16px_-8px_rgba(10,122,75,0.8)]',
  amber: 'bg-gradient-to-br from-[#b45309] to-[#f59e0b] text-white shadow-[0_8px_16px_-8px_rgba(180,83,9,0.8)]',
  red: 'bg-gradient-to-br from-[#b3261e] to-[#f05252] text-white shadow-[0_8px_16px_-8px_rgba(179,38,30,0.8)]',
  purple: 'bg-gradient-to-br from-[#5b21b6] to-[#8b5cf6] text-white shadow-[0_8px_16px_-8px_rgba(91,33,182,0.8)]',
  navy: 'bg-gradient-to-br from-[#0e1264] to-[#0053cc] text-white shadow-[0_8px_16px_-8px_rgba(14,18,100,0.8)]',
  slate: 'bg-slate-100 text-slate-600',
  teal: 'bg-gradient-to-br from-[#0e7490] to-[#22d3ee] text-white shadow-[0_8px_16px_-8px_rgba(14,116,144,0.8)]',
}

const SIZE_CLASSES: Record<NonNullable<IconChipProps['size']>, { box: string; icon: number }> = {
  sm: { box: 'h-7 w-7', icon: 14 },
  md: { box: 'h-10 w-10', icon: 18 },
  lg: { box: 'h-14 w-14', icon: 24 },
}

/**
 * Ficha con degradado del color semantico e icono blanco (duotono) detras de un icono lucide-react,
 * para que los iconos de linea no queden sueltos ni genericos. Centraliza la combinacion para no repetirla.
 */
export default function IconChip({ icon: Icon, color = 'blue', size = 'md', shape = 'rounded', className = '' }: IconChipProps) {
  const { box, icon: iconSize } = SIZE_CLASSES[size]
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl'
  // (el radio real sale de la escala corta de tailwind.config.js)

  return (
    <span className={`inline-flex flex-shrink-0 items-center justify-center ${box} ${shapeClass} ${COLOR_CLASSES[color]} ${className}`}>
      <Icon strokeWidth={2} size={iconSize} />
    </span>
  )
}
