import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, Clock3, ImagePlus, Receipt, XCircle } from 'lucide-react'
import Card from '../components/ui/Card'
import IconChip from '../components/ui/IconChip'
import LoadError from '../components/ui/LoadError'
import Skeleton from '../components/ui/Skeleton'
import { useToast } from '../components/ui/Toast'
import { useResource } from '../hooks/useResource'
import { api, ApiError } from '../lib/api'
import { centsToPesos, type MyPayment } from '../lib/apiTypes'
import { MAX_PROOF_BYTES, parsePesos, prepareProofImage, proofFileProblem } from '../lib/proofImage'

interface Plan {
  id: string
  name: string
  price_cents: number
  classes_included: number | null
  duration_days: number
}

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const METHODS: { value: string; label: string }[] = [
  { value: 'NEQUI', label: 'Nequi' },
  { value: 'DAVIPLATA', label: 'Daviplata' },
  { value: 'BANK_TRANSFER', label: 'Transferencia bancaria' },
  { value: 'CASH', label: 'Efectivo' },
  { value: 'OTHER', label: 'Otro' },
]
const MAX_PESOS = 50_000_000

const STATUS: Record<MyPayment['status'], { label: string; icon: typeof Clock3; color: string }> = {
  PENDING_REVIEW: { label: 'En revision', icon: Clock3, color: 'text-[var(--risk-yellow)]' },
  APPROVED: { label: 'Aprobado', icon: CheckCircle2, color: 'text-[var(--risk-green)]' },
  REJECTED: { label: 'Rechazado', icon: XCircle, color: 'text-[var(--risk-red)]' },
}

function errorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return 'No pudimos enviar el comprobante. Revisa tu conexion e intenta de nuevo.'
  const detail = String((err.body as { detail?: unknown } | null)?.detail ?? '')
  if (err.status === 409 && detail.includes('already used')) return 'Ese comprobante ya fue usado en otro pago. Si es un error, escribenos por WhatsApp.'
  if (err.status === 413) return 'La imagen pesa demasiado. Prueba con una captura de pantalla.'
  if (err.status === 400) return 'Esa imagen no se pudo leer. Sube una captura o foto del comprobante en JPG o PNG.'
  if (err.status === 404) return 'Ese plan ya no esta disponible. Recarga la pagina y elige otro.'
  if (err.status === 422) return 'Revisa el monto: debe ser un valor valido.'
  if (err.status === 503) return 'Por ahora no podemos recibir comprobantes aqui. Enviaselo al club por WhatsApp.'
  return 'No pudimos enviar el comprobante. Intenta de nuevo.'
}

