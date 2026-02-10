import React from 'react'

interface Props {
  currentTier: string
  suggestedTier: string
  suggestedPrice: number
  reason: string
  balance: number
  onUpgrade: () => void
  onDecline: () => void
}

const TIER_NAMES: Record<string, string> = {
  quick: '快速诊断', standard: '标准诊断', deep: '深度诊断'
}
const TIER_PRICES: Record<string, number> = {
  quick: 5, standard: 15, deep: 30
}

/**
 * PRD-003 V1.2 升档确认弹窗
 * WS 收到 tier_upgrade_confirm 时触发
 */
export default function UpgradeModal({
  currentTier, suggestedTier, suggestedPrice, reason, balance,
  onUpgrade, onDecline
}: Props) {
  const canAfford = balance >= suggestedPrice
  const currentName = TIER_NAMES[currentTier] || currentTier
  const suggestedName = TIER_NAMES[suggestedTier] || suggestedTier
  const currentPrice = TIER_PRICES[currentTier] || 0

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <span className="modal-icon">⚠️</span>
          <h2>发现问题比预期复杂</h2>
        </div>

        <div className="upgrade-comparison">
          <div className="upgrade-item current">
            <div className="upgrade-label">当前档位</div>
            <div className="upgrade-tier">{currentName} ¥{currentPrice}</div>
          </div>
          <div className="upgrade-arrow">→</div>
          <div className="upgrade-item suggested">
            <div className="upgrade-label">建议升级</div>
            <div className="upgrade-tier">{suggestedName} ¥{suggestedPrice}</div>
          </div>
        </div>

        <div className="upgrade-reason">
          <strong>原因：</strong>{reason}
        </div>

        <p className="upgrade-note">升级后按新档位收费，不会叠加</p>

        <div className="modal-actions">
          {canAfford ? (
            <button className="btn btn-primary" onClick={onUpgrade}>
              升级到{suggestedName} ¥{suggestedPrice}
            </button>
          ) : (
            <button className="btn btn-warning" disabled>
              余额不足
            </button>
          )}
          <button className="btn-text" onClick={onDecline}>不升级</button>
        </div>
      </div>
    </div>
  )
}
