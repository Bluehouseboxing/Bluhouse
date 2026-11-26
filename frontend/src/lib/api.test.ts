import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, AUTH_EXPIRED_EVENT } from './api'

const json = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('api client', () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('envía cookies (credentials: include) y nunca toca localStorage', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }))
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    await api.get('/auth/me')
    expect(fetchMock.mock.calls[0][1].credentials).toBe('include')
    expect(spy).not.toHaveBeenCalled()
  })

  it('ante un 401 intenta refrescar y reintenta la petición una vez', async () => {
    fetchMock
      .mockResolvedValueOnce(json(401))
      .mockResolvedValueOnce(json(200)) // /auth/refresh ok
      .mockResolvedValueOnce(json(200, { data: 1 }))
    await expect(api.get('/students')).resolves.toEqual({ data: 1 })
    expect(fetchMock.mock.calls[1][0]).toContain('/auth/refresh')
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('si el refresh falla, avisa que la sesión expiró y lanza ApiError 401', async () => {
    const onExpired = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    fetchMock.mockResolvedValueOnce(json(401)).mockResolvedValueOnce(json(401))
    await expect(api.get('/students')).rejects.toMatchObject({ status: 401 })
    expect(onExpired).toHaveBeenCalledTimes(1)
    window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  })

  it('un fallo temporal del refresh (red o 5xx) NO cierra la sesión', async () => {
    const onExpired = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    fetchMock.mockResolvedValueOnce(json(401)).mockResolvedValueOnce(json(503))
    await expect(api.get('/students')).rejects.toMatchObject({ status: 401 })
    fetchMock.mockResolvedValueOnce(json(401)).mockRejectedValueOnce(new TypeError('network'))
    await expect(api.get('/students')).rejects.toMatchObject({ status: 401 })
    expect(onExpired).not.toHaveBeenCalled()
    window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  })

  it('un 401 en /auth/login o /auth/me NO cuenta como sesión expirada', async () => {
    const onExpired = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    fetchMock.mockResolvedValue(json(401))
    await expect(api.post('/auth/login', {})).rejects.toBeInstanceOf(ApiError)
    await expect(api.get('/auth/me')).rejects.toBeInstanceOf(ApiError)
    expect(onExpired).not.toHaveBeenCalled()
    window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  })

  it('204 devuelve undefined y los errores conservan el cuerpo', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await expect(api.delete('/x')).resolves.toBeUndefined()
    fetchMock.mockResolvedValueOnce(json(422, { detail: 'bad' }))
    await expect(api.post('/x', {})).rejects.toMatchObject({ status: 422, body: { detail: 'bad' } })
  })
})
