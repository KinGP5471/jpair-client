import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { isLoggedIn } from '../services/api'

/**
 * PRD-003 V1.2 启动页 (Splash)
 * Logo + Slogan + 进度条
 * 检查 Token → 有效跳主页，无效跳登录
 * 加载不超过 3 秒
 */
export default function SplashPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate(isLoggedIn() ? '/main' : '/login', { replace: true })
    }, 2000)
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="splash-page">
      <div className="splash-content">
        <div className="splash-logo">🦞</div>
        <h1 className="splash-title">Jpair</h1>
        <p className="splash-slogan">AI 帮你修电脑</p>
        <div className="splash-loader">
          <div className="splash-loader-bar" />
        </div>
      </div>
    </div>
  )
}
