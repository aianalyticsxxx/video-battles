import { useAuthStore } from '../stores/auth'
import type { ApiResponse } from '../types'

const API_URL = '/api'

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = useAuthStore.getState().token

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string>) },
  })

  const data: ApiResponse<T> = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Request failed')
  }

  return data.data as T
}

export const api = {
  // Auth
  register: (email: string, password: string, username: string) =>
    request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, username }),
    }),

  login: (email: string, password: string) =>
    request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<any>('/auth/me'),

  // Battles
  listBattles: () => request<any[]>('/battles'),

  getBattle: (id: string) =>
    request<{ battle: any; participants: any[]; scores: any[] }>(
      `/battles/${id}`
    ),

  createBattle: (mode: string = '1v1', durationSeconds: number = 300) =>
    request<any>('/battles', {
      method: 'POST',
      body: JSON.stringify({ mode, durationSeconds }),
    }),

  joinBattle: (id: string) =>
    request<{ team: string; role: string }>(`/battles/${id}/join`, {
      method: 'POST',
    }),

  startBattle: (id: string) =>
    request<{ message: string }>(`/battles/${id}/start`, {
      method: 'POST',
    }),

  // Coins
  getCoinPacks: () => request<any[]>('/coins/packs'),

  getBalance: () => request<{ balance: number }>('/coins/balance'),

  purchaseCoins: (packId: string) =>
    request<{ url: string }>('/coins/purchase', {
      method: 'POST',
      body: JSON.stringify({ packId }),
    }),

  // Gifts
  getGiftTypes: () => request<any[]>('/gifts/types'),
}
