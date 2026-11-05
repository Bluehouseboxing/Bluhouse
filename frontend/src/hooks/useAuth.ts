import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { api, ApiError } from '../lib/api'
import { DEMO_USERS } from '../lib/demoData'

export type Role = 'SUPERADMIN' | 'PARTNER' | 'COACH' | 'STUDENT'

export interface AuthUser {
  id: string
  role: Role
  full_name: string
  /** true cuando la sesion fue iniciada con uno de los botones de "Modo demo" del login, sin pasar por el backend. */
  isDemo?: boolean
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
  /** Entra sin backend como uno de los usuarios de ejemplo (ver demoData.ts), para fluir en una demo/presentacion. */
  loginDemo: (role: Role) => void
  logout: () => Promise<void>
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

  const login = useCallback(async (payload: LoginPayload) => {
    const loggedInUser = await api.post<AuthUser>('/auth/login', payload)
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const loginDemo = useCallback((role: Role) => {
    setUser(DEMO_USERS[role])
  }, [])

  const logout = useCallback(async () => {
    // Una sesion demo nunca llego a crear cookies en el backend: no hay nada que invalidar ahi.
    if (user?.isDemo) {
      setUser(null)
      return
    }
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }, [user])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, login, loginDemo, logout }),
    [user, isLoading, login, loginDemo, logout],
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
