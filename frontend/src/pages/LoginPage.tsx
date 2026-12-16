import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, MapPin, MessageCircle } from 'lucide-react'
import { motion } from 'framer-motion'
import { isMfaRequiredError, useAuth } from '../hooks/useAuth'
import { ApiError } from '../lib/api'
import gymConfig from '../config/gym.config'
import BhbLogo from '../components/ui/BhbLogo'
import { GloveArt } from '../components/ui/illustrations'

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

  const label = 'mb-1.5 block text-sm font-medium text-[var(--ink)]'

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--bg-dark-sidebar)] lg:flex-row">
      {/* Resplandores de marca (CSS puro) para que el fondo oscuro no sea plano. */}
      <div aria-hidden="true" className="hero-blob absolute -left-32 -top-32 h-[28rem] w-[28rem] bg-[var(--brand-primary)] opacity-40" />
      <div aria-hidden="true" className="hero-blob absolute -bottom-40 -right-20 h-[30rem] w-[30rem] bg-[var(--brand-cyan)] opacity-20" />

      {/* Columna de marca en pantallas grandes */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <GloveArt className="pointer-events-none absolute -bottom-16 -right-10 h-[26rem] w-[26rem] text-white opacity-[0.07]" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <BhbLogo variant="white" size={44} />
          <span className="font-display text-xl font-bold uppercase tracking-wide">{gymConfig.gymName}</span>
        </div>

        <motion.div
          className="relative"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <p className="eyebrow !text-[var(--brand-cyan)]">Panel del club</p>
          <h1 className="mt-3 font-display text-6xl font-bold uppercase leading-[0.95] tracking-tight">
            Más que un club,
            <br />
            una forma diferente
            <br />
            de vivir el boxeo
          </h1>
          <p className="mt-6 flex items-center gap-1.5 text-sm text-slate-300">
            <MapPin strokeWidth={1.75} size={14} aria-hidden="true" />
            Engativá, Bogotá
          </p>
        </motion.div>

        <p className="relative font-display text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">El poder de cambiar vidas</p>
      </div>

      <div className="relative flex w-full flex-1 items-center justify-center px-4 py-10 lg:w-1/2">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut', delay: 0.1 }}
        >
          <div className="mb-6 flex items-center gap-3 text-white lg:hidden">
            <BhbLogo variant="white" size={40} />
            <div className="leading-tight">
              <h1 className="font-display text-2xl font-bold uppercase tracking-wide">{gymConfig.gymName}</h1>
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Panel del club</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-8 shadow-[0_30px_60px_-20px_rgba(2,6,40,0.75)] ring-1 ring-white/20">
            <h2 className="font-display text-3xl font-bold text-[var(--ink)]">Bienvenido</h2>
            <p className="mb-6 mt-1 text-sm text-[var(--muted)]">Entra con el teléfono y la contraseña de tu cuenta.</p>

            <label htmlFor="login-phone" className={label}>Teléfono</label>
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

            <label htmlFor="login-password" className={label}>Contraseña</label>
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
                <label htmlFor="login-totp" className={label}>Código MFA</label>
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
              <p id="login-error" role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-[#b3261e]">
                {error}
              </p>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-brand w-full">
              {isSubmitting ? 'Ingresando...' : 'Ingresar'}
              {!isSubmitting && <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            ¿No puedes entrar?{' '}
            <a href={gymConfig.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-slate-200 underline-offset-4 hover:underline">
              <MessageCircle size={12} aria-hidden="true" /> Escríbenos por WhatsApp
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
