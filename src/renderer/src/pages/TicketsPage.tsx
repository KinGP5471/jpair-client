import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { tickets, TicketInfo } from '../services/api'

const STATUS_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  completed: { label: '已完成', icon: '\u2705', color: '#16a34a' },
  diagnosing: { label: '进行中', icon: '\ud83d\udd04', color: '#7c3aed' },
  authorized: { label: '已授权', icon: '\ud83d\udfe2', color: '#2563eb' },
  pending: { label: '待确认', icon: '\u23f3', color: '#f59e0b' },
  cancelled: { label: '已取消', icon: '\u274c', color: '#999' },
  expired: { label: '已过期', icon: '\u23f0', color: '#dc2626' },
  failed: { label: '已失败', icon: '\u274c', color: '#dc2626' },
}

const TIER_DISPLAY: Record<string, { name: string; icon: string }> = {
  quick: { name: '快速诊断', icon: '\u26a1' },
  standard: { name: '标准诊断', icon: '\ud83d\udd0d' },
  deep: { name: '深度诊断', icon: '\ud83d\udee0\ufe0f' },
}

const FILTERS = [
  { key: '', label: '全部' },
  { key: 'completed', label: '已完成' },
  { key: 'diagnosing', label: '进行中' },
  { key: 'cancelled', label: '已取消' },
]

/**
 * PRD-003 V1.2 我的工单页
 * 卡片式竖向滚动，筛选栏，分页加载
 */
export default function TicketsPage() {
  const navigate = useNavigate()
  const [list, setList] = useState<TicketInfo[]>([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    tickets.list(filter || undefined)
      .then(setList)
      .catch(() => navigate('/login'))
      .finally(() => setLoading(false))
  }, [filter, navigate])

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - d.getTime()
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
    return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })
  }

  return (
    <div className="page">
      <div className="page-header">
        <span className="back" onClick={() => navigate('/main')}>←</span>
        <h1>我的工单</h1>
      </div>

      {/* 筛选栏 */}
      <div className="filter-bar">
        {FILTERS.map(f => (
          <button
            key={f.key}
            className={`filter-btn ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="page-body tickets-body">
        {loading && <div className="loading-state">加载中...</div>}

        {!loading && list.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>还没有诊断记录，快去试试吧！</p>
            <button className="btn btn-primary" onClick={() => navigate('/main')}>开始诊断</button>
          </div>
        )}

        {list.map(t => {
          const status = STATUS_CONFIG[t.status] || { label: t.status, icon: '❓', color: '#999' }
          const tier = TIER_DISPLAY[t.tier] || { name: t.tier, icon: '🔧' }

          return (
            <div key={t.ticketId} className="ticket-card" onClick={() => navigate(`/main`)}>
              <div className="ticket-card-top">
                <span className="ticket-tier">{tier.icon} {tier.name}</span>
                <span className="ticket-status" style={{ color: status.color }}>
                  {status.icon} {status.label}
                </span>
              </div>
              <div className="ticket-card-desc">
                {t.problemDescription ? t.problemDescription.slice(0, 20) : '无描述'}
                {t.problemDescription && t.problemDescription.length > 20 ? '...' : ''}
              </div>
              <div className="ticket-card-bottom">
                <span className="ticket-price">\u00a5{t.price}</span>
                <span className="ticket-time">{formatTime(t.createdAt)}</span>
                <span className="ticket-msgs">{t.messageCount}轮对话</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