/** Pagos del alumno: sube el comprobante de su mensualidad y ve si ya lo revisaron. */
export default function PaymentsPage() {
  const { showToast } = useToast()
  const loadPlans = useCallback(() => api.get<Plan[]>('/membership-plans'), [])
  const loadMine = useCallback(() => api.get<MyPayment[]>('/finance/payments/mine'), [])
  const plans = useResource(loadPlans)
  const mine = useResource(loadMine)

  const [planId, setPlanId] = useState('')
  const [amountText, setAmountText] = useState('')
  const [method, setMethod] = useState('NEQUI')
  const [note, setNote] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // Una clave de idempotencia por intento: si la red falla DESPUES de que el servidor guardo el pago, reintentar el
  // mismo envio no lo duplica. Si el alumno cambia algo del formulario, es otro envio y la clave se renueva.
  const idempotencyKey = useRef<string | null>(null)
  useEffect(() => {
    idempotencyKey.current = null
  }, [planId, amountText, method, file, note])

  const plan = useMemo(() => plans.data?.find((p) => p.id === planId) ?? null, [plans.data, planId])

  useEffect(() => {
    if (!file) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function choosePlan(id: string) {
    setPlanId(id)
    const p = plans.data?.find((x) => x.id === id)
    setAmountText(p ? String(centsToPesos(p.price_cents)) : '')
  }

  async function chooseFile(picked: File | undefined) {
    setFileError(null)
    if (!picked) return setFile(null)
    const problem = proofFileProblem(picked)
    if (problem) {
      setFile(null)
      return setFileError(problem)
    }
    const ready = await prepareProofImage(picked)
    if (ready.size > MAX_PROOF_BYTES) {
      setFile(null)
      return setFileError('La imagen pesa demasiado incluso comprimida. Prueba con una captura de pantalla.')
    }
    setFile(ready)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const pesos = parsePesos(amountText)
    if (!plan) return setFormError('Elige el plan que pagaste.')
    if (pesos === null || pesos > MAX_PESOS) return setFormError('Escribe el monto que pagaste, solo numeros.')
    if (!file) return setFormError('Adjunta la captura o foto del comprobante.')

    const form = new FormData()
    form.append('source', 'MEMBERSHIP')
    form.append('method', method)
    form.append('amount_cents', String(pesos * 100))
    form.append('membership_plan_id', plan.id)
    if (note.trim()) form.append('notes', note.trim())
    form.append('proof_file', file, file.name)

    idempotencyKey.current ??= crypto.randomUUID()
    setBusy(true)
    try {
      await api.postForm('/finance/payments', form, { headers: { 'Idempotency-Key': idempotencyKey.current } })
      showToast('Comprobante enviado. El club lo revisara pronto.', 'success')
      setPlanId('')
      setAmountText('')
      setNote('')
      setFile(null)
      if (fileInput.current) fileInput.current.value = ''
      idempotencyKey.current = null
      mine.reload()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Mis pagos</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={ImagePlus} color="blue" size="sm" />
            <p className="text-sm font-medium text-slate-900">Subir comprobante de pago</p>
          </div>
          <p className="mb-4 text-sm text-slate-600">
            Paga por Nequi, Daviplata o transferencia, y sube aqui la captura. Cuando el club la revise, tu membresia se activa.
          </p>

          {plans.error && !plans.data && <LoadError what="los planes" error={plans.error} onRetry={plans.reload} />}
          {plans.isLoading && !plans.data && <Skeleton className="h-40 w-full" />}
          {plans.data && (
            <form onSubmit={submit} noValidate aria-label="Subir comprobante">
              <label htmlFor="pay-plan" className="mb-1 block text-sm font-medium text-slate-700">Plan que pagaste</label>
              <select id="pay-plan" value={planId} onChange={(e) => choosePlan(e.target.value)} className="input mb-3">
                <option value="">Elige un plan...</option>
                {plans.data.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {money.format(centsToPesos(p.price_cents))}
                  </option>
                ))}
              </select>

              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pay-amount" className="mb-1 block text-sm font-medium text-slate-700">Monto pagado (COP)</label>
                  <input id="pay-amount" inputMode="numeric" autoComplete="off" value={amountText} onChange={(e) => setAmountText(e.target.value)} placeholder="180000" className="input" />
                </div>
                <div>
                  <label htmlFor="pay-method" className="mb-1 block text-sm font-medium text-slate-700">Como pagaste</label>
                  <select id="pay-method" value={method} onChange={(e) => setMethod(e.target.value)} className="input">
                    {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
              </div>
              {plan && parsePesos(amountText) !== null && parsePesos(amountText) !== centsToPesos(plan.price_cents) && (
                <p className="mb-3 text-xs text-slate-500">
                  Este monto es distinto al precio del plan ({money.format(centsToPesos(plan.price_cents))}). No hay problema: el club lo revisa.
                </p>
              )}

              <label htmlFor="pay-file" className="mb-1 block text-sm font-medium text-slate-700">Captura o foto del comprobante</label>
              <input
                id="pay-file"
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => chooseFile(e.target.files?.[0])}
                className="mb-2 block w-full text-sm text-slate-600 file:mr-3 file:min-h-[44px] file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:text-sm file:font-medium file:text-slate-700"
              />
              {fileError && <p role="alert" className="mb-2 text-sm text-[var(--risk-red)]">{fileError}</p>}
              {preview && <img src={preview} alt="Vista previa del comprobante" className="mb-3 max-h-56 rounded-lg border border-slate-200" />}

              <label htmlFor="pay-note" className="mb-1 block text-sm font-medium text-slate-700">Nota (opcional)</label>
              <input id="pay-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className="input mb-4" placeholder="Ej: pague desde la cuenta de mi mama" />

              {formError && <p role="alert" className="mb-3 text-sm text-[var(--risk-red)]">{formError}</p>}
              <button type="submit" disabled={busy} className="min-h-[44px] w-full rounded-lg bg-[var(--brand-primary)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
                {busy ? 'Enviando...' : 'Enviar comprobante'}
              </button>
            </form>
          )}
        </Card>

        <Card className="self-start lg:col-span-2">
          <div className="mb-4 flex items-center gap-2.5">
            <IconChip icon={Receipt} color="purple" size="sm" />
            <p className="text-sm font-medium text-slate-900">Mis comprobantes</p>
          </div>
          {mine.error && !mine.data && <LoadError what="tus pagos" error={mine.error} onRetry={mine.reload} />}
          {mine.isLoading && !mine.data && <Skeleton className="h-16 w-full" />}
          {mine.data && mine.data.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Aun no has enviado comprobantes.</p>}
          {mine.data && mine.data.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {mine.data.map((p) => {
                const s = STATUS[p.status]
                const Icon = s.icon
                return (
                  <li key={p.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">{p.plan_name ?? 'Pago'}</p>
                        <p className="text-xs text-slate-500">
                          {money.format(centsToPesos(p.amount_cents))} · {new Date(p.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                      <span className={`flex items-center gap-1 text-xs font-medium ${s.color}`}>
                        <Icon size={13} strokeWidth={1.75} aria-hidden="true" />
                        {s.label}
                      </span>
                    </div>
                    {p.status === 'REJECTED' && (
                      <p className="mt-1.5 rounded-md bg-red-50 p-2 text-xs text-red-800">
                        {p.rejection_note ? `Motivo: ${p.rejection_note}. ` : ''}Puedes enviar uno nuevo.
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
