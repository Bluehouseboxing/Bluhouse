import type { SVGProps } from 'react'

// Ilustraciones de estado vacio: trazo uniforme (2 px, puntas redondas), formas geometricas simples y los colores
// de marca. Son decorativas (aria-hidden); el significado lo da el texto del EmptyState.
const base: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 96 96',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
}

/** Guante: para listas de alumnos, rivales y entrenamientos. */
export function GloveArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M30 58c-6-4-9-12-6-20 3-9 12-14 22-13 12 1 22 10 22 22 0 8-3 14-9 18v12H36V68c-3-2-5-6-6-10Z" fill="var(--brand-primary)" fillOpacity=".1" />
      <path d="M36 80h28M36 68h28" />
      <path d="M44 25c-3 6-3 12 1 18 3 4 8 5 12 3" />
      <rect x="36" y="68" width="28" height="12" fill="var(--venda-3)" fillOpacity=".25" stroke="none" />
    </svg>
  )
}

/** Campana de round: eventos y recordatorios. */
export function BellArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M26 66c4-4 6-9 6-17 0-10 7-18 16-18s16 8 16 18c0 8 2 13 6 17H26Z" fill="var(--brand-primary)" fillOpacity=".1" />
      <path d="M42 74a6 6 0 0 0 12 0M48 31v-6" />
      <path d="M20 40c2-5 5-8 8-10M76 40c-2-5-5-8-8-10" stroke="var(--venda-2)" />
    </svg>
  )
}

/** Escalera de piso: calendario, horarios, clases. */
export function LadderArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="30" y="14" width="36" height="68" rx="2" fill="var(--brand-navy)" fillOpacity=".06" />
      <path d="M30 28h36M30 42h36M30 56h36M30 70h36" stroke="var(--brand-primary)" />
      <path d="M42 22v0M54 36v0M42 50v0M54 64v0" stroke="var(--venda-4)" strokeWidth="4" />
    </svg>
  )
}

/** Vendas enrolladas: pagos, comprobantes y finanzas. */
export function WrapsArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="18" y="26" width="60" height="44" rx="4" fill="var(--brand-primary)" fillOpacity=".08" />
      <path d="M18 40h60M18 56h60" />
      <path d="M30 26v44" stroke="var(--venda-3)" strokeWidth="5" />
      <path d="M46 26v44" stroke="var(--venda-2)" strokeWidth="5" />
      <path d="M62 26v44" stroke="var(--venda-4)" strokeWidth="5" />
    </svg>
  )
}

/** Silueta de personas: leads, comunidad. */
export function CrowdArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <circle cx="48" cy="34" r="10" fill="var(--brand-primary)" fillOpacity=".1" />
      <path d="M30 74c0-11 8-18 18-18s18 7 18 18" />
      <circle cx="24" cy="42" r="6" />
      <path d="M12 72c0-8 5-13 12-13M84 72c0-8-5-13-12-13" />
      <circle cx="72" cy="42" r="6" />
    </svg>
  )
}
