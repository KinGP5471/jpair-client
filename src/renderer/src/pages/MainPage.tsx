import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../stores/AppContext'
import { tickets, TicketInfo } from '../services/api'
import { connectWs, disconnectWs, sendWs, onWsMessage, onWsStatus, WsMessage } from '../services/ws'
import AuthorizeModal from '../components/AuthorizeModal'
import UpgradeModal from '../components/UpgradeModal'
import CountdownTimer from '../components/CountdownTimer'
import DiagnosisStatusBar from '../components/DiagnosisStatusBar'
import NetworkBanner from '../components/NetworkBanner'
import Toast from '../components/Toast'

interface ChatMsg {
  role: 'user' | 'assistant' | 'system'
  content: string
}

/** 页面状态机 */
type PageState = 'chatting' | 'authorizing' | 'authorized' | 'diagnosing' | 'completed' | 'expired'

const WELCOME_MSG = '🦞 你好！我是 Jpair，你的 AI 电脑诊断助手。\n\n请描述你的电脑问题，我会帮你分析并建议解决方案。'
const TIER_SUGGEST: Record<string, string> = {
  quick: '根据你的描述，这看起来是一个简单问题，建议使用「快速诊断」。',
  standard: '根据你的描述，这可能需要深入检查，建议使用「标准诊断」。',
  deep: '根据你的描述，这是一个复杂问题，建议使用「深度诊断」。',
}

/**
 * PRD-003 V1.2 主页（聊天界面）
 * 集成了：聊天 + 授权弹窗 + 倒计时 + 诊断进行中 + 升档确认 + 结果页
 */
