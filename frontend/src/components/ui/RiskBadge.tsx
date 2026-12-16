export type RiskLevel = 'GREEN' | 'YELLOW' | 'RED'

const RISK_COPY: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  GREEN: { label: 'Al dia', color: 'var(--risk-green)', bg: 'rgba(16, 185, 129, 0.12)' },
  YELLOW: { label: 'En riesgo', color: 'var(--risk-yellow)', bg: 'rgba(245, 158, 11, 0.12)' },
  RED: { label: 'Alerta', color: 'var(--risk-red)', bg: 'rgba(239, 68, 68, 0.12)' },
}

export default function RiskBadge({ level }: { level: RiskLevel }) {
  const { label, color, bg } = RISK_COPY[level]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ color, backgroundColor: bg }}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  )
}
