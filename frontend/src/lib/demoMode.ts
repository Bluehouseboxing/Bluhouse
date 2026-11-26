import { useSyncExternalStore } from 'react'

// Modo demo: SOLO si se pide de forma explicita (VITE_DEMO_MODE=true, ver
// .env.development). Antes estaba activo por defecto y un fallo del backend en
// produccion mostraba datos falsos como si fueran reales; ahora el default es
// "real": si la API falla, la UI muestra el error en vez de inventar datos.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

export const DATA_LOAD_FAILED_EVENT = 'data:load-failed'

type Listener = () => void

// Store minimo (sin libreria externa) que indica si la ULTIMA carga de datos
// resuelta en la app vino del fallback demo. Lo consume el badge "Modo demo"
// del Sidebar via useSyncExternalStore para no acoplar cada pagina a React.
let usingDemoData = false
const listeners = new Set<Listener>()

function setUsingDemoData(value: boolean) {
  if (usingDemoData === value) return
  usingDemoData = value
  listeners.forEach((listener) => listener())
}

export function getUsingDemoData(): boolean {
  return usingDemoData
}

export function subscribeDemoData(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Hook para que cualquier componente (p.ej. el badge del Sidebar) sepa si la
 * ultima carga de datos de la app esta usando el fallback demo. */
export function useDemoDataActive(): boolean {
  return useSyncExternalStore(subscribeDemoData, getUsingDemoData)
}

/**
 * Intenta la llamada real primero (con timeout corto) y si falla -por backend
 * caido, endpoint aun no implementado, o CORS- cae al dato demo sin que se
 * note como error en la UI. Si el backend SI responde a tiempo, se usan los
 * datos reales y el badge de "Modo demo" se apaga.
 */
export async function withDemoFallback<T>(
  fetchReal: () => Promise<T>,
  demoValue: T,
  timeoutMs = 2500,
): Promise<T> {
  if (!DEMO_MODE) {
    try {
      return await fetchReal()
    } catch (error) {
      // Datos reales o nada: se avisa al usuario (ToastProvider escucha este evento) y se propaga el error.
      window.dispatchEvent(new CustomEvent(DATA_LOAD_FAILED_EVENT))
      throw error
    }
  }

  try {
    const result = await Promise.race([
      fetchReal(),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('demo-fallback-timeout')), timeoutMs)
      }),
    ])
    setUsingDemoData(false)
    return result
  } catch {
    setUsingDemoData(true)
    return demoValue
  }
}