export default function MainPage() {
  const navigate = useNavigate()
  const { state: appState, refreshUser } = useApp()
  const [messages, setMessages] = useState<ChatMsg[]>([{ role: 'assistant', content: WELCOME_MSG }])
  const [input, setInput] = useState('')
  const [pageState, setPageState] = useState<PageState>('chatting')
  const [currentTicket, setCurrentTicket] = useState<TicketInfo | null>(null)
  const [thinking, setThinking] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [wsConnected, setWsConnected] = useState(false)

  // 升档弹窗状态
  const [upgradeData, setUpgradeData] = useState<{
    currentTier: string; suggestedTier: string; suggestedPrice: number; reason: string
  } | null>(null)

  // 授权弹窗状态
  const [showAuthorize, setShowAuthorize] = useState(false)
  const [suggestedTier, setSuggestedTier] = useState('standard')

  // 诊断结果
  const [diagResult, setDiagResult] = useState<{ summary: string } | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatRoundsRef = useRef(0)

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // WS 状态监听
  useEffect(() => {
    return onWsStatus(setWsConnected)
  }, [])

  // WS 消息处理
  const handleWsMessage = useCallback((msg: WsMessage) => {
    switch (msg.type) {
      case 'diagnosis_started':
        setPageState('diagnosing')
        addSystemMsg(`诊断已开始 (${msg.tier} / \u00a5${msg.price})`)
        break

      case 'ai_message':
        setThinking(false)
        addMsg('assistant', msg.content || '')
        break

      case 'diagnosis_complete':
        setPageState('completed')
        setDiagResult({ summary: msg.summary || '' })
        addSystemMsg('\u2705 诊断完成')
        refreshUser()
        break

      case 'authorize_expiring':
        setToast(`\u26a0\ufe0f 授权将在 ${msg.remainingMinutes} 分钟后过期，请及时启动诊断`)
        break

      case 'authorize_expired':
        setPageState('expired')
        addSystemMsg('\u274c 授权已过期，未产生费用')
        break

      case 'tier_upgrade_confirm':
        setUpgradeData({
          currentTier: msg.currentTier || '',
          suggestedTier: msg.suggestedTier || '',
          suggestedPrice: msg.suggestedPrice || 0,
          reason: msg.reason || '需要更深入的系统检查',
        })
        break

      case 'error':
        addSystemMsg(`\u274c 错误: ${msg.message}`)
        setThinking(false)
        break
    }
  }, [refreshUser])

  function addMsg(role: ChatMsg['role'], content: string) {
    setMessages(prev => [...prev, { role, content }])
  }
  function addSystemMsg(content: string) {
    addMsg('system', content)
  }

  // ===== 用户发送消息 =====
  const sendMessage = () => {
    if (!input.trim()) return
    const text = input.trim()
    setInput('')
    addMsg('user', text)

    if (pageState === 'diagnosing') {
      // 诊断中发送消息给 AI
      setThinking(true)
      sendWs({ type: 'user_message', ticketId: currentTicket?.ticketId, message: text })
    } else if (pageState === 'chatting') {
      chatRoundsRef.current++
      // 模拟 AI 回复 + 聊天 3 轮后建议发起诊断
      setThinking(true)
      setTimeout(() => {
        setThinking(false)
        if (chatRoundsRef.current >= 3) {
          // AI 判断收集了足够信息，建议发起诊断
          const tier = text.length > 50 ? 'standard' : 'quick'
          setSuggestedTier(tier)
          addMsg('assistant', `${TIER_SUGGEST[tier]}\n\n点击下方「发起诊断」按钮开始。`)
        } else {
          addMsg('assistant', '我理解了，请描述更多细节，比如：\n- 这个问题是什么时候开始的？\n- 出现问题前你做了什么操作？\n- 有没有错误提示信息？')
        }
      }, 1500)
    }
  }

  // ===== 发起诊断（显示授权弹窗） =====
  const initDiagnosis = () => {
    setShowAuthorize(true)
  }

  // ===== 确认授权 =====
  const handleAuthorize = async () => {
    setShowAuthorize(false)
    try {
      // 创建工单
      const problemDesc = messages
        .filter(m => m.role === 'user')
        .map(m => m.content)
        .join('\n')
      const ticket = await tickets.create(suggestedTier, problemDesc)
      // 授权（仅验证余额，不扣款）
      const authorizedTicket = await tickets.authorize(ticket.ticketId)
      setCurrentTicket(authorizedTicket)
      setPageState('authorized')
      addSystemMsg('已授权，正在准备诊断环境...')

      // 连接 WebSocket
      await connectWs()
      const unsub = onWsMessage(handleWsMessage)

      // 启动诊断
      sendWs({ type: 'start_diagnosis', ticketId: authorizedTicket.ticketId })
    } catch (e: any) {
      addSystemMsg(`\u274c 授权失败: ${e.message}`)
      setPageState('chatting')
    }
  }

  // ===== 升档确认 =====
  const handleUpgrade = async () => {
    if (!currentTicket || !upgradeData) return
    try {
      const upgraded = await tickets.upgrade(currentTicket.ticketId, upgradeData.suggestedTier)
      setCurrentTicket(upgraded)
      setUpgradeData(null)
      addSystemMsg(`\u2705 已升级到 ${upgradeData.suggestedTier} (\u00a5${upgradeData.suggestedPrice})`)
    } catch (e: any) {
      setToast(`升级失败: ${e.message}`)
    }
  }

  // ===== 取消诊断 =====
  const handleCancel = async () => {
    if (!currentTicket) return
    const isDiagnosing = pageState === 'diagnosing'
    const confirmMsg = isDiagnosing
      ? `确定取消诊断吗？将收取当前档位费用 \u00a5${currentTicket.price}`
      : '确定取消吗？不会产生任何费用。'
    if (!window.confirm(confirmMsg)) return

    try {
      const result = await tickets.cancel(currentTicket.ticketId)
      disconnectWs()
      setPageState('chatting')
      setCurrentTicket(null)
      addSystemMsg(result.charged ? `已取消，收取 \u00a5${currentTicket.price}` : '已取消，未产生费用')
      refreshUser()
    } catch (e: any) {
      setToast(`取消失败: ${e.message}`)
    }
  }

  // ===== 结束诊断 =====
  const handleEndDiagnosis = () => {
    if (!currentTicket) return
    setThinking(true)
    sendWs({ type: 'end_diagnosis', ticketId: currentTicket.ticketId })
  }

  // ===== 重新发起（过期后） =====
  const handleRestart = () => {
    setPageState('chatting')
    setCurrentTicket(null)
    chatRoundsRef.current = 0
  }

  // ===== 结果反馈 =====
  const handleFeedback = async (rating: 'resolved' | 'partial' | 'unresolved') => {
    if (!currentTicket) return
    try {
      await tickets.feedback(currentTicket.ticketId, rating)
      if (rating === 'resolved') {
        setToast('\u2705 感谢反馈！')
        setPageState('chatting')
        setCurrentTicket(null)
        setDiagResult(null)
        chatRoundsRef.current = 0
        setMessages([{ role: 'assistant', content: WELCOME_MSG }])
        refreshUser()
      } else if (rating === 'partial') {
        addSystemMsg('我们继续尝试解决（不会重新收费）')
        setPageState('diagnosing')
        setDiagResult(null)
      } else {
        addSystemMsg('非常抱歉没能解决你的问题，已提交退款申请。')
        setPageState('chatting')
        setCurrentTicket(null)
        setDiagResult(null)
        refreshUser()
      }
    } catch (e: any) {
      setToast(`反馈提交失败: ${e.message}`)
    }
  }

  const balance = appState.user?.balance || 0

  return (
    <div className="page main-page">
      {/* 网络断连 Banner */}
      <NetworkBanner online={appState.networkOnline} />

      {/* 顶栏 */}
      <div className="top-bar">
        <div className="top-bar-left">
          <span className="brand-icon">🦞</span>
          <span className="brand-name">Jpair</span>
        </div>
        <div className="top-bar-right">
          {/* 授权倒计时 */}
          {pageState === 'authorized' && currentTicket?.authorizeExpiresAt && (
            <CountdownTimer
              expiresAt={currentTicket.authorizeExpiresAt}
              onExpired={() => setPageState('expired')}
            />
          )}
          <span className="balance-display">\u00a5{balance.toFixed(2)}</span>
          <button className="icon-btn" onClick={() => navigate('/recharge')} title="充值">💰</button>
          <button className="icon-btn" onClick={() => navigate('/tickets')} title="我的工单">📋</button>
        </div>
      </div>

      {/* 诊断状态条 */}
      {pageState === 'diagnosing' && currentTicket && (
        <DiagnosisStatusBar
          tier={currentTicket.tier}
          price={currentTicket.price}
          step="诊断中..."
          progress={50}
        />
      )}

      {/* 聊天区域 */}
      <div className="chat-area">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`}>
            {m.role === 'assistant' && <span className="bubble-avatar">🦞</span>}
            <div className="bubble-content">{m.content}</div>
          </div>
        ))}
        {thinking && (
          <div className="chat-bubble assistant">
            <span className="bubble-avatar">🦞</span>
            <div className="bubble-content thinking-dots">
              <span /><span /><span />
            </div>
          </div>
        )}

        {/* 诊断结果卡片 */}
        {pageState === 'completed' && diagResult && (
          <div className="result-card">
            <div className="result-header">
              <span className="result-icon">✅</span>
              <h3>诊断完成！</h3>
            </div>
            <div className="result-summary">{diagResult.summary}</div>
            <div className="result-fee">
              本次费用：{currentTicket?.tier === 'quick' ? '快速诊断' : currentTicket?.tier === 'deep' ? '深度诊断' : '标准诊断'} \u00a5{currentTicket?.price}
            </div>
            <div className="result-feedback">
              <p>问题解决了吗？</p>
              <div className="feedback-btns">
                <button className="btn btn-success" onClick={() => handleFeedback('resolved')}>已解决 👍</button>
                <button className="btn btn-outline" onClick={() => handleFeedback('partial')}>未完全解决</button>
                <button className="btn btn-danger-outline" onClick={() => handleFeedback('unresolved')}>没有解决 👎</button>
              </div>
            </div>
          </div>
        )}

        {/* 过期提示 */}
        {pageState === 'expired' && (
          <div className="expired-card">
            <p>授权已过期，未产生费用</p>
            <button className="btn btn-primary" onClick={handleRestart}>重新发起诊断</button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 诊断中控制按钮 */}
      {pageState === 'diagnosing' && (
        <div className="diagnosis-controls">
          <button className="btn-control" onClick={handleCancel}>❌ 取消诊断</button>
          <button className="btn-control btn-end" onClick={handleEndDiagnosis}>✅ 结束诊断</button>
        </div>
      )}

      {/* 底部输入栏 */}
      {(pageState === 'chatting' || pageState === 'diagnosing') && (
        <div className="input-bar">
          <input
            className="input chat-input"
            placeholder={pageState === 'diagnosing' ? '输入追问...' : '描述你的电脑问题...'}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          />
          {pageState === 'chatting' && chatRoundsRef.current >= 3 && (
            <button className="btn btn-primary btn-diagnose" onClick={initDiagnosis}>
              🔍 发起诊断
            </button>
          )}
          <button className="btn btn-primary btn-send" onClick={sendMessage} disabled={!input.trim() || thinking}>
            发送
          </button>
        </div>
      )}

      {/* 授权弹窗 */}
      {showAuthorize && (
        <AuthorizeModal
          tier={suggestedTier}
          balance={balance}
          onAuthorize={handleAuthorize}
          onCancel={() => setShowAuthorize(false)}
        />
      )}

      {/* 升档确认弹窗 */}
      {upgradeData && (
        <UpgradeModal
          currentTier={upgradeData.currentTier}
          suggestedTier={upgradeData.suggestedTier}
          suggestedPrice={upgradeData.suggestedPrice}
          reason={upgradeData.reason}
          balance={balance}
          onUpgrade={handleUpgrade}
          onDecline={() => {
            setUpgradeData(null)
            addSystemMsg('AI 将在当前档位范围内尽力完成诊断')
          }}
        />
      )}

      {/* Toast */}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  )
}
