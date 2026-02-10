import React, { useEffect } from 'react'

interface Props {
  message: string
  type?: 'info' | 'success' | 'warning' | 'error'
  duration?: number
  onClose: () => void
}

/**
 * 轻量 Toast 提示
 */
export default function Toast({ message, type = 'info', duration = 3000, onClose }: Props) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration)
    return () => clearTimeout(timer)
  }, [duration, onClose])

  return (
    <div className={`toast toast-${type}`}>
      {message}
    </div>
  )
}
