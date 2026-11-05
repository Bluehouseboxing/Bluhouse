import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, MapPin } from 'lucide-react'
import { motion } from 'framer-motion'
import { isMfaRequiredError, useAuth, type Role } from '../hooks/useAuth'
import { ApiError } from '../lib/api'
import gymConfig from '../config/gym.config'
import BhbLogo from '../components/ui/BhbLogo'
import { DEMO_MODE } from '../lib/demoMode'
import { DEMO_LOGIN_OPTIONS } from '../lib/demoData'

export default function LoginPage() {
  const { login, loginDemo } = useAuth()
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
        setError('Ingresa el codigo de tu autenticador (MFA).')
      } else if (err instanceof ApiError) {
        setError('Telefono o contraseña incorrectos.')
      } else {
        setError('No se pudo conectar con el servidor.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleDemoLogin(role: Role) {
    loginDemo(role)
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-light-workspace)]">
      {/* Columna de marca: solo visible en pantallas grandes, es la primera impresion de la demo */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[var(--bg-dark-sidebar)] p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, var(--brand-primary) 0%, transparent 45%), radial-gradient(circle at 80% 80%, var(--risk-red) 0%, transparent 40%)',
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <BhbLogo variant="white" size={40} />
          <span className="text-lg font-semibold">{gymConfig.gymName}</span>
        </div>

        <div className="relative z-10">
          <h1 className="mb-2 font-display text-4xl font-bold leading-tight tracking-tight">{gymConfig.gymName}</h1>
          <p className="mb-4 max-w-sm text-sm font-semibold uppercase tracking-wide text-[var(--brand-primary)]">
            {gymConfig.tagline}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-slate-400">
            <MapPin strokeWidth={1.75} size={14} />
            Engativá, Bogotá
          </p>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          ERP & Gym Manager · hecho a la medida para academias de boxeo
        </p>
      </div>

      <div className="flex w-full flex-1 items-center justify-center px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-sm">
          <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-8 shadow-sm">
            <h1 className="mb-1 text-xl font-semibold text-slate-900 lg:hidden">{gymConfig.gymName}</h1>
            <p className="mb-6 text-sm text-slate-500">Inicia sesion en tu cuenta</p>

            <label className="mb-1 block text-sm font-medium text-slate-700">Telefono</label>
            <input
              type="tel"
              required
              placeholder="+573001234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input mb-4"
            />

            <label className="mb-1 block text-sm font-medium text-slate-700">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input mb-4"
            />

            {needsMfa && (
              <>
                <label className="mb-1 block text-sm font-medium text-slate-700">Codigo MFA</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  className="input mb-4"
                />
              </>
            )}

            {error && <p className="mb-4 text-sm text-[var(--risk-red)]">{error}</p>}

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={{ scale: 0.97 }}
              className="w-full rounded-lg bg-[var(--brand-primary)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? 'Ingresando...' : 'Ingresar'}
            </motion.button>
          </form>

          {DEMO_MODE && (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Sparkles strokeWidth={1.75} size={14} className="text-[var(--brand-primary)]" />
                Modo demo - entra sin credenciales
              </div>
              <div className="space-y-2">
                {DEMO_LOGIN_OPTIONS.map((option) => (
                  <motion.button
                    key={option.role}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleDemoLogin(option.role)}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 text-sm font-medium text-slate-700 transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                  >
                    {option.label} (demo)
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
