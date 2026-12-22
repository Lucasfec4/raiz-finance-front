import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from './modules/LoginPage'

describe('Frontend test environment smoke test', () => {
  it('renders the LoginPage inside jsdom', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: /entrar na minha conta/i })).toBeInTheDocument()
  })
})
