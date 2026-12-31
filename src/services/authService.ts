import { apiRequest, clearAuthToken, setAuthToken } from './api'

export interface AuthUser {
  id: number
  name: string
  nickname: string
  email: string
}

export interface AuthResponse {
  user: AuthUser
  token: string
}

export interface RegisterPayload {
  name: string
  nickname: string
  email: string
  password: string
  password_confirmation: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ResetPasswordPayload {
  email: string
  token: string
  password: string
  password_confirmation: string
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setAuthToken(data.token)
    return data
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setAuthToken(data.token)
    return data
  },

  async forgotPassword(email: string): Promise<{ message: string; token?: string }> {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  },

  async verifyResetCode(email: string, token: string): Promise<{ message: string }> {
    return apiRequest('/api/auth/verify-reset-code', {
      method: 'POST',
      body: JSON.stringify({ email, token }),
    })
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<{ message: string }> {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } finally {
      clearAuthToken()
    }
  },
}
