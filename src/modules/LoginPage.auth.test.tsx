import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import App from '../App'
import Sidebar from '@/components/Sidebar/Sidebar'
import LoginPage from './LoginPage'

const TOKEN_STORAGE_KEY = 'auth_token'

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('Auth frontend flows (TDD Red)', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    window.history.pushState({}, '', '/login')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('registers with name, nickname, email and password, shows confirmation screen and returns to login', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValueOnce(
      mockJsonResponse(
        {
          user: { id: 1, name: 'Lucas Ferreira', nickname: 'Lucas', email: 'lucas@example.com' },
          token: 'register-sanctum-token',
        },
        201,
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Área Autenticada</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /criar conta/i }))
    await user.type(screen.getByPlaceholderText(/como podemos chamar você/i), 'Lucas Ferreira')
    await user.type(screen.getByPlaceholderText(/apelido|nickname/i), 'Lucas')
    await user.type(screen.getByPlaceholderText(/voce@exemplo\.com/i), 'lucas@example.com')
    await user.type(screen.getByPlaceholderText(/pelo menos 8 caracteres/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /criar minha conta/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/register'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"nickname":"Lucas"'),
        }),
      )
      expect(screen.getByText(/cadastro concluído!/i)).toBeInTheDocument()
      expect(screen.queryByText('Área Autenticada')).not.toBeInTheDocument()
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    })

    await user.click(screen.getByRole('button', { name: /voltar para entrar/i }))
    expect(screen.getByRole('button', { name: /entrar na minha conta/i })).toBeInTheDocument()
  })

  it('logs in with valid credentials, saves token and redirects to /dashboard', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValueOnce(
      mockJsonResponse({
        user: { id: 1, name: 'Lucas Ferreira', nickname: 'Lucas', email: 'lucas@example.com' },
        token: 'login-sanctum-token',
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Área Autenticada</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByPlaceholderText(/voce@exemplo\.com/i), 'lucas@example.com')
    await user.type(screen.getByPlaceholderText(/sua senha/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /entrar na minha conta/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/login'),
        expect.objectContaining({ method: 'POST' }),
      )
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('login-sanctum-token')
      expect(screen.getByText('Área Autenticada')).toBeInTheDocument()
    })
  })

  it('shows API error message when login credentials are invalid', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValueOnce(
      mockJsonResponse({ message: 'Usuario ou senha incorreta' }, 401),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Área Autenticada</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByPlaceholderText(/voce@exemplo\.com/i), 'lucas@example.com')
    await user.type(screen.getByPlaceholderText(/sua senha/i), 'senha-errada')
    await user.click(screen.getByRole('button', { name: /entrar na minha conta/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Usuario ou senha incorreta')
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(screen.queryByText('Área Autenticada')).not.toBeInTheDocument()
  })

  it('requests password reset, verifies code and submits new password', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse({ message: 'Instruções enviadas.' }))
      .mockResolvedValueOnce(mockJsonResponse({ message: 'Código válido!' }))
      .mockResolvedValueOnce(mockJsonResponse({ message: 'Senha redefinida com sucesso.' }))
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/esqueci-senha" element={<LoginPage />} />
          <Route path="/verificar-codigo" element={<LoginPage />} />
          <Route path="/redefinir-senha" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /esqueci minha senha/i }))
    await user.type(screen.getByPlaceholderText(/voce@exemplo\.com/i), 'lucas@example.com')
    await user.click(screen.getByRole('button', { name: /enviar código|solicitar|recuperar/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/forgot-password'),
        expect.objectContaining({ method: 'POST' }),
      )
    })

    await user.type(await screen.findByPlaceholderText(/código|token/i), '123456')
    await user.click(screen.getByRole('button', { name: /validar código/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/verify-reset-code'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"token":"123456"'),
        }),
      )
    })

    await user.type(await screen.findByPlaceholderText(/nova senha/i), 'new-password123')
    await user.click(screen.getByRole('button', { name: /redefinir senha/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/reset-password'),
        expect.objectContaining({ method: 'POST' }),
      )
    })
  })

  it('calls logout endpoint and clears token from localStorage', async () => {
    const user = userEvent.setup()
    localStorage.setItem(TOKEN_STORAGE_KEY, 'active-sanctum-token')
    const fetchMock = vi.fn().mockResolvedValueOnce(mockJsonResponse({ message: 'Logout realizado com sucesso.' }))
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<Sidebar />} />
          <Route path="/login" element={<div>Tela de Login</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /sair da conta/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/auth/logout'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer active-sanctum-token',
          }),
        }),
      )
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
      expect(screen.getByText('Tela de Login')).toBeInTheDocument()
    })
  })

  it('blocks private routes and redirects to /login when there is no token', () => {
    localStorage.clear()
    window.history.pushState({}, '', '/dashboard')

    render(<App />)

    expect(screen.getByRole('button', { name: /entrar na minha conta/i })).toBeInTheDocument()
    expect(screen.queryByText(/dashboard financeiro/i)).not.toBeInTheDocument()
  })
})
