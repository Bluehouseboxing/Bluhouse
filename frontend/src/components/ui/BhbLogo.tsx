interface BhbLogoProps {
  /** 'navy' para usar sobre fondo claro, 'white' para usar sobre fondo oscuro. */
  variant?: 'navy' | 'white'
  size?: number
}

/**
 * Escudo hexagonal con un ring de boxeo estilizado adentro y las letras "BHB"
 * debajo, inspirado en la identidad visual de Blue House Boxing (recreacion
 * original, no un trazado del logo real del gimnasio).
 */
export default function BhbLogo({ variant = 'navy', size = 40 }: BhbLogoProps) {
  const color = variant === 'navy' ? 'var(--brand-navy)' : '#ffffff'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Blue House Boxing"
    >
      {/* Escudo hexagonal */}
      <path
        d="M32 3 L57 16 V42 L32 61 L7 42 V16 Z"
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
        fill="none"
      />

      {/* Estrellas decorativas */}
      <path
        d="M13 21 l1.1 2.2 2.4.3-1.8 1.7.4 2.4-2.1-1.2-2.1 1.2.4-2.4-1.8-1.7 2.4-.3z"
        fill={color}
      />
      <path
        d="M51 21 l1.1 2.2 2.4.3-1.8 1.7.4 2.4-2.1-1.2-2.1 1.2.4-2.4-1.8-1.7 2.4-.3z"
        fill={color}
      />

      {/* Ring de boxeo estilizado en perspectiva (rombo + cuerdas) */}
      <path
        d="M32 15 L47 25 L32 35 L17 25 Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
        fill="none"
      />
      <line x1="17" y1="25" x2="47" y2="25" stroke={color} strokeWidth={1} opacity={0.6} />
      <line x1="24.5" y1="20" x2="24.5" y2="30" stroke={color} strokeWidth={1} opacity={0.5} />
      <line x1="39.5" y1="20" x2="39.5" y2="30" stroke={color} strokeWidth={1} opacity={0.5} />

      {/* Letras BHB */}
      <text
        x="32"
        y="50"
        textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight={800}
        fontSize={13}
        letterSpacing={0.5}
        fill={color}
      >
        BHB
      </text>
    </svg>
  )
}
