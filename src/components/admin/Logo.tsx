import React from 'react'
import { LOGO_PATH } from '../../lib/logo'

export const Logo = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <svg viewBox="0 0 100 100" width={56} height={56} aria-hidden="true">
      <path d={LOGO_PATH} fill="currentColor" />
    </svg>
    <div style={{ lineHeight: 1 }}>
      <div style={{ fontWeight: 700, fontSize: 26, letterSpacing: '-.02em' }}>CONSTRUCTS</div>
      <div style={{ fontSize: 13, opacity: 0.6, marginTop: 4, letterSpacing: '.3em' }}>OS</div>
    </div>
  </div>
)
