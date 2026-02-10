import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../stores/AppContext'
import { payment } from '../services/api'
import Toast from '../components/Toast'

const AMOUNTS = [
  { value: 10, label: '\u00a510' },
  { value: 30, label: '\u00a530', recommended: true },
  { value: 50, label: '\u00a550' },
  { value: 100, label: '\u00a5100' },
]

const PAY_METHODS = [
  { code: 'wechat', name: '微信支付', icon: '🟢' },
  { code: 'alipay', name: '支付宝', icon: '🔵' },
]

/**
 * PRD-003 V1.2 充值页
 */
export default function RechargePage() {
  const navigate = useNavigate()
  const { state: appState, refreshUser } = useApp()
  const [selected, setSelected] = useState(30)
  const [payMethod, setPayMethod] = useState('wechat')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const balance = appState.user?.balance || 0

  const doRecharge = async () => {
    setLoading(true)
    try {
      const idemKey = `recharge-${Date.now()}-${Math.random().toString(36).slice(2)}`
      const order = await payment.createOrder(selected, payMethod, idemKey)
      // TODO: 对接真实支付（微信/支付宝 SDK）
      // 目前显示订单信息
      setToast(`充值订单已创建 (${order.orderId})，请在支付页面完成支付`)
      // 充值成功后刷新余额
      setTimeout(() => refreshUser(), 2000)
    } catch (e: any) {
      setToast(`充值失败: ${e.message}`)
    }
    setLoading(false)
  }

  return (
    <div className="page">
      <div className="page-header">
        <span className="back" onClick={() => navigate(-1)}>←</span>
        <h1>充值</h1>
      </div>

      <div className="page-body">
        {/* 当前余额 */}
        <div className="balance-hero">
          <div className="balance-label">当前余额</div>
          <div className="balance-amount">\u00a5{balance.toFixed(2)}</div>
        </div>

        {/* 充值档位 */}
        <h3 className="section-title">选择充值金额</h3>
        <div className="amount-grid">
          {AMOUNTS.map(a => (
            <div
              key={a.value}
              className={`amount-card ${selected === a.value ? 'selected' : ''}`}
              onClick={() => setSelected(a.value)}
            >
              <div className="amount-value">{a.label}</div>
              {a.recommended && <span className="amount-badge">推荐</span>}
            </div>
          ))}
        </div>

        {/* 支付方式 */}
        <h3 className="section-title">支付方式</h3>
        <div className="pay-methods">
          {PAY_METHODS.map(m => (
            <div
              key={m.code}
              className={`pay-method ${payMethod === m.code ? 'selected' : ''}`}
              onClick={() => setPayMethod(m.code)}
            >
              <span className="pay-icon">{m.icon}</span>
              <span>{m.name}</span>
            </div>
          ))}
        </div>

        <button
          className="btn btn-primary recharge-btn"
          onClick={doRecharge}
          disabled={loading}
        >
          {loading ? '创建订单中...' : `立即充值 \u00a5${selected}`}
        </button>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  )
}
