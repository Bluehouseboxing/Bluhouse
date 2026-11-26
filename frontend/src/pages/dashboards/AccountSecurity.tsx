import { useState } from 'react'
import type { FormEvent } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import Card from '../../components/ui/Card'
import { useToast } from '../../components/ui/Toast'
import { api, ApiError } from '../../lib/api'
import { useAuth } from '../../hooks/useAuth'

const inputClass = 'input mb-3'

function detailOf(err: unknown): string {
  return err instanceof ApiError ? String((err.body as { detail?: unknown } | null)?.detail ?? '') : ''
}

function ChangePassword() {
  const { showToast } = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (next.length < 12) return setError('La clave nueva debe tener al menos 12 caracteres.')
    if (next !== confirm) return setError('La confirmacion no coincide con la clave nueva.')
    setBusy(true)
    try {
      await api.post('/auth/password', { current_password: current, new_password: next })
      setCurrent('')
      setNext('')
      setConfirm('')
      showToast('Clave actualizada. Se cerraron tus otras sesiones.', 'success')
    } catch (err) {
      const d = detailOf(err)
      setError(
        d.includes('incorrect') ? 'La clave actual no es correcta.' : d.includes('different') ? 'La clave nueva debe ser distinta de la actual.' : 'No se pudo cambiar la clave. Intenta de nuevo.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} aria-label="Cambiar clave">
      <label htmlFor="pw-current" className="mb-1 block text-sm font-medium text-slate-700">Clave actual</label>
      <input id="pw-current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
      <label htmlFor="pw-new" className="mb-1 block text-sm font-medium text-slate-700">Clave nueva (minimo 12 caracteres)</label>
      <input id="pw-new" type="password" autoComplete="new-password" required minLength={12} value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
      <label htmlFor="pw-confirm" className="mb-1 block text-sm font-medium text-slate-700">Repite la clave nueva</label>
      <input id="pw-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
      {error && <p role="alert" className="mb-3 text-sm text-[var(--risk-red)]">{error}</p>}
      <button type="submit" disabled={busy} className="min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
        {busy ? 'Guardando...' : 'Cambiar clave'}
      </button>
    </form>
  )
}

interface MfaSetup {
  secret: string
  otpauth_uri: string
  qr_png_base64: string
}

function TwoStep() {
  const { user, refreshUser } = useAuth()
  const { showToast } = useToast()
  const [password, setPassword] = useState('')
  const [setup, setSetup] = useState<MfaSetup | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user?.mfa_enabled) {
    return (
      <p className="flex items-center gap-2 text-sm text-[var(--risk-green)]">
        <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
        Verificacion en dos pasos activa. Te pediremos el codigo de tu app al iniciar sesion.
      </p>
    )
  }

  async function start(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      setSetup(await api.post<MfaSetup>('/auth/mfa/setup', { password }))
      setPassword('')
    } catch (err) {
      setError(detailOf(err).includes('incorrect') ? 'La clave no es correcta.' : 'No se pudo iniciar la activacion.')
    } finally {
      setBusy(false)
    }
  }

  async function confirm(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await api.post('/auth/mfa/enable', { code })
      await refreshUser()
      showToast('Verificacion en dos pasos activada.', 'success')
    } catch {
      setError('Ese codigo no es valido. Revisa que la hora de tu telefono sea automatica e intenta con el siguiente.')
    } finally {
      setBusy(false)
    }
  }

  if (!setup) {
    return (
      <form onSubmit={start} aria-label="Activar verificacion en dos pasos">
        <p className="mb-3 text-sm text-slate-600">
          Usa una app como Google Authenticator o Authy. Por seguridad, confirma primero tu clave.
        </p>
        <label htmlFor="mfa-pw" className="mb-1 block text-sm font-medium text-slate-700">Tu clave</label>
        <input id="mfa-pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        {error && <p role="alert" className="mb-3 text-sm text-[var(--risk-red)]">{error}</p>}
        <button type="submit" disabled={busy} className="min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
          {busy ? 'Preparando...' : 'Activar'}
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={confirm} aria-label="Confirmar codigo">
      <p className="mb-3 text-sm text-slate-600">Escanea el codigo QR con tu app y escribe el codigo de 6 digitos que muestra.</p>
      <img src={`data:image/png;base64,${setup.qr_png_base64}`} alt="Codigo QR para tu app de autenticacion" className="mb-3 h-44 w-44 rounded-lg border border-slate-200" />
      <p className="mb-3 text-xs text-slate-500">
        ¿No puedes escanear? Ingresa esta clave a mano: <span className="select-all break-all font-mono text-slate-800">{setup.secret}</span>
      </p>
      <label htmlFor="mfa-code" className="mb-1 block text-sm font-medium text-slate-700">Codigo de 6 digitos</label>
      <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className={inputClass} />
      {error && <p role="alert" className="mb-3 text-sm text-[var(--risk-red)]">{error}</p>}
      <button type="submit" disabled={busy || code.length !== 6} className="min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
        {busy ? 'Verificando...' : 'Confirmar y activar'}
      </button>
    </form>
  )
}

/** Seguridad de la cuenta: cambiar clave y verificacion en dos pasos. */
export default function AccountSecurity() {
  return (
    <div className="mt-6 grid max-w-3xl grid-cols-1 gap-6 md:grid-cols-2">
      <Card>
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" /> Cambiar clave
        </h2>
        <ChangePassword />
      </Card>
      <Card>
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" /> Verificacion en dos pasos
        </h2>
        <TwoStep />
      </Card>
    </div>
  )
}
