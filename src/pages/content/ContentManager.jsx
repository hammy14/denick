import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import TipsManager from './TipsManager'
import RotationSettings from './RotationSettings'
import AnnouncementsManager from './AnnouncementsManager'
import ContentAnalytics from './ContentAnalytics'
import NewsManager from './NewsManager'

const TABS = [
  { key: 'announcements', label: '📢 Announcements' },
  { key: 'tips',          label: '💡 Tips' },
  { key: 'news',          label: '📰 News' },
  { key: 'analytics',     label: '📊 Analytics' },
  { key: 'rotation',      label: '🔄 Rotation' },
]

export default function ContentManager() {
  const { pathname } = useLocation()
  // Open the tab that matches the route (e.g. /content/news -> news), else default.
  const fromPath = TABS.find(t => pathname.endsWith(`/${t.key}`))?.key
  const [active, setActive] = useState(fromPath || 'announcements')
  return (
    <div>
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)' }}>
        {TABS.map(t => (
          <button key={t.key} className={`sub-tab ${active === t.key ? 'sub-tab-active' : ''}`} onClick={() => setActive(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>
      {active === 'announcements' && <AnnouncementsManager />}
      {active === 'tips'          && <TipsManager />}
      {active === 'news'          && <NewsManager />}
      {active === 'analytics'     && <ContentAnalytics />}
      {active === 'rotation'      && <RotationSettings />}
    </div>
  )
}
