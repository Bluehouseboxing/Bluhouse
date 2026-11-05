// Genera un patron de cuadricula pseudo-aleatorio (determinista por `seed`) que
// VISUALMENTE imita un codigo QR para la vista previa de boletas. No es un QR
// real ni decodificable: es solo el "atrezzo" visual de la demo.
function seededRandom(seed: string) {
  let state = 0
  for (let i = 0; i < seed.length; i++) {
    state = (state * 31 + seed.charCodeAt(i)) >>> 0
  }
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0xffffffff
  }
}

const GRID_SIZE = 21 // tamano tipico de un QR version 1, solo para verse autentico

function buildMatrix(seed: string): boolean[][] {
  const random = seededRandom(seed)
  const matrix: boolean[][] = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false))

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      matrix[y][x] = random() > 0.52
    }
  }

  // Los tres "ojos" de esquina son el rasgo mas reconocible de un QR real.
  const eyes: [number, number][] = [
    [0, 0],
    [0, GRID_SIZE - 7],
    [GRID_SIZE - 7, 0],
  ]
  for (const [ey, ex] of eyes) {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const isBorder = y === 0 || y === 6 || x === 0 || x === 6
        const isCore = y >= 2 && y <= 4 && x >= 2 && x <= 4
        matrix[ey + y][ex + x] = isBorder || isCore
      }
    }
  }

  return matrix
}

interface FakeQrProps {
  seed: string
  size?: number
}

export default function FakeQr({ seed, size = 160 }: FakeQrProps) {
  const matrix = buildMatrix(seed)
  const cell = size / GRID_SIZE

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Codigo QR de la boleta (vista previa de demo)"
      className="rounded-md bg-white p-2 ring-1 ring-slate-200"
    >
      <rect x={0} y={0} width={size} height={size} fill="#ffffff" />
      {matrix.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} fill="#0B1F4D" /> : null,
        ),
      )}
    </svg>
  )
}
