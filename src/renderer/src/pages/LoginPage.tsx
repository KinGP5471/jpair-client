import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth, setTokens } from '../services/api'
import { useApp } from '../stores/AppContext'

/**
 * PRD-003 V1.2 登录/注册页
 * 手机号 + 验证码登录
 */
export default function LoginPage() {
  const navigate = useNavigate()
  const { refreshUser } = useApp()
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [smsSent, setSmsSent] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isPhoneValid = /^1\d{10}$/.test(phone)

  const sendSms = async () => {
    if (!isPhoneValid) { setError('请输入11位手机号'); return }
    setError('')
    try {
      await auth.sendSms(phone)
      setSmsSent(true)
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown(c => {
          if (c <= 1) { clearInterval(timer); return 0 }
          return c - 1
        })
      }, 1000)
    } catch (e: any) { setError(e.message) }
  }

  const doLogin = async () => {
    if (code.length !== 6) { setError('请输入6位验证码'); return }
    setLoading(true); setError('')
    try {
      const res = await auth.login(phone, code)
      setTokens(res.accessToken, res.refreshToken)
      await refreshUser()
      navigate('/main', { replace: true })
    } catch (e: any) { setError(e.message) }
    setLoading(false)
  }

  return (
    <div className="page login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">🦞</div>
          <h1>Jpair</h1>
          <p>AI 智能电脑诊断</p>
        </div>

        <div className="login-form">
          <input
            className="input"
            placeholder="手机号"
            maxLength={11}
            value={phone}
            onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
          />

          <div className="sms-row">
            <input
              className="input"
              placeholder="验证码"
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <button
              className="btn btn-outline sms-btn"
              onClick={sendSms}
              disabled={!isPhoneValid || countdown > 0}
            >
              {countdown > 0 ? `${countdown}s` : smsSent ? '重新发送' : '获取验证码'}
            </button>
          </div>

          {error && <p className="form-error">{error}</p>}

          <button
            className="btn btn-primary"
            onClick={doLogin}
            disabled={loading || code.length !== 6}
          >
            {loading ? '登录中...' : '登录 / 注册'}
          </button>
        </div>

        <p className="login-footer">
          登录即同意《服务协议》和《隐私政策》
        </p>
      </div>
    </div>
  )
}
