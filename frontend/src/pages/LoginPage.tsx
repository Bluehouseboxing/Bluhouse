import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { motion } from 'framer-motion'
import { isMfaRequiredError, useAuth } from '../hooks/useAuth'
import { ApiError } from '../lib/api'
import gymConfig from '../config/gym.config'
import BhbLogo from '../components/ui/BhbLogo'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [needsMfa, setNeedsMfa] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await login({
        phone_e164: phone,
        password,
        totp_code: needsMfa ? totpCode : undefined,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (isMfaRequiredError(err)) {
        setNeedsMfa(true)
        setError('Ingresa el código de tu autenticador (MFA).')
      } else if (err instanceof ApiError) {
        setError('Teléfono o contraseña incorrectos.')
      } else {
        setError('No se pudo conectar con el servidor.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-light-workspace)]">
      {/* Columna de marca: solo visible en pantallas grandes, es la primera impresion de la demo */}
      <div className="ladder-bg relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[var(--bg-dark-sidebar)] text-white lg:flex">
        <div className="vendas" aria-hidden="true" />
        <div className="flex flex-1 flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <BhbLogo variant="white" size={44} />
            <span className="font-display text-xl font-bold uppercase tracking-wide">{gymConfig.gymName}</span>
          </div>

          <div>
            <p className="eyebrow !text-[var(--brand-cyan)]">Panel del club</p>
            <h1 className="mt-3 font-display text-6xl font-bold uppercase leading-[0.95] tracking-tight">
              Más que un club,
              <br />
              una forma diferente
              <br />
              de vivir el boxeo
            </h1>
            <p className="mt-6 flex items-center gap-1.5 text-sm text-slate-400">
              <MapPin strokeWidth={1.75} size={14} aria-hidden="true" />
              Engativá, Bogotá
            </p>
          </div>

          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">El poder de cambiar vidas</p>
        </div>
      </div>

      <div className="flex w-full flex-1 items-center justify-center px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-sm">
          <form onSubmit={handleSubmit} className="rounded-xl border border-[var(--line)] bg-white p-8">
            <h1 className="page-title mb-4 lg:hidden">{gymConfig.gymName}</h1>
            <h2 className="mb-1 font-display text-2xl font-bold text-[var(--ink)]">Entrar</h2>
            <p className="mb-6 text-sm text-[var(--muted)]">Con el teléfono y la contraseña de tu cuenta.</p>

            <label htmlFor="login-phone" className="mb-1 block text-sm font-medium text-slate-700">Teléfono</label>
            <input
              id="login-phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="+573001234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-describedby={error ? 'login-error' : undefined}
              className="input mb-4"
            />

            <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-slate-700">Contraseña</label>
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={error ? 'login-error' : undefined}
              className="input mb-4"
            />

            {needsMfa && (
              <>
                <label htmlFor="login-totp" className="mb-1 block text-sm font-medium text-slate-700">Código MFA</label>
                <input
                  id="login-totp"
                  name="totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="input mb-4"
                />
              </>
            )}

            {error && (
              <p id="login-error" role="alert" className="mb-4 text-sm font-medium text-[#b3261e]">
                {error}
              </p>
            )}

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={{ scale: 0.97 }}
              className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? 'Ingresando...' : 'Ingresar'}
            </motion.button>
          </form>

        </div>
      </div>
    </div>
  )
}
