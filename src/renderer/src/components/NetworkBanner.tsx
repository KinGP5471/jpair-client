import React from 'react'

interface Props {
  online: boolean
}

/**
 * PRD-003 V1.2 网络断连 Banner
 * 网络断开时显示顶部红色 Banner
 */
export default function NetworkBanner({ online }: Props) {
  if (online) return null
  return (
    <div className="network-banner">
      网络已断开，正在重连...
    </div>
  )
}
