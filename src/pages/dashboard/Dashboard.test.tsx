import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '@/services/api'
import { Dashboard } from './Dashboard'

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const mockCategories = [
  { id: 1, user_id: null, name: 'Alimentação', color: '#3f5231' },
  { id: 2, user_id: 1, name: 'Salário', color: '#4a6b51' },
]

const mockTransactions = [
  {
    id: 10,
    user_id: 1,
    category_id: 1,
    type: 'expense',
    description: 'Mercado da API',
    amount: 250.5,
    occurred_at: '2026-12-20',
  },
  {
    id: 11,
    user_id: 1,
    category_id: 2,
    type: 'income',
    description: 'Freelance da API',
    amount: 1500,
    occurred_at: '2026-12-18',
  },
]

const mockSummary = {
  total_entradas: 1500,
  total_gastos: 250.5,
  saldo: 1249.5,
}

function createFetchMock() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'

    if (url.includes('/api/categories') && method === 'GET') {
      return mockJsonResponse({ data: mockCategories })
    }

    if (url.includes('/api/transactions/summary') && method === 'GET') {
      return mockJsonResponse(mockSummary)
    }

    if (url.includes('/api/transactions') && method === 'GET') {
      return mockJsonResponse({ data: mockTransactions })
    }

    if (url.includes('/api/transactions') && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}'))
      return mockJsonResponse(
        {
          data: {
            id: 99,
            user_id: 1,
            ...body,
          },
        },
        201,
      )
    }

    if (url.match(/\/api\/transactions\/\d+$/) && method === 'DELETE') {
      return new Response(null, { status: 204 })
    }

    return mockJsonResponse({ message: 'Not Found' }, 404)
  })
}

describe('Dashboard frontend flows (TDD Red)', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads categories, summary and transactions from API with Bearer token', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Mercado da API')).toBeInTheDocument()
    expect(screen.getByText('Freelance da API')).toBeInTheDocument()
    expect(screen.getAllByText(/1500[.,]00|1\.500,00/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/250[.,]50/).length).toBeGreaterThanOrEqual(1)

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/categories'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-token',
        }),
      }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/transactions/summary'),
      expect.anything(),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/transactions?'),
      expect.anything(),
    )
  })

  it('refetches transactions and summary when switching temporal cycle', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    await screen.findByText('Mercado da API')
    await user.click(screen.getByRole('button', { name: /semanal/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('cycle=weekly'),
        expect.anything(),
      )
    })

    await user.click(screen.getByRole('button', { name: /anual/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('cycle=annual'),
        expect.anything(),
      )
    })
  })

  it('creates a new transaction via POST /api/transactions', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    await screen.findByText('Mercado da API')

    await user.type(screen.getByPlaceholderText(/ex: supermercado/i), 'Padaria')
    await user.type(screen.getByPlaceholderText(/valor/i), '32.50')
    await user.click(screen.getByRole('button', { name: /adicionar/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/transactions'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"description":"Padaria"'),
        }),
      )
    })
  })

  it('deletes a transaction via DELETE /api/transactions/{id}', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    await screen.findByText('Mercado da API')
    const deleteButtons = screen.getAllByTitle('Excluir')
    await user.click(deleteButtons[0])

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/transactions/10'),
        expect.objectContaining({ method: 'DELETE' }),
      )
      expect(screen.queryByText('Mercado da API')).not.toBeInTheDocument()
    })
  })

  it('shows an alert when the API returns an error loading transactions', async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      mockJsonResponse({ message: 'Erro ao carregar lançamentos.' }, 500),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro ao carregar lançamentos.')
  })
})
