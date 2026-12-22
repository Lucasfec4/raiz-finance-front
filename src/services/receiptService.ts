import { apiRequest, getAuthToken } from './api'

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? ''

export interface Receipt {
  id: number
  user_id: number
  transaction_id: number | null
  title: string | null
  file_path: string
  original_name: string
  file_type: string
  size_bytes: number
  issued_at: string | null
}

export interface UploadReceiptPayload {
  file: File
  title?: string
  transaction_id?: number | null
  issued_at?: string
}

export interface UpdateReceiptPayload {
  title?: string | null
  transaction_id?: number | null
  issued_at?: string | null
}

export const receiptService = {
  async list(): Promise<Receipt[]> {
    const response = await apiRequest<{ data: Receipt[] }>('/api/receipts')
    return response.data
  },

  async upload(payload: UploadReceiptPayload): Promise<Receipt> {
    const token = getAuthToken()
    const formData = new FormData()
    formData.append('file', payload.file)
    if (payload.title) formData.append('title', payload.title)
    if (payload.transaction_id) formData.append('transaction_id', String(payload.transaction_id))
    if (payload.issued_at) formData.append('issued_at', payload.issued_at)

    const headers: Record<string, string> = { Accept: 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`

    const response = await fetch(`${API_BASE_URL}/api/receipts`, {
      method: 'POST',
      headers,
      body: formData,
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      const message =
        typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
          ? data.message
          : 'Erro ao enviar comprovante.'
      throw new Error(message)
    }

    return (data as { data: Receipt }).data
  },

  async update(id: number, payload: UpdateReceiptPayload): Promise<Receipt> {
    const response = await apiRequest<{ data: Receipt }>(`/api/receipts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    return response.data
  },

  async download(id: number, originalName: string): Promise<void> {
    const token = getAuthToken()
    const headers: Record<string, string> = {}
    if (token) headers.Authorization = `Bearer ${token}`

    const response = await fetch(`${API_BASE_URL}/api/receipts/${id}/download`, { headers })
    if (!response.ok) {
      throw new Error('Erro ao baixar comprovante.')
    }

    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = originalName
    link.click()
    URL.revokeObjectURL(url)
  },

  async remove(id: number): Promise<void> {
    await apiRequest(`/api/receipts/${id}`, { method: 'DELETE' })
  },
}
