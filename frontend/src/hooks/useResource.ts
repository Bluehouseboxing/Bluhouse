import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

export interface Resource<T> {
  data: T | null
  /** Para actualizaciones optimistas locales (mover una tarjeta, aprobar un pago...). */
  setData: Dispatch<SetStateAction<T | null>>
  /** Primera carga o recarga en curso, sin datos todavia. */
  isLoading: boolean
  /** La ultima carga fallo. Con `data` previo, la pantalla puede seguir mostrandolo. */
  error: Error | null
  reload: () => void
}

/**
 * Carga un recurso de la API con estados explicitos de carga / error / reintento.
 * Antes cada pagina hacia `fetchX().then(setX).finally(() => setLoading(false))`: si la
 * API fallaba, la promesa rechazada quedaba sin atrapar y la pantalla mostraba una lista
 * vacia ("no hay alumnos"), es decir, un error disfrazado de dato.
 *
 * `fetcher` debe ser estable (funcion de modulo o useCallback); `enabled=false` pausa la carga.
 */
export function useResource<T>(fetcher: () => Promise<T>, enabled = true): Resource<T> {
  const [data, setData] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(enabled)
  const [error, setError] = useState<Error | null>(null)
  const [attempt, setAttempt] = useState(0)
  const latest = useRef(0)

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false)
      return
    }
    const id = ++latest.current
    setIsLoading(true)
    setError(null)
    fetcher()
      .then((result) => {
        if (id === latest.current) setData(result)
      })
      .catch((err: unknown) => {
        if (id === latest.current) setError(err instanceof Error ? err : new Error(String(err)))
      })
      .finally(() => {
        if (id === latest.current) setIsLoading(false)
      })
    return () => {
      // Invalida respuestas tardias de una carga anterior (reintento o desmontaje).
      latest.current++
    }
  }, [fetcher, enabled, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  return { data, setData, isLoading, error, reload }
}
