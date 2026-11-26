import { describe, expect, it } from 'vitest'
import { centsToPesos, dashboardToPesos, financeSummaryToPesos } from './apiTypes'
import { DEMO_DASHBOARD, DEMO_FINANCE } from './demoData'

describe('dinero: centavos de la API -> pesos de la UI', () => {
  it('divide por 100 y redondea', () => {
    expect(centsToPesos(25_200_000)).toBe(252_000)
    expect(centsToPesos(150)).toBe(2)
  })

  it('convierte todo el resumen financiero, incluidas listas anidadas', () => {
    const raw = {
      ...DEMO_FINANCE,
      monthly_revenue: 1_280_000_000,
      net_profit: 700_000_000,
      revenue_by_day: [100_000, 250_000],
      payroll: [{ id: 'a', name: 'X', role: 'Entrenador', amount: 160_000_000 }],
      pending_vouchers: [{ id: 'v', student_name: 'Ana', concept: 'Mes', amount: 18_000_000, submitted_at: '2026-01-01' }],
      partners: [{ id: 'p', name: 'Y', percentage: 50, amount: 350_000_000 }],
    }
    const s = financeSummaryToPesos(raw)
    expect(s.monthly_revenue).toBe(12_800_000)
    expect(s.net_profit).toBe(7_000_000)
    expect(s.revenue_by_day).toEqual([1_000, 2_500])
    expect(s.payroll[0].amount).toBe(1_600_000)
    expect(s.pending_vouchers[0].amount).toBe(180_000)
    expect(s.partners[0].amount).toBe(3_500_000)
    expect(s.partners[0].percentage).toBe(50) // el porcentaje NO se divide
  })
})

describe('dashboard: ingresos en centavos', () => {
  it('convierte ingresos y serie diaria sin tocar conteos ni variaciones', () => {
    const d = dashboardToPesos({ ...DEMO_DASHBOARD, monthlyRevenue: 1_280_000_000, revenueByDay: [500_000, 1_000_000], activeStudents: 42 })
    expect(d.monthlyRevenue).toBe(12_800_000)
    expect(d.revenueByDay).toEqual([5_000, 10_000])
    expect(d.activeStudents).toBe(42)
    expect(d.variation).toEqual(DEMO_DASHBOARD.variation)
  })
})
