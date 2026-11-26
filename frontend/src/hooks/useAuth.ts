import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { api, ApiError, AUTH_EXPIRED_EVENT } from '../lib/api'

export type Role = 'SUPERADMIN' | 'PARTNER' | 'COACH' | 'STUDENT'

export interface AuthUser {
  id: string
  role: Role
  full_name: string
  mfa_enabled?: boolean
  /** SUPERADMIN sin MFA: el panel lo avisa y aprobar pagos / cerrar el mes quedan bloqueados. */
  mfa_setup_required?: boolean
}

interface LoginPayload {
  phone_e164: string
  password: string
  totp_code?: string
}

interface AuthContextValue {
  user: AuthUser | null
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<AuthUser>
  logout: () => Promise<void>
  /** Vuelve a leer /auth/me (p. ej. despues de activar MFA). */
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    api
      .get<AuthUser>('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false))
  }, [])

  // Sesion expirada en cualquier llamada: cerrar la sesion local .
  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const loggedInUser = await api.post<AuthUser>('/auth/login', payload)
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }, [])

  const refreshUser = useCallback(async () => {
    setUser(await api.get<AuthUser>('/auth/me'))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, login, logout, refreshUser }),
    [user, isLoading, login, logout, refreshUser],
  )

  return createElement(AuthContext.Provider, { value }, children)
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider')
  }
  return ctx
}

/** Helper para detectar el error especifico de MFA requerido que devuelve el backend en /auth/login. */
export function isMfaRequiredError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  if (error.status !== 401 && error.status !== 400) return false
  const body = error.body as { detail?: string; code?: string } | null
  const detail = (body?.detail ?? body?.code ?? '').toString().toLowerCase()
  return detail.includes('mfa') || detail.includes('totp')
}
