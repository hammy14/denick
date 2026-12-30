// Dependency-free line-icon set (#2777). Consistent stroke/weight, themeable
// (stroke: currentColor). <Icon name="home" />. navIcon(key) maps nav keys to a
// name; unmapped keys fall back to the config emoji, so migration is incremental.
import React from 'react'

const P = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9M10 21a2 2 0 0 0 4 0',
  bulb: 'M9 18h6M10 21h4M8 10a4 4 0 1 1 8 0c0 2-2 3-2 5h-4c0-2-2-3-2-5',
  file: 'M14 3H6v18h12V7zM14 3v4h4',
  link: 'M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1',
  book: 'M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2zM9 3v18',
  users: 'M16 20c0-3-2-5-5-5s-5 2-5 5M11 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 20c0-2-1-3.5-3-4M17 10.5a2.5 2.5 0 0 0 0-5',
  database: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  lock: 'M6 11h12v9H6zM9 11V7a3 3 0 0 1 6 0v4',
  shield: 'M12 3l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18',
  chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-7',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
  rocket: 'M5 15c-1 1-1 4-1 4s3 0 4-1M9 11a8 8 0 0 1 9-8 8 8 0 0 1-8 9zM14 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3',
  palette: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-1.5-.5-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8M7.5 12a1 1 0 1 0 0-2 1 1 0 0 0 0 2M10.5 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2M15 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.9 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
  plus: 'M12 5v14M5 12h14',
  calendar: 'M5 5h14v16H5zM5 9h14M9 3v4M15 3v4',
  phone: 'M7 3h10v18H7zM11 18h2',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 12h.01',
}

export function Icon({ name, size = 18, strokeWidth = 1.8, style, ...rest }) {
  const d = P[name]
  if (!d) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }} {...rest}>
      {d.split('M').filter(Boolean).map((seg, i) => <path key={i} d={'M' + seg} />)}
    </svg>
  )
}

// nav key -> icon name. Unmapped keys render the config emoji (incremental).
const NAV = {
  dashboard: 'home', projects: 'list', announcements: 'bell', tips: 'bulb', news: 'file',
  affiliates: 'link', articles: 'file', 'learn-hub': 'book', 'social-accounts': 'phone',
  'social-posts': 'file', 'social-calendar': 'calendar', 'social-analytics': 'chart',
  'seo-research': 'target', 'seo-audit': 'search', analytics: 'chart', users: 'users',
  databases: 'database', 'login-history': 'lock', permissions: 'shield', sites: 'globe',
  qrg: 'book', 'plan-requests': 'plus', environment: 'gear', 'ui-kit': 'palette',
  releases: 'rocket', 'system-metrics': 'chart', 'search-console': 'search',
}
export function navIconName(key) { return NAV[key] || null }

export default Icon
