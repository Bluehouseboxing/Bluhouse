import { describe, expect, it } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useResource } from './useResource'
import LoadError from '../components/ui/LoadError'
import { ApiError } from '../lib/api'

function Harness({ fetcher }: { fetcher: () => Promise<string[]> }) {
  const { data, isLoading, error, reload } = useResource(fetcher)
  if (isLoading) return <p>cargando</p>
  if (error) return <LoadError what="los datos" error={error} onRetry={reload} />
  return <ul>{data?.map((d) => <li key={d}>{d}</li>)}</ul>
}

describe('useResource + LoadError', () => {
  it('muestra los datos cuando la carga sale bien', async () => {
    const fetcher = () => Promise.resolve(['Ana', 'Luis'])
    render(<Harness fetcher={fetcher} />)
    expect(screen.getByText('cargando')).toBeInTheDocument()
    expect(await screen.findByText('Ana')).toBeInTheDocument()
  })

  it('un fallo muestra el error (no una lista vacia) y permite reintentar', async () => {
    let calls = 0
    const fetcher = () => (++calls === 1 ? Promise.reject(new Error('red')) : Promise.resolve(['Ana']))
    render(<Harness fetcher={fetcher} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los datos')
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /reintentar/i }))
    expect(await screen.findByText('Ana')).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('un 403 explica el permiso y no ofrece reintentar', async () => {
    const fetcher = () => Promise.reject(new ApiError(403, null))
    render(<Harness fetcher={fetcher} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('no tiene permiso')
    expect(screen.queryByRole('button', { name: /reintentar/i })).not.toBeInTheDocument()
  })

  it('ignora la respuesta tardia de una carga reemplazada', async () => {
    const resolvers: Array<(v: string[]) => void> = []
    const fetcher = () => new Promise<string[]>((resolve) => resolvers.push(resolve))
    let reloadFn: () => void = () => {}
    function Probe() {
      const { data, reload } = useResource(fetcher)
      reloadFn = reload
      return <p>{data ? data.join(',') : 'vacio'}</p>
    }
    render(<Probe />)
    act(() => reloadFn())
    await waitFor(() => expect(resolvers).toHaveLength(2))
    await act(async () => {
      resolvers[1](['nuevo'])
      resolvers[0](['viejo'])
    })
    expect(screen.getByText('nuevo')).toBeInTheDocument()
  })
})
