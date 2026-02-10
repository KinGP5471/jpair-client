/**
 * Jpair WebSocket 服务层
 * 对接 PRD-003 V1.2 实时推送
 * 
 * 服务端推送类型:
 *   ai_message         - AI 回复
 *   diagnosis_started   - 诊断开始
 *   diagnosis_complete  - 诊断完成
 *   authorize_expiring  - 授权即将过期 (5分钟警告)
 *   authorize_expired   - 授权已过期
 *   tier_upgrade_confirm - 升档确认
 *   error              - 错误
 */
import { getAccessToken } from './api'

const WS_BASE = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws/diagnosis'

export interface WsMessage {
  type: string
  ticketId?: string
  content?: string
  summary?: string
  tokensUsed?: number
  messageCount?: number
  remainingMinutes?: number
  tier?: string
  price?: number
  currentTier?: string
  suggestedTier?: string
  suggestedPrice?: number
  reason?: string
  code?: number
  message?: string
}

type WsCallback = (msg: WsMessage) => void
type StatusCallback = (connected: boolean) => void

let ws: WebSocket | null = null
let messageListeners: WsCallback[] = []
let statusListeners: StatusCallback[] = []
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let reconnectAttempts = 0
const MAX_RECONNECT = 10
const RECONNECT_INTERVAL = 5000

export function connectWs(): Promise<void> {
  return new Promise((resolve, reject) => {
    const token = getAccessToken()
    if (!token) { reject(new Error('未登录')); return }

    if (ws?.readyState === WebSocket.OPEN) { resolve(); return }

    ws = new WebSocket(`${WS_BASE}?token=${token}`)

    ws.onopen = () => {
      reconnectAttempts = 0
      notifyStatus(true)
      resolve()
    }

    ws.onerror = (e) => {
      if (reconnectAttempts === 0) reject(e)
    }

    ws.onclose = () => {
      ws = null
      notifyStatus(false)
      // 自动重连 (PRD-003 V1.2: 每5秒一次)
      if (reconnectAttempts < MAX_RECONNECT) {
        reconnectTimer = setTimeout(() => {
          reconnectAttempts++
          connectWs().catch(() => {})
        }, RECONNECT_INTERVAL)
      }
    }

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data)
        messageListeners.forEach(cb => cb(msg))
      } catch { /* ignore parse errors */ }
    }
  })
}

export function disconnectWs(): void {
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
  reconnectAttempts = MAX_RECONNECT // prevent auto-reconnect
  ws?.close()
  ws = null
}

export function sendWs(msg: Record<string, unknown>): void {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg))
  }
}

export function onWsMessage(cb: WsCallback): () => void {
  messageListeners.push(cb)
  return () => { messageListeners = messageListeners.filter(l => l !== cb) }
}

export function onWsStatus(cb: StatusCallback): () => void {
  statusListeners.push(cb)
  return () => { statusListeners = statusListeners.filter(l => l !== cb) }
}

export function isWsConnected(): boolean {
  return ws?.readyState === WebSocket.OPEN
}

function notifyStatus(connected: boolean): void {
  statusListeners.forEach(cb => cb(connected))
}
