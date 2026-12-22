import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '@/services/api'
import { Receipts } from './Receipts'

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const mockReceipts = [
  {
    id: 1,
    user_id: 1,
    transaction_id: null,
    title: 'Nota Mercado API',
    file_path: 'receipts/1/nota.pdf',
    original_name: 'nota.pdf',
    file_type: 'application/pdf',
    size_bytes: 1024,
    issued_at: '2026-12-20',
  },
]

function createFetchMock() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'

    if (url.endsWith('/api/receipts') && method === 'GET') {
      return mockJsonResponse({ data: mockReceipts })
    }

    if (url.endsWith('/api/receipts') && method === 'POST') {
      return mockJsonResponse(
        {
          data: {
            id: 2,
            user_id: 1,
            transaction_id: null,
            title: 'Comprovante Energia',
            file_path: 'receipts/1/energia.pdf',
            original_name: 'energia.pdf',
            file_type: 'application/pdf',
            size_bytes: 2048,
            issued_at: '2026-12-22',
          },
        },
        201,
      )
    }

    if (url.match(/\/api\/receipts\/\d+$/) && method === 'PUT') {
      const body = JSON.parse(String(init?.body ?? '{}'))
      return mockJsonResponse({
        data: {
          ...mockReceipts[0],
          ...body,
        },
      })
    }

    if (url.match(/\/api\/receipts\/\d+\/download$/) && method === 'GET') {
      return new Response('pdf-bytes', {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      })
    }

    if (url.match(/\/api\/receipts\/\d+$/) && method === 'DELETE') {
      return new Response(null, { status: 204 })
    }

    return mockJsonResponse({ message: 'Not Found' }, 404)
  })
}

describe('Receipts frontend flows (TDD Red)', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    vi.restoreAllMocks()
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads receipts from API with Bearer token', async () => {
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Receipts />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Nota Mercado API')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/receipts'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer valid-token',
        }),
      }),
    )
  })

  it('uploads a new receipt via POST /api/receipts with FormData', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Receipts />
      </MemoryRouter>,
    )

    await screen.findByText('Nota Mercado API')

    const file = new File(['conteudo'], 'energia.pdf', { type: 'application/pdf' })
    await user.type(screen.getByPlaceholderText(/título do comprovante/i), 'Comprovante Energia')
    await user.upload(screen.getByLabelText(/arquivo/i), file)
    await user.click(screen.getByRole('button', { name: /enviar comprovante/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/receipts'),
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData),
        }),
      )
      expect(screen.getByText('Comprovante Energia')).toBeInTheDocument()
    })
  })

  it('updates receipt title via PUT /api/receipts/{id}', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Receipts />
      </MemoryRouter>,
    )

    await screen.findByText('Nota Mercado API')
    await user.click(screen.getByTitle('Editar'))

    const input = screen.getByDisplayValue('Nota Mercado API')
    await user.clear(input)
    await user.type(input, 'Nota Editada')
    await user.click(screen.getByRole('button', { name: /salvar/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/receipts/1'),
        expect.objectContaining({
          method: 'PUT',
          body: expect.stringContaining('"title":"Nota Editada"'),
        }),
      )
      expect(screen.getByText('Nota Editada')).toBeInTheDocument()
    })
  })

  it('downloads and deletes a receipt via API', async () => {
    const user = userEvent.setup()
    const fetchMock = createFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Receipts />
      </MemoryRouter>,
    )

    await screen.findByText('Nota Mercado API')
    await user.click(screen.getByTitle('Baixar'))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/receipts/1/download'),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer valid-token',
          }),
        }),
      )
    })

    await user.click(screen.getByTitle('Excluir'))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/receipts/1'),
        expect.objectContaining({ method: 'DELETE' }),
      )
      expect(screen.queryByText('Nota Mercado API')).not.toBeInTheDocument()
    })
  })

  it('shows an alert when the API fails loading receipts', async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      mockJsonResponse({ message: 'Erro ao carregar comprovantes.' }, 500),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter>
        <Receipts />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro ao carregar comprovantes.')
  })
})
