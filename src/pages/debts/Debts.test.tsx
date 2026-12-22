import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '@/services/api'
import { Debts } from './Debts'

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const mockDebts = [
  {
    id: 1,
    user_id: 1,
    type: 'receivable',
    person_name: 'Carlos API',
    description: 'Ferramentas',
    amount: 150,
    status: 'pending',
    due_date: '2026-12-30',
    paid_at: null,
  },
  {
    id: 2,
    user_id: 1,
    type: 'payable',
    person_name: 'Ana API',
    description: 'Almoço',
    amount: 45,
    status: 'paid',
    due_date: '2026-12-10',
    paid_at: '2026-12-10T12:00:00Z',
  },
]

function createFetchMock() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'

    if (url.includes('/api/debts') && method === 'GET') {
      return mockJsonResponse({ data: mockDebts })
    }

    if (url.endsWith('/api/debts') && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}'))
      return mockJsonResponse(
        {
          data: {
            id: 3,
            user_id: 1,
            status: 'pending',
            paid_at: null,
            ...body,
          },
        },
        201,
      )
    }

    if (url.match(/\/api\/debts\/\d+\/status$/) && method === 'PATCH') {
      const body = JSON.parse(String(init?.body ?? '{}'))
      return mockJsonResponse({
        data: {
          ...mockDebts[0],
          status: body.status,
          paid_at: body.status === 'paid' ? '2026-12-22T18:00:00Z' : null,
        },
      })
    }

    if (url.match(/\/api\/debts\/\d+$/) && method === 'DELETE') {
      return new Response(null, { status: 204 })
    }

    return mockJsonResponse({ message: 'Not Found' }, 404)
  })
}

describe('Debts frontend flows (TDD Red)', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads debts from API with Bearer token', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Debts />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Carlos API')).toBeInTheDocument()
    expect(screen.getByText('Ana API')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/debts'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-token',
        }),
      }),
    )
  })

  it('creates a new debt via POST /api/debts starting as pending', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Debts />
      </MemoryRouter>,
    )

    await screen.findByText('Carlos API')

    await user.type(screen.getByPlaceholderText(/nome da pessoa/i), 'João')
    await user.type(screen.getByPlaceholderText(/descrição/i), 'Empréstimo')
    await user.type(screen.getByPlaceholderText(/valor/i), '200')
    await user.click(screen.getByRole('button', { name: /adicionar registro/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/debts'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"person_name":"João"'),
        }),
      )
      expect(screen.getByText('João')).toBeInTheDocument()
    })
  })

  it('filters debts by type and status query params', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Debts />
      </MemoryRouter>,
    )

    await screen.findByText('Carlos API')
    await user.selectOptions(screen.getByLabelText(/filtrar por tipo/i), 'payable')

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('type=payable'),
        expect.anything(),
      )
    })

    await user.selectOptions(screen.getByLabelText(/filtrar por status/i), 'pending')

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('status=pending'),
        expect.anything(),
      )
    })
  })

  it('toggles debt status via PATCH /api/debts/{id}/status and deletes via DELETE', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Debts />
      </MemoryRouter>,
    )

    await screen.findByText('Carlos API')
    await user.click(screen.getByRole('button', { name: /marcar como pago/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/debts/1/status'),
        expect.objectContaining({
          method: 'PATCH',
          body: expect.stringContaining('"status":"paid"'),
        }),
      )
    })

    const deleteButtons = screen.getAllByTitle('Excluir')
    await user.click(deleteButtons[0])

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/debts/1'),
        expect.objectContaining({ method: 'DELETE' }),
      )
      expect(screen.queryByText('Carlos API')).not.toBeInTheDocument()
    })
  })

  it('shows an alert when the API fails loading debts', async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      mockJsonResponse({ message: 'Erro ao carregar dívidas.' }, 500),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Debts />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro ao carregar dívidas.')
  })
})
