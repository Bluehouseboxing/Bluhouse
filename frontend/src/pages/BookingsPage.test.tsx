import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BookingsPage from './BookingsPage'
import { ToastProvider } from '../components/ui/Toast'
import { ApiError } from '../lib/api'
import { reserveErrorMessage } from '../lib/apiTypes'

const get = vi.fn()
const post = vi.fn()
vi.mock('../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api')
  return { ...actual, api: { get: (...a: unknown[]) => get(...a), post: (...a: unknown[]) => post(...a) } }
})

const soon = new Date(Date.now() + 30 * 3600 * 1000).toISOString()
const cls = (over = {}) => ({ id: 'c1', title: 'Boxeo Fundamentos', coach_name: 'Yeison', starts_at: soon, program: 'BOX', capacity_bags: 8, capacity_headcount: null, confirmed_count: 3, waitlist_count: 0, ...over })
const booking = (over = {}) => ({ id: 'b1', class_id: 'c9', class_name: 'BETS Fuerza', starts_at: soon, status: 'CONFIRMED', coach_name: 'Katherine', cancel_refunds_credit: true, cancellation_window_hours: 3, ...over })

function setup(classes: unknown[], mine: unknown[]) {
  get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/classes') ? classes : mine))
  return render(<MemoryRouter><ToastProvider><BookingsPage /></ToastProvider></MemoryRouter>)
}

beforeEach(() => {
  get.mockReset()
  post.mockReset()
})

describe('Reservas del alumno', () => {
  it('lista las clases y reserva enviando el id de la clase elegida (sin pegar uuid)', async () => {
    post.mockResolvedValue({ status: 'CONFIRMED' })
    setup([cls()], [])
    await userEvent.click(await screen.findByRole('button', { name: /Reservar Boxeo Fundamentos/ }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings', { class_session_id: 'c1' }))
    expect(await screen.findByText('Reserva confirmada.')).toBeInTheDocument()
  })

  it('una clase llena ofrece lista de espera', async () => {
    setup([cls({ confirmed_count: 8 })], [])
    expect(await screen.findByRole('button', { name: /Unirme a la lista de espera de Boxeo Fundamentos/ })).toBeInTheDocument()
  })

  it('una clase ya reservada no se puede reservar otra vez', async () => {
    setup([cls({ id: 'c9' })], [booking()])
    expect(await screen.findAllByText('Reservada')).not.toHaveLength(0)
    expect(screen.queryByRole('button', { name: /Reservar Boxeo/ })).not.toBeInTheDocument()
  })

  it('un 402 sin clases restantes explica el motivo en espanol', async () => {
    post.mockRejectedValue(new ApiError(402, { detail: 'No classes remaining' }))
    setup([cls()], [])
    await userEvent.click(await screen.findByRole('button', { name: /Reservar Boxeo/ }))
    expect(await screen.findByText(/Ya no te quedan clases/)).toBeInTheDocument()
  })

  it('cancelar pide confirmacion y avisa cuando se pierde el credito', async () => {
    post.mockResolvedValue({})
    setup([], [booking({ cancel_refunds_credit: false })])
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/la clase se descuenta/)).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled() // todavia no se cancelo
    await userEvent.click(within(alert).getByRole('button', { name: /Si, cancelar/ }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings/b1/cancel'))
  })

  it('si cancelar es gratis lo dice', async () => {
    setup([], [booking()])
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(await screen.findByText(/te devolvemos la clase/)).toBeInTheDocument()
  })
})

describe('mensajes de error de reserva', () => {
  it.each([
    [402, 'No active membership', /membresia no esta vigente/],
    [403, '', /no incluye ese programa/],
    [409, '', /Ya tienes un cupo/],
    [400, '', /ya empezo/],
    [500, '', /No se pudo crear/],
  ])('%s', (status, detail, re) => {
    expect(reserveErrorMessage(status as number, detail as string)).toMatch(re as RegExp)
  })
})
