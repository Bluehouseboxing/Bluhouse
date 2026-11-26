// Cliente fetch minimo. El backend usa cookies HttpOnly para auth, por lo que
// este cliente NUNCA lee/escribe tokens en localStorage: el browser envia las
// cookies automaticamente siempre que se use `credentials: 'include'`.
const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'

export const AUTH_EXPIRED_EVENT = 'auth:expired'

export class ApiError extends Error {
  status: number
  body: unknown

  constructor(status: number, body: unknown, message?: string) {
    super(message ?? `Request failed with status ${status}`)
    this.status = status
    this.body = body
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  /** Evita el intento de refresh automatico (usado por /auth/refresh en si mismo). */
  skipAuthRetry?: boolean
}

/** 'ok' = sesion renovada; 'denied' = el servidor rechazo el refresh (401/403: sesion perdida);
 *  'error' = fallo de red o 5xx (NO se cierra la sesion por un tropiezo temporal). */
type RefreshOutcome = 'ok' | 'denied' | 'error'

let refreshPromise: Promise<RefreshOutcome> | null = null

async function tryRefresh(): Promise<RefreshOutcome> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res): RefreshOutcome => (res.ok ? 'ok' : res.status === 401 || res.status === 403 ? 'denied' : 'error'))
      .catch((): RefreshOutcome => 'error')
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuthRetry, headers, ...rest } = options

  const init: RequestInit = {
    ...rest,
    credentials: 'include',
    headers: {
      // FormData: el navegador pone el Content-Type con su boundary; fijarlo a mano rompe la subida.
      ...(body !== undefined && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  }

  const response = await fetch(`${API_BASE_URL}${path}`, init)

  if (response.status === 401 && !skipAuthRetry && path !== '/auth/refresh') {
    const refreshed = await tryRefresh()
    if (refreshed === 'ok') {
      return request<T>(path, { ...options, skipAuthRetry: true })
    }
    // Refresh fallido: la sesion expiro de verdad. Se avisa a toda la app (AuthProvider
    // la cierra y ProtectedRoute manda a /login) en vez de dejar pantallas rotas.
    // /auth/login y /auth/me devuelven 401 de forma esperada, no cuentan como expiracion.
    if (refreshed === 'denied' && path !== '/auth/login' && path !== '/auth/me') {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
  }

  if (!response.ok) {
    let parsedBody: unknown = null
    try {
      parsedBody = await response.json()
    } catch {
      // respuesta sin cuerpo JSON (p.ej. 204 o error de red formateado distinto)
    }
    throw new ApiError(response.status, parsedBody)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
  /** Envia un formulario multipart (subida de archivos). */
  postForm: <T>(path: string, form: FormData, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body: form }),
  /** Descarga un archivo binario (p. ej. el comprobante de un pago) con la sesion del usuario. */
  getBlob: async (path: string): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}${path}`, { credentials: 'include' })
    if (!response.ok) throw new ApiError(response.status, null)
    return response.blob()
  },
}

export { API_BASE_URL }
