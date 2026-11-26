import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'

const login = vi.fn()
vi.mock('../hooks/useAuth', async () => {
  const actual = await vi.importActual<typeof import('../hooks/useAuth')>('../hooks/useAuth')
  return { ...actual, useAuth: () => ({ login, logout: vi.fn(), user: null, isLoading: false }) }
})

describe('LoginPage', () => {
  it('cada campo tiene etiqueta asociada y autocompletado correcto (WCAG 1.3.1 / 1.3.5)', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.getByLabelText('Teléfono')).toHaveAttribute('autocomplete', 'tel')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'current-password')
  })

  it('un error de credenciales se anuncia con role="alert"', async () => {
    const { ApiError } = await import('../lib/api')
    login.mockRejectedValueOnce(new ApiError(401, { detail: 'Invalid phone or password' }))
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    await userEvent.type(screen.getByLabelText('Teléfono'), '+573001112233')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'clave-incorrecta')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Telefono o contraseña incorrectos')
  })

  it('en producción no se ofrece "entrar sin credenciales"', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.queryByText(/Modo demo/i)).not.toBeInTheDocument()
  })
})
