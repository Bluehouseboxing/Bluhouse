import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import StudentHome from './StudentHome'
import CoachHome from './CoachHome'
import { ToastProvider } from '../../components/ui/Toast'
import { ApiError } from '../../lib/api'

const get = vi.fn()
const post = vi.fn()
vi.mock('../../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../../lib/api')>('../../lib/api')
  return { ...actual, api: { get: (...a: unknown[]) => get(...a), post: (...a: unknown[]) => post(...a) } }
})

const wrap = (ui: React.ReactNode) => render(<MemoryRouter><ToastProvider>{ui}</ToastProvider></MemoryRouter>)
const future = new Date(Date.now() + 26 * 3600 * 1000).toISOString()

beforeEach(() => {
  get.mockReset()
  post.mockReset()
})

describe('panel del alumno (datos reales)', () => {
  const me = {
    full_name: 'Ana Perea', classes_remaining: 5, unlimited: false, plan_name: 'Golden Gloves 8',
    membership_expires_on: '2099-01-01', membership_active: true, last_attendance_on: null,
    risk: 'GREEN', enrolled_programs: ['BOX'], attended_last_30_days: 6, streak_weeks: 3,
  }

  it('muestra membresia, constancia y proxima clase de la API', async () => {
    get.mockImplementation((path: string) =>
      Promise.resolve(path === '/students/me' ? me : [{ id: 'b1', class_id: 'c1', class_name: 'Boxeo Fundamentos', starts_at: future, status: 'CONFIRMED', coach_name: 'Yeison' }]),
    )
    wrap(<StudentHome firstName="Ana" />)
    expect(await screen.findByText('Te quedan 5 clases')).toBeInTheDocument()
    expect(screen.getByText(/3 semanas seguidas/)).toBeInTheDocument()
    expect(await screen.findByText('Boxeo Fundamentos')).toBeInTheDocument()
  })

  it('sin membresia activa no deja reservar y lo explica', async () => {
    get.mockImplementation((path: string) =>
      Promise.resolve(path === '/students/me' ? { ...me, membership_active: false, plan_name: null, membership_expires_on: null } : []),
    )
    wrap(<StudentHome firstName="Ana" />)
    expect(await screen.findByText(/No tienes una membresia activa/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reservar clase' })).toBeDisabled()
  })

  it('si la API falla ofrece reintentar en vez de inventar datos', async () => {
    get.mockRejectedValue(new ApiError(500, null))
    wrap(<StudentHome firstName="Ana" />)
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0)
    expect(screen.getAllByRole('button', { name: /reintentar/i }).length).toBeGreaterThan(0)
  })
})

describe('panel del coach: roster y check-in reales', () => {
  const cls = { id: 'c1', title: 'Boxeo Fundamentos', coach_name: 'Yeison', starts_at: future, program: 'BOX', capacity_bags: 8, capacity_headcount: null, confirmed_count: 1, waitlist_count: 0 }
  const roster = [{ booking_id: 'bk1', student_id: 's1', student_name: 'Luis Gomez', status: 'CONFIRMED', waitlist_position: null, checked_in_at: null }]

  function mockApi() {
    get.mockImplementation((path: string) => {
      if (path.startsWith('/classes?')) return Promise.resolve([cls])
      if (path === '/coaches/me') return Promise.resolve({ classes_this_month: 4, students_this_month: 20, payroll_estimate_cents: 15_000_000, students_at_risk: [] })
      if (path === '/classes/c1/roster') return Promise.resolve(roster)
      return Promise.reject(new Error('inesperado ' + path))
    })
  }

  it('el check-in solo marca presente cuando el servidor lo confirma', async () => {
    mockApi()
    post.mockResolvedValue({})
    wrap(<CoachHome userId="u1" firstName="Yeison" />)
    await userEvent.click(await screen.findByRole('button', { name: /Ver lista/ }))
    await userEvent.click(await screen.findByRole('button', { name: /Check-in/ }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings/bk1/check-in'))
    expect(await screen.findByText('Presente')).toBeInTheDocument()
  })

  it('si el check-in falla, la fila NO se marca como presente', async () => {
    mockApi()
    post.mockRejectedValue(new ApiError(500, null))
    wrap(<CoachHome userId="u1" firstName="Yeison" />)
    await userEvent.click(await screen.findByRole('button', { name: /Ver lista/ }))
    await userEvent.click(await screen.findByRole('button', { name: /Check-in/ }))
    await waitFor(() => expect(post).toHaveBeenCalled())
    expect(screen.queryByText('Presente')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Check-in/ })).toBeInTheDocument()
  })

  it('la nomina estimada se muestra en pesos, no en centavos', async () => {
    mockApi()
    wrap(<CoachHome userId="u1" firstName="Yeison" />)
    expect(await screen.findByText(/150\.000/)).toBeInTheDocument()
  })
})
