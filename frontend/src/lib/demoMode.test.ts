import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('modo demo', () => {
  it('está APAGADO por defecto (producción): un fallo de la API se propaga, no se inventan datos', async () => {
    vi.stubEnv('VITE_DEMO_MODE', '')
    vi.resetModules()
    const { DEMO_MODE, withDemoFallback } = await import('./demoMode')
    expect(DEMO_MODE).toBe(false)
    await expect(withDemoFallback(() => Promise.reject(new Error('api caída')), { falso: true })).rejects.toThrow('api caída')
  })

  it('solo se activa con VITE_DEMO_MODE=true y entonces cae al dato demo', async () => {
    vi.stubEnv('VITE_DEMO_MODE', 'true')
    vi.resetModules()
    const { DEMO_MODE, withDemoFallback } = await import('./demoMode')
    expect(DEMO_MODE).toBe(true)
    await expect(withDemoFallback(() => Promise.reject(new Error('x')), { falso: true })).resolves.toEqual({ falso: true })
  })

  it('en modo real, un fallo de carga avisa a la app (evento) y se propaga el error', async () => {
    vi.stubEnv('VITE_DEMO_MODE', 'false')
    vi.resetModules()
    const { withDemoFallback, DATA_LOAD_FAILED_EVENT } = await import('./demoMode')
    const onFail = vi.fn()
    window.addEventListener(DATA_LOAD_FAILED_EVENT, onFail)
    await expect(withDemoFallback(() => Promise.reject(new Error('503')), null)).rejects.toThrow('503')
    expect(onFail).toHaveBeenCalledTimes(1)
    window.removeEventListener(DATA_LOAD_FAILED_EVENT, onFail)
  })

  it('"false" explícito sigue siendo apagado', async () => {
    vi.stubEnv('VITE_DEMO_MODE', 'false')
    vi.resetModules()
    expect((await import('./demoMode')).DEMO_MODE).toBe(false)
  })
})
