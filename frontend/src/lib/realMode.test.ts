import { describe, expect, it } from 'vitest'
import { DEMO_MODE } from './demoMode'
import { buildRoster } from './roster'
import { DEMO_CLASSES } from './demoData'

// Regresion: con la API real, la app no debe fabricar datos que parezcan reales
// (listas de asistentes, etc.). Solo VITE_DEMO_MODE=true los habilita.
describe('modo real', () => {
  it('esta activo por defecto', () => {
    expect(DEMO_MODE).toBe(false)
  })

  it('no inventa el roster de una clase', () => {
    expect(buildRoster(DEMO_CLASSES[0])).toEqual([])
  })
})
