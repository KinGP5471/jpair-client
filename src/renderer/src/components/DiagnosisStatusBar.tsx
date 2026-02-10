import React from 'react'

const TIER_NAMES: Record<string, string> = {
  quick: '快速诊断', standard: '标准诊断', deep: '深度诊断'
}

interface Props {
  tier: string
  price: number
  step?: string
  progress?: number
}

/**
 * PRD-003 V1.2 诊断状态条
 * 蓝色进度条 + 当前步骤 + 固定档位费用标签
 * V1.2 变更：不再滚动显示实时费用，改为固定档位价格
 */
export default function DiagnosisStatusBar({ tier, price, step, progress }: Props) {
  const tierName = TIER_NAMES[tier] || tier

  return (
    <div className="diagnosis-status-bar">
      <div className="status-progress">
        <div className="status-progress-fill" style={{ width: `${progress || 0}%` }} />
      </div>
      <div className="status-info">
        <span className="status-step">{step || '诊断中...'}</span>
        <span className="status-tier-label">{tierName} ¥{price}</span>
      </div>
    </div>
  )
}
