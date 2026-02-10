import React from 'react'

/** 档位信息 */
interface TierInfo {
  code: string
  displayName: string
  price: number
  description: string
  icon: string
}

const TIER_MAP: Record<string, TierInfo> = {
  quick: { code: 'quick', displayName: '快速诊断', price: 5, description: '简单问题快速解决\n（网络连接、基础设置）', icon: '⚡' },
  standard: { code: 'standard', displayName: '标准诊断', price: 15, description: '中等复杂度问题\n（驱动修复、系统优化、软件冲突）', icon: '🔍' },
  deep: { code: 'deep', displayName: '深度诊断', price: 30, description: '复杂问题全面排查\n（硬件检测、系统重建、深度优化）', icon: '🛠️' },
}

interface Props {
  tier: string
  balance: number
  onAuthorize: () => void
  onCancel: () => void
}

/**
 * PRD-003 V1.2 授权诊断弹窗
 * 档位卡片展示 + 权限说明
 */
export default function AuthorizeModal({ tier, balance, onAuthorize, onCancel }: Props) {
  const info = TIER_MAP[tier] || TIER_MAP.standard
  const canAfford = balance >= info.price

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <span className="modal-icon">🔍</span>
          <h2>Jpair 需要诊断你的电脑</h2>
        </div>

        {/* 权限说明 */}
        <div className="permission-section">
          <p>为了诊断和修复问题，Jpair 需要：</p>
          <div className="permission-list">
            <div className="perm-allow">✅ 查看系统日志和错误信息</div>
            <div className="perm-allow">✅ 检查硬件和驱动状态</div>
            <div className="perm-allow">✅ 执行修复命令</div>
          </div>
          <div className="permission-list" style={{ marginTop: 8 }}>
            <div className="perm-deny">❌ 访问你的个人文件</div>
            <div className="perm-deny">❌ 收集密码等隐私信息</div>
            <div className="perm-deny">❌ 在未经确认的情况下删除任何内容</div>
          </div>
        </div>

        {/* V1.2 档位卡片 */}
        <div className="tier-card-modal">
          <div className="tier-card-icon">{info.icon}</div>
          <div className="tier-card-info">
            <div className="tier-card-name">本次诊断：{info.displayName}</div>
            <div className="tier-card-price">¥{info.price}</div>
          </div>
          <div className="tier-card-desc">{info.description}</div>
        </div>
        <p className="tier-card-note">“实际费用不会超过上述价格”</p>

        {/* 按钮 */}
        <div className="modal-actions">
          {canAfford ? (
            <button className="btn btn-primary" onClick={onAuthorize}>
              授权诊断（¥{info.price}）
            </button>
          ) : (
            <button className="btn btn-warning" onClick={onCancel}>
              余额不足，去充值
            </button>
          )}
          <button className="btn-text" onClick={onCancel}>暂不诊断</button>
        </div>
      </div>
    </div>
  )
}
