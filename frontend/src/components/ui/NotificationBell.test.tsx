import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import NotificationBell from './NotificationBell'

const get = vi.fn()
vi.mock('../../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../../lib/api')>('../../lib/api')
  return { ...actual, api: { get: (...a: unknown[]) => get(...a) } }
})
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1', role: 'SUPERADMIN', full_name: 'Admin' } }) }))

const items = [
  { id: 'vouchers:2', kind: 'PAYMENT', title: '2 comprobantes por revisar', description: 'Revisa Finanzas', created_at: new Date().toISOString() },
  { id: 'leads:1', kind: 'LEAD', title: '1 lead nuevo sin contactar', description: 'Respondeles', created_at: new Date(Date.now() - 3600_000).toISOString() },
]

beforeEach(() => {
  get.mockReset()
  localStorage.clear()
})

describe('campana de notificaciones (API real)', () => {
  it('muestra el conteo de no leidas y la lista que entrega la API', async () => {
    get.mockResolvedValue(items)
    render(<NotificationBell />)
    expect(await screen.findByText('2')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Notificaciones' }))
    expect(await screen.findByText('2 comprobantes por revisar')).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith('/notifications')
  })

  it('"marcar como leidas" apaga el conteo y se recuerda al recargar', async () => {
    get.mockResolvedValue(items)
    const { unmount } = render(<NotificationBell />)
    await screen.findByText('2')
    await userEvent.click(screen.getByRole('button', { name: 'Notificaciones' }))
    await userEvent.click(await screen.findByRole('button', { name: /Marcar todas como leidas/ }))
    expect(screen.queryByText('2')).not.toBeInTheDocument()
    unmount()

    render(<NotificationBell />)
    await userEvent.click(await screen.findByRole('button', { name: 'Notificaciones' }))
    await screen.findByText('2 comprobantes por revisar')
    expect(screen.queryByRole('button', { name: /Marcar todas como leidas/ })).not.toBeInTheDocument()
  })

  it('un aviso con otro conteo vuelve a aparecer como no leido', async () => {
    localStorage.setItem('bh:notif-read:u1', JSON.stringify(['vouchers:2', 'leads:1']))
    get.mockResolvedValue([{ ...items[0], id: 'vouchers:3', title: '3 comprobantes por revisar' }])
    render(<NotificationBell />)
    expect(await screen.findByText('1')).toBeInTheDocument()
  })

  it('si la API falla no inventa avisos: ofrece reintentar', async () => {
    get.mockRejectedValue(new Error('red'))
    render(<NotificationBell />)
    await userEvent.click(await screen.findByRole('button', { name: 'Notificaciones' }))
    expect(await screen.findByText(/No pudimos cargar las notificaciones/)).toBeInTheDocument()
  })
})
