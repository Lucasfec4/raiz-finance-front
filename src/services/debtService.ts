import { apiRequest } from './api'

export type DebtType = 'payable' | 'receivable'
export type DebtStatus = 'pending' | 'paid'

export interface Debt {
  id: number
  user_id: number
  type: DebtType
  person_name: string
  description: string | null
  amount: number
  status: DebtStatus
  due_date: string | null
  paid_at: string | null
}

export interface DebtFilters {
  type?: DebtType | ''
  status?: DebtStatus | ''
}

export interface CreateDebtPayload {
  type: DebtType
  person_name: string
  description?: string
  amount: number
  due_date?: string
}

function buildQuery(filters: DebtFilters): string {
  const params = new URLSearchParams()
  if (filters.type) params.set('type', filters.type)
  if (filters.status) params.set('status', filters.status)
  const str = params.toString()
  return str ? `?${str}` : ''
}

export const debtService = {
  async list(filters: DebtFilters = {}): Promise<Debt[]> {
    const response = await apiRequest<{ data: Debt[] }>(`/api/debts${buildQuery(filters)}`)
    return response.data
  },

  async create(payload: CreateDebtPayload): Promise<Debt> {
    const response = await apiRequest<{ data: Debt }>('/api/debts', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return response.data
  },

  async updateStatus(id: number, status: DebtStatus): Promise<Debt> {
    const response = await apiRequest<{ data: Debt }>(`/api/debts/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    return response.data
  },

  async remove(id: number): Promise<void> {
    await apiRequest(`/api/debts/${id}`, { method: 'DELETE' })
  },
}
