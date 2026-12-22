import { apiRequest } from './api'

export type CycleType = 'weekly' | 'monthly' | 'annual'
export type TransactionType = 'expense' | 'income'

export interface Transaction {
  id: number
  user_id: number
  category_id: number | null
  type: TransactionType
  description: string | null
  amount: number
  occurred_at: string
}

export interface TransactionSummary {
  total_entradas: number
  total_gastos: number
  saldo: number
}

export interface TransactionFilters {
  cycle: CycleType
  date?: string
  type?: TransactionType
  category_id?: number
}

export interface CreateTransactionPayload {
  category_id?: number | null
  type: TransactionType
  description: string
  amount: number
  occurred_at: string
}

function buildQuery(filters: TransactionFilters): string {
  const params = new URLSearchParams()
  params.set('cycle', filters.cycle)
  if (filters.date) params.set('date', filters.date)
  if (filters.type) params.set('type', filters.type)
  if (filters.category_id) params.set('category_id', String(filters.category_id))
  return params.toString()
}

export const transactionService = {
  async list(filters: TransactionFilters): Promise<Transaction[]> {
    const query = buildQuery(filters)
    const response = await apiRequest<{ data: Transaction[] }>(`/api/transactions?${query}`)
    return response.data
  },

  async summary(filters: TransactionFilters): Promise<TransactionSummary> {
    const query = buildQuery(filters)
    return apiRequest<TransactionSummary>(`/api/transactions/summary?${query}`)
  },

  async create(payload: CreateTransactionPayload): Promise<Transaction> {
    const response = await apiRequest<{ data: Transaction }>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return response.data
  },

  async remove(id: number): Promise<void> {
    await apiRequest(`/api/transactions/${id}`, {
      method: 'DELETE',
    })
  },
}
