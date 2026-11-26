import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AccountSecurity from './AccountSecurity'
import VoucherReviewModal from '../../components/finance/VoucherReviewModal'
import { ToastProvider } from '../../components/ui/Toast'
import { ApiError } from '../../lib/api'
import { financeSummaryToPesos } from '../../lib/apiTypes'
import { DEMO_FINANCE, type DemoVoucher } from '../../lib/demoData'

const post = vi.fn()
const getBlob = vi.fn()
const refreshUser = vi.fn()
let mfaEnabled = false
vi.mock('../../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../../lib/api')>('../../lib/api')
  return { ...actual, api: { post: (...a: unknown[]) => post(...a), getBlob: (...a: unknown[]) => getBlob(...a) } }
})
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u', role: 'SUPERADMIN', full_name: 'A', mfa_enabled: mfaEnabled }, refreshUser }) }))

beforeEach(() => {
  post.mockReset()
  getBlob.mockReset()
  refreshUser.mockReset()
  mfaEnabled = false
  URL.createObjectURL = vi.fn(() => 'blob:comprobante')
  URL.revokeObjectURL = vi.fn()
})

const wrap = (ui: React.ReactNode) => render(<ToastProvider>{ui}</ToastProvider>)

describe('cambiar clave', () => {
  it('no llama a la API si la confirmacion no coincide', async () => {
    wrap(<AccountSecurity />)
    await userEvent.type(screen.getByLabelText('Clave actual'), 'clave-actual-123')
    await userEvent.type(screen.getByLabelText(/Clave nueva/), 'una-clave-nueva-123')
    await userEvent.type(screen.getByLabelText('Repite la clave nueva'), 'otra-distinta-1234')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar clave' }))
    expect(await screen.findByText(/no coincide/)).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('envia clave actual y nueva y avisa que cerro las otras sesiones', async () => {
    post.mockResolvedValue({})
    wrap(<AccountSecurity />)
    await userEvent.type(screen.getByLabelText('Clave actual'), 'clave-actual-123')
    await userEvent.type(screen.getByLabelText(/Clave nueva/), 'una-clave-nueva-123')
    await userEvent.type(screen.getByLabelText('Repite la clave nueva'), 'una-clave-nueva-123')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar clave' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/password', { current_password: 'clave-actual-123', new_password: 'una-clave-nueva-123' }))
    expect(await screen.findByText(/Se cerraron tus otras sesiones/)).toBeInTheDocument()
  })

  it('una clave actual incorrecta se explica', async () => {
    post.mockRejectedValue(new ApiError(400, { detail: 'Current password is incorrect' }))
    wrap(<AccountSecurity />)
    await userEvent.type(screen.getByLabelText('Clave actual'), 'clave-equivocada1')
    await userEvent.type(screen.getByLabelText(/Clave nueva/), 'una-clave-nueva-123')
    await userEvent.type(screen.getByLabelText('Repite la clave nueva'), 'una-clave-nueva-123')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar clave' }))
    expect(await screen.findByText('La clave actual no es correcta.')).toBeInTheDocument()
  })
})

describe('verificacion en dos pasos', () => {
  it('pide la clave, muestra el QR y activa con el codigo', async () => {
    post.mockImplementation((path: string) =>
      Promise.resolve(path === '/auth/mfa/setup' ? { secret: 'JBSWY3DPEHPK3PXP', otpauth_uri: 'otpauth://x', qr_png_base64: 'AAAA' } : {}),
    )
    wrap(<AccountSecurity />)
    await userEvent.type(screen.getByLabelText('Tu clave'), 'clave-actual-123')
    await userEvent.click(screen.getByRole('button', { name: 'Activar' }))
    expect(await screen.findByAltText(/Codigo QR/)).toBeInTheDocument()
    expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeInTheDocument()

    const confirmBtn = screen.getByRole('button', { name: /Confirmar y activar/ })
    expect(confirmBtn).toBeDisabled() // hasta tener los 6 digitos
    await userEvent.type(screen.getByLabelText(/Codigo de 6 digitos/), '123456')
    await userEvent.click(confirmBtn)
    await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/mfa/enable', { code: '123456' }))
    await waitFor(() => expect(refreshUser).toHaveBeenCalled())
  })

  it('si ya esta activa solo lo informa', () => {
    mfaEnabled = true
    wrap(<AccountSecurity />)
    expect(screen.getByText(/Verificacion en dos pasos activa/)).toBeInTheDocument()
  })
})

describe('revision de comprobantes', () => {
  const voucher: DemoVoucher = { id: 'p1', student_name: 'Ana', concept: 'Mensualidad', amount: 200_000, submitted_at: '', plan_name: 'Golden Gloves', expected_amount: 299_000, has_proof: true }

  it('muestra la imagen y NO decide nada hasta que el admin lo pida', async () => {
    getBlob.mockResolvedValue(new Blob(['x'], { type: 'image/jpeg' }))
    const onDecide = vi.fn()
    render(<VoucherReviewModal voucher={voucher} busy={false} onClose={() => {}} onDecide={onDecide} />)
    expect(await screen.findByAltText(/Comprobante de pago de Ana/)).toBeInTheDocument()
    expect(getBlob).toHaveBeenCalledWith('/finance/payments/p1/proof')
    expect(onDecide).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: /Aprobar pago/ }))
    expect(onDecide).toHaveBeenCalledWith(voucher, 'APPROVED')
  })

  it('advierte cuando el monto no coincide con el precio del plan', async () => {
    getBlob.mockResolvedValue(new Blob(['x']))
    render(<VoucherReviewModal voucher={voucher} busy={false} onClose={() => {}} onDecide={() => {}} />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/no coincide con el precio del plan/)
  })

  it('si la imagen no carga, lo dice y no oculta el riesgo', async () => {
    getBlob.mockRejectedValue(new ApiError(503, null))
    render(<VoucherReviewModal voucher={voucher} busy={false} onClose={() => {}} onDecide={() => {}} />)
    expect(await screen.findByText(/No se pudo cargar la imagen/)).toBeInTheDocument()
  })

  it('la conversion de centavos incluye el precio esperado del plan', () => {
    const s = financeSummaryToPesos({ ...DEMO_FINANCE, pending_vouchers: [{ ...voucher, amount: 20_000_000, expected_amount: 29_900_000 }] })
    expect(s.pending_vouchers[0]).toMatchObject({ amount: 200_000, expected_amount: 299_000 })
  })
})
