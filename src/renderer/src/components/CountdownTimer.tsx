import React, { useState, useEffect } from 'react'

interface Props {
  /** 过期时间 ISO 字符串 */
  expiresAt: string
  /** 剩余分钟数 ≤ warningMinutes 时变红 */
  warningMinutes?: number
  /** 过期回调 */
  onExpired?: () => void
}

/**
 * PRD-003 V1.2 授权倒计时
 * 显示“授权剩余：29:45”
 * 剩余 5 分钟变红 + 闪烁
 */
export default function CountdownTimer({ expiresAt, warningMinutes = 5, onExpired }: Props) {
  const [remaining, setRemaining] = useState(() => calcRemaining(expiresAt))

  useEffect(() => {
    const timer = setInterval(() => {
      const r = calcRemaining(expiresAt)
      setRemaining(r)
      if (r <= 0) {
        clearInterval(timer)
        onExpired?.()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [expiresAt, onExpired])

  if (remaining <= 0) return null

  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60
  const isWarning = minutes < warningMinutes
  const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  return (
    <span className={`countdown ${isWarning ? 'countdown-warning' : ''}`}>
      授权剩余：{timeStr}
    </span>
  )
}

function calcRemaining(expiresAt: string): number {
  const diff = new Date(expiresAt).getTime() - Date.now()
  return Math.max(0, Math.floor(diff / 1000))
}
