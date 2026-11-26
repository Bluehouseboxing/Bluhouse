interface BhbLogoProps {
  /** 'navy' para fondos claros, 'white' para fondos oscuros. */
  variant?: 'navy' | 'white'
  /** Alto en px; el ancho respeta la proporcion del escudo oficial. */
  size?: number
}

/** Escudo oficial BHB (vectorial, extraido de LOGO_BLUE_HOUSE.pdf). */
export default function BhbLogo({ variant = 'navy', size = 40 }: BhbLogoProps) {
  return (
    <img
      src={variant === 'white' ? '/brand/mark-light.svg' : '/brand/mark.svg'}
      alt="Blue House Boxing"
      height={size}
      width={Math.round(size * 1.284)}
      decoding="async"
    />
  )
}
