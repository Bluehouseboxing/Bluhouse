// Paleta armonica con la marca (navy/azul royal/morado/teal) para que cada
// nombre siempre caiga en el mismo color (hash determinista), sin tonos chillones.
const PALETTE = [
  '#0B1F4D', // navy (marca)
  '#1E4FEB', // azul royal (marca)
  '#2541A8',
  '#3730A3',
  '#5B21B6',
  '#0E7490',
  '#155E75',
  '#1D4ED8',
]

function hashName(name: string): number {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return hash
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
  return words.map((word) => word[0]?.toUpperCase() ?? '').join('') || '?'
}

interface AvatarProps {
  name: string
  size?: number
  className?: string
}

/** Avatar circular con iniciales y color de fondo deterministico por nombre. */
export default function Avatar({ name, size = 36, className = '' }: AvatarProps) {
  const initials = getInitials(name)
  const color = PALETTE[hashName(name) % PALETTE.length]
  const fontSize = Math.max(Math.round(size * 0.38), 10)

  return (
    <span
      className={`inline-flex flex-shrink-0 select-none items-center justify-center rounded-full font-bold text-white ${className}`}
      style={{ width: size, height: size, backgroundColor: color, fontSize }}
      title={name}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}
