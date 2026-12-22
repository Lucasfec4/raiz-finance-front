import { apiRequest } from './api'

export interface Category {
  id: number
  user_id: number | null
  name: string
  color: string | null
}

export interface CategoryPayload {
  name: string
  color?: string | null
}

export const categoryService = {
  async list(): Promise<Category[]> {
    const response = await apiRequest<{ data: Category[] }>('/api/categories')
    return response.data
  },

  async create(payload: CategoryPayload): Promise<Category> {
    const response = await apiRequest<{ data: Category }>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return response.data
  },

  async update(id: number, payload: Partial<CategoryPayload>): Promise<Category> {
    const response = await apiRequest<{ data: Category }>(`/api/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    return response.data
  },

  async remove(id: number): Promise<void> {
    await apiRequest(`/api/categories/${id}`, {
      method: 'DELETE',
    })
  },
}
