/**
 * Jpair API 服务层
 * 对接 PRD-004 V1.4 后端接口
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

// ===== Token 管理 =====
let accessToken: string | null = localStorage.getItem('jpair_access_token')
let refreshToken: string | null = localStorage.getItem('jpair_refresh_token')

export function setTokens(access: string, refresh: string): void {
  accessToken = access
  refreshToken = refresh
  localStorage.setItem('jpair_access_token', access)
  localStorage.setItem('jpair_refresh_token', refresh)
}

export function clearTokens(): void {
  accessToken = null
  refreshToken = null
  localStorage.removeItem('jpair_access_token')
  localStorage.removeItem('jpair_refresh_token')
}

export function getAccessToken(): string | null { return accessToken }
export function isLoggedIn(): boolean { return !!accessToken }

// ===== 通用请求 =====
export class ApiError extends Error {
  code: number
  constructor(code: number, msg: string) {
    super(msg)
    this.code = code
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })

  if (res.status === 401) {
    clearTokens()
    window.location.hash = '#/login'
    throw new ApiError(401, '登录已过期，请重新登录')
  }

  const data = await res.json()
  if (data.code !== 0) throw new ApiError(data.code, data.msg || '请求失败')
  return data.data
}

// ===== Auth 接口 =====
export interface UserInfo {
  userId: string
  phone: string
  balance: number
  totalSpent: number
  ticketCount: number
  createdAt: string
}

export const auth = {
  sendSms: (phone: string) =>
    request<{ expireSeconds: number }>('/auth/sms/send', {
      method: 'POST', body: JSON.stringify({ phone }),
    }),
  login: (phone: string, code: string) =>
    request<{
      accessToken: string; refreshToken: string; expiresIn: number
      isNewUser: boolean; user: UserInfo
    }>('/auth/sms/login', {
      method: 'POST', body: JSON.stringify({ phone, code }),
    }),
}

// ===== User 接口 =====
export const user = {
  profile: () => request<UserInfo>('/user/profile'),
}

// ===== Ticket 接口 =====
export interface TicketInfo {
  ticketId: string
  tier: string
  price: number
  status: string
  problemDescription: string
  diagnosisSummary: string
  messageCount: number
  tokensUsed: number
  createdAt: string
  authorizeExpiresAt?: string
  diagnosingAt?: string
  completedAt?: string
}

export interface ChatMessage {
  messageId: string
  role: string
  content: string
  createdAt: string
}

export const tickets = {
  create: (tier: string, problemDescription: string) =>
    request<TicketInfo>('/tickets', {
      method: 'POST', body: JSON.stringify({ tier, problemDescription }),
    }),
  authorize: (ticketId: string) =>
    request<TicketInfo>(`/tickets/${ticketId}/authorize`, { method: 'POST' }),
  cancel: (ticketId: string) =>
    request<{ ticketId: string; status: string; charged: boolean }>(
      `/tickets/${ticketId}/cancel`, { method: 'POST' },
    ),
  upgrade: (ticketId: string, tier: string) =>
    request<TicketInfo>(`/tickets/${ticketId}/upgrade`, {
      method: 'POST', body: JSON.stringify({ tier }),
    }),
  list: (status?: string) => {
    const qs = status ? `?status=${status}` : ''
    return request<TicketInfo[]>(`/tickets${qs}`)
  },
  detail: (ticketId: string) =>
    request<TicketInfo>(`/tickets/${ticketId}`),
  messages: (ticketId: string) =>
    request<ChatMessage[]>(`/tickets/${ticketId}/messages`),
  feedback: (ticketId: string, rating: string, comment?: string) =>
    request<{ success: boolean }>(`/tickets/${ticketId}/feedback`, {
      method: 'POST', body: JSON.stringify({ rating, comment }),
    }),
}

// ===== Payment 接口 =====
export const payment = {
  createOrder: (amount: number, payMethod: string, idempotencyKey: string) =>
    request<{ orderId: string; payUrl: string; expireSeconds: number }>('/payment/order', {
      method: 'POST', body: JSON.stringify({ amount, payMethod, idempotencyKey }),
    }),
  orderStatus: (orderId: string) =>
    request<{ orderId: string; status: string; amount: number }>(
      `/payment/order/${orderId}/status`,
    ),
}

// ===== Admin/Pricing =====
export interface TierConfig {
  code: string; price: number; displayName: string; estimateMinutes: number
}

export const admin = {
  pricing: () =>
    request<{ tiers: TierConfig[] }>('/admin/config/pricing'),
}
