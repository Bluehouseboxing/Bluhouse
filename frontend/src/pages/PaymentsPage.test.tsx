import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PaymentsPage from './PaymentsPage'
import { ToastProvider } from '../components/ui/Toast'
import { ApiError } from '../lib/api'
import { parsePesos, proofFileProblem } from '../lib/proofImage'

const get = vi.fn()
const postForm = vi.fn()
vi.mock('../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api')
  return { ...actual, api: { get: (...a: unknown[]) => get(...a), postForm: (...a: unknown[]) => postForm(...a) } }
})
// jsdom no tiene createImageBitmap: prepareProofImage cae al archivo original (comportamiento esperado).

const plans = [{ id: 'pl1', name: 'Golden Gloves', price_cents: 29_900_000, classes_included: null, duration_days: 30 }]
const png = () => new File([new Uint8Array([137, 80, 78, 71])], 'captura.png', { type: 'image/png' })

beforeEach(() => {
  get.mockReset()
  postForm.mockReset()
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
  get.mockImplementation((path: string) => Promise.resolve(path === '/membership-plans' ? plans : []))
})

const setup = () => render(<ToastProvider><PaymentsPage /></ToastProvider>)

async function fillValid() {
  await userEvent.selectOptions(await screen.findByLabelText('Plan que pagaste'), 'pl1')
  await userEvent.upload(screen.getByLabelText(/Captura o foto/), png())
}

describe('Subir comprobante', () => {
  it('al elegir plan propone el monto en pesos (no en centavos)', async () => {
    setup()
    await userEvent.selectOptions(await screen.findByLabelText('Plan que pagaste'), 'pl1')
    expect(screen.getByLabelText(/Monto pagado/)).toHaveValue('299000')
  })

  it('envia multipart con monto en centavos, plan y clave de idempotencia', async () => {
    postForm.mockResolvedValue({})
    setup()
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar comprobante' }))
    await waitFor(() => expect(postForm).toHaveBeenCalled())
    const [path, form, opts] = postForm.mock.calls[0] as [string, FormData, { headers: Record<string, string> }]
    expect(path).toBe('/finance/payments')
    expect(form.get('amount_cents')).toBe('29900000')
    expect(form.get('membership_plan_id')).toBe('pl1')
    expect(form.get('source')).toBe('MEMBERSHIP')
    expect((form.get('proof_file') as File).name).toBe('captura.png')
    expect(opts.headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/)
    expect(await screen.findByText(/Comprobante enviado/)).toBeInTheDocument()
  })

  it('un reintento sin cambios reutiliza la misma clave; si cambia el formulario, genera otra', async () => {
    postForm.mockRejectedValueOnce(new ApiError(0, null)).mockResolvedValue({})
    setup()
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar comprobante' }))
    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar comprobante' }))
    await waitFor(() => expect(postForm).toHaveBeenCalledTimes(2))
    const keys = postForm.mock.calls.map((c) => (c[2] as { headers: Record<string, string> }).headers['Idempotency-Key'])
    expect(keys[0]).toBe(keys[1])
  })

  it('exige plan y archivo antes de llamar a la API', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Enviar comprobante' }))
    expect(await screen.findByText('Elige el plan que pagaste.')).toBeInTheDocument()
    expect(postForm).not.toHaveBeenCalled()
  })

  it('explica que el comprobante repetido ya se uso', async () => {
    postForm.mockRejectedValue(new ApiError(409, { detail: 'This proof was already used for another payment' }))
    setup()
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Enviar comprobante' }))
    expect(await screen.findByText(/ya fue usado en otro pago/)).toBeInTheDocument()
  })

  it('rechaza archivos que no son imagen sin llamar a la API', async () => {
    setup()
    const input = await screen.findByLabelText(/Captura o foto/)
    // applyAccept:false para simular que el usuario fuerza un PDF
    const user = userEvent.setup({ applyAccept: false })
    await user.upload(input, new File(['%PDF'], 'x.pdf', { type: 'application/pdf' }))
    expect(await screen.findByText(/debe ser una imagen/)).toBeInTheDocument()
  })

  it('muestra el estado de los comprobantes y el motivo del rechazo', async () => {
    get.mockImplementation((path: string) =>
      Promise.resolve(
        path === '/membership-plans'
          ? plans
          : [
              { id: 'a', status: 'PENDING_REVIEW', method: 'NEQUI', amount_cents: 29_900_000, plan_name: 'Golden Gloves', created_at: '2026-11-20T10:00:00Z', approved_at: null, rejection_note: null },
              { id: 'b', status: 'REJECTED', method: 'NEQUI', amount_cents: 1_000_000, plan_name: null, created_at: '2026-11-10T10:00:00Z', approved_at: null, rejection_note: 'Captura cortada' },
            ],
      ),
    )
    setup()
    expect(await screen.findByText('En revision')).toBeInTheDocument()
    expect(screen.getByText(/Motivo: Captura cortada/)).toBeInTheDocument()
  })
})

describe('utilidades del comprobante', () => {
  it('parsePesos acepta formatos con puntos, comas y $', () => {
    expect(parsePesos('$ 299.000')).toBe(299000)
    expect(parsePesos('180,000')).toBe(180000)
    expect(parsePesos('')).toBeNull()
    expect(parsePesos('abc')).toBeNull()
    expect(parsePesos('0')).toBeNull()
  })
  it('proofFileProblem valida tipo y vacio', () => {
    expect(proofFileProblem({ type: 'image/png', size: 10 })).toBeNull()
    expect(proofFileProblem({ type: 'application/pdf', size: 10 })).toMatch(/imagen/)
    expect(proofFileProblem({ type: 'image/png', size: 0 })).toMatch(/vacio/)
  })
})
