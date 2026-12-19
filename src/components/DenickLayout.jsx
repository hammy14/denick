import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSite } from '../context/SiteContext'
import { useTheme } from '../hooks/useTheme'
import DenickLogo, { DenickIcon } from './DenickLogo'
import CommandPalette from './CommandPalette'
import { SiteSwitcherIcon } from './SiteIcon'

// Load collapsed sections from localStorage
function loadCollapsedSections() {
  try {
    const saved = localStorage.getItem('denick_collapsed_sections')
    return saved ? JSON.parse(saved) : {}
  } catch {
    return {}
  }
}

// Save collapsed sections to localStorage
function saveCollapsedSections(sections) {
  localStorage.setItem('denick_collapsed_sections', JSON.stringify(sections))
}

const ALL_NAV_GROUPS = [
  { label: 'OVERVIEW', sites: 'all', items: [
    { key: 'dashboard', path: '/', label: 'Dashboard', icon: '🏠' },
  ]},
  { label: 'PROJECTS', sites: 'all', items: [
    { key: 'projects', path: '/projects', label: 'Project Tracker', icon: '📋' },
  ]},
  { label: 'CONTENT', cap: 'content', items: [
    { key: 'announcements', path: '/content/announcements', label: 'Announcements', icon: '📢' },
    { key: 'tips', path: '/content/tips', label: 'Tips', icon: '💡' },
    { key: 'news', path: '/content/news', label: 'Hobby News', icon: '📰' },
    { key: 'affiliates', path: '/content/affiliates', label: 'Affiliates', icon: '🔗' },
    { key: 'articles', path: '/content/articles', label: 'Articles', icon: '📝' },
  ]},
  { label: 'SOCIAL MEDIA', cap: 'social', items: [
    { key: 'social-accounts', path: '/social/accounts', label: 'Accounts', icon: '📱' },
    { key: 'social-posts', path: '/social/posts', label: 'Posts', icon: '✍️' },
    { key: 'social-calendar', path: '/social/calendar', label: 'Calendar', icon: '📅' },
    { key: 'social-analytics', path: '/social/analytics', label: 'Analytics', icon: '📊' },
    { key: 'social-reddit', path: '/social/reddit', label: 'Reddit', icon: '🔗' },
  ]},
  { label: 'SOCCER BEACON', cap: 'soccer', items: [
    { key: 'pp-leagues', path: '/pp/leagues', label: 'Leagues', icon: '🏆' },
    { key: 'pp-teams', path: '/pp/teams', label: 'Teams', icon: '👕' },
    { key: 'pp-players', path: '/pp/players', label: 'Players', icon: '🧑' },
    { key: 'pp-matches', path: '/pp/matches', label: 'Matches', icon: '⚽' },
    { key: 'pp-articles', path: '/pp/articles', label: 'Articles', icon: '📰' },
    { key: 'pp-sync', path: '/pp/sync', label: 'API Sync', icon: '📡' },
  ]},
  { label: 'SEO', cap: 'seo', items: [
    { key: 'seo-research', path: '/seo/research', label: 'Research', icon: '🎯' },
    { key: 'seo-audit', path: '/seo/audit', label: 'Audit', icon: '🔍' },
  ]},
  { label: 'ANALYTICS', cap: 'analytics', items: [
    { key: 'analytics', path: '/analytics', label: 'Content Analytics', icon: '📈' },
  ]},
  { label: 'MONITORING', cap: 'monitoring', items: [
    { key: 'system-metrics', path: '/monitoring/system', label: 'System Metrics', icon: '🖥️' },
    { key: 'rank-tracking', path: '/monitoring/rank-tracking', label: 'Rank Tracking', icon: '🎯' },
    { key: 'search-console', path: '/monitoring/search-console', label: 'Search Console', icon: '🔍' },
    { key: 'user-behavior', path: '/monitoring/user-behavior', label: 'User Behavior', icon: '🔥' },
  ]},
  { label: 'TERMINAL OPERATIONS', sites: 'all', items: [
    { key: 'terminal-health', path: '/terminal/health', label: 'Health Dashboard', icon: '💚' },
    { key: 'terminal-control', path: '/terminal/control', label: 'Terminal Control', icon: '🎮' },
    { key: 'terminal-alerts', path: '/terminal/alerts', label: 'Alerts & Notifications', icon: '🔔' },
    { key: 'terminal-logs', path: '/terminal/logs', label: 'System Logs', icon: '📋' },
    { key: 'terminal-performance', path: '/terminal/performance', label: 'Performance Metrics', icon: '📊' },
    { key: 'terminal-backup', path: '/terminal/backup', label: 'Backup Status', icon: '💾' },
    { key: 'terminal-config', path: '/terminal/config', label: 'Configuration', icon: '⚙️' },
    { key: 'terminal-runbooks', path: '/terminal/runbooks', label: 'Runbooks', icon: '📖' },
    { key: 'terminal-database', path: '/terminal/database', label: 'Database Monitor', icon: '🗄️' },
  ]},
  { label: 'SITE MANAGEMENT', sites: 'all', items: [
    { key: 'logo', path: '/manage/logo', label: 'Logo', icon: '🃏' },
    { key: 'users', path: '/manage/users', label: 'Users', icon: '👥' },
    { key: 'databases', path: '/manage/databases', label: 'Databases', icon: '🗄️' },
    { key: 'login-history', path: '/manage/login-history', label: 'Login History', icon: '🔐' },
    { key: 'permissions', path: '/manage/permissions', label: 'Permissions', icon: '🛡️' },
    { key: 'sites', path: '/manage/sites', label: 'Sites', icon: '🌐' },
    { key: 'plan-requests', path: '/manage/plan-requests', label: 'Plan Requests', icon: '⬆️' },
    { key: 'environment', path: '/manage/environment', label: 'Environment', icon: '⚙️' },
  ]},
]

function SiteSwitcher({ sites, activeSite, setActiveSite }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', position: 'relative' }}>
      <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.4rem' }}>SITE</div>
      <button
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Active site: ${activeSite?.name || 'none selected'}. Change site`}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.5rem', background: '#f8fafc', color: '#1e293b', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: '0.82rem', cursor: 'pointer', textAlign: 'left' }}
      >
        {activeSite && <SiteSwitcherIcon site={activeSite} size={20} />}
        <span style={{ flex: 1, fontWeight: 600 }}>{activeSite?.name || 'Select site'}</span>
        <span style={{ fontSize: '0.6rem', color: '#94a3b8' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div style={{ position: 'absolute', left: '1rem', right: '1rem', top: '100%', background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 50, overflow: 'hidden', marginTop: 2 }}>
          {sites.map(s => (
            <button
              key={s.id}
              onClick={() => { setActiveSite(s); setOpen(false) }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', background: activeSite?.id === s.id ? '#eff6ff' : 'transparent', border: 'none', borderBottom: '1px solid #f1f5f9', fontSize: '0.82rem', cursor: 'pointer', color: '#1e293b', textAlign: 'left' }}
              onMouseEnter={e => { if (activeSite?.id !== s.id) e.currentTarget.style.background = '#f8fafc' }}
              onMouseLeave={e => { if (activeSite?.id !== s.id) e.currentTarget.style.background = 'transparent' }}
            >
              <SiteSwitcherIcon site={s} size={20} />
              <span style={{ fontWeight: activeSite?.id === s.id ? 700 : 400 }}>{s.name}</span>
              {activeSite?.id === s.id && <span style={{ marginLeft: 'auto', color: '#3b82f6', fontSize: '0.75rem' }}>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function DenickLayout({ topbarRight, children }) {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsedSections, setCollapsedSections] = useState(loadCollapsedSections)
  const { sites, activeSite, setActiveSite } = useSite()
  const { theme, toggleTheme } = useTheme()

  // Filter nav groups by the active site's capabilities. Groups marked
  // sites:'all' always show. Capability groups show when the site's flag is
  // enabled; standard modules default on for sites with no capability data,
  // while the opt-in soccer module stays hidden unless explicitly enabled.
  const NAV_GROUPS = ALL_NAV_GROUPS.filter(g => {
    if (g.sites === 'all') return true
    if (!g.cap) return false
    const caps = activeSite?.capabilities
    const on = v => v === true || v === 1
    if (!caps) return g.cap !== 'soccer'
    if (g.cap === 'soccer') return on(caps.soccer)
    return caps[g.cap] === undefined ? true : on(caps[g.cap])
  })

  // Close the mobile drawer whenever the route changes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  function toggleSection(label) {
    const updated = { ...collapsedSections, [label]: !collapsedSections[label] }
    setCollapsedSections(updated)
    saveCollapsedSections(updated)
  }

  return (
    <div className="layout">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <header className="layout-topbar" role="banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
          <button className="sidebar-collapse-btn hide-mobile" onClick={() => setCollapsed(c => !c)} aria-label={collapsed ? 'Expand' : 'Collapse'}>
            {collapsed ? '▶' : '◀'}
          </button>
          <button className="sidebar-collapse-btn show-mobile" onClick={() => setMobileOpen(o => !o)} aria-label={mobileOpen ? 'Close' : 'Open'}>
            {mobileOpen ? '✕' : '☰'}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DenickLogo size={30} showText={!collapsed} />
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <button type="button" aria-label="Open command search (Command K)" style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: 'var(--gray-100)', borderRadius: 4, color: 'var(--text-muted)', border: '1px solid var(--border)', cursor: 'pointer' }} onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}>⌘K Search</button>
        </div>
        <div className="layout-topbar-right" style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button onClick={toggleTheme} className="theme-toggle" style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.5rem', cursor: 'pointer', fontSize: '0.9rem', lineHeight: 1 }} aria-label="Toggle dark mode" title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {topbarRight}
        </div>
      </header>

      <div className="layout-body">
        {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

        <nav id="main-sidebar" className={['layout-sidebar', collapsed ? 'layout-sidebar-collapsed' : '', mobileOpen ? 'layout-sidebar-mobile-open' : ''].join(' ')} aria-label="Admin navigation">
          {/* Site Switcher */}
          {!collapsed && sites.length > 0 && <SiteSwitcher sites={sites} activeSite={activeSite} setActiveSite={setActiveSite} />}
          {collapsed && activeSite && (
            <div style={{ padding: '0.5rem', textAlign: 'center', borderBottom: '1px solid #e2e8f0' }} title={activeSite.name}>
              <SiteSwitcherIcon site={activeSite} size={24} />
            </div>
          )}
          {NAV_GROUPS.map(group => (
            <div key={group.label}>
              {!collapsed && (
                <button
                  onClick={() => toggleSection(group.label)}
                  aria-expanded={!collapsedSections[group.label]}
                  aria-label={`${group.label} section`}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem 0.25rem', fontSize: '0.6rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', background: 'none', border: 'none', cursor: 'pointer', transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#64748b'}
                  onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                >
                  <span>{group.label}</span>
                  <span style={{ fontSize: '0.5rem', transition: 'transform 0.2s', transform: collapsedSections[group.label] ? 'rotate(-90deg)' : 'rotate(0deg)' }}>▼</span>
                </button>
              )}
              {!collapsedSections[group.label] && group.items.map(item => {
                const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path))
                return (
                  <Link
                    key={item.key}
                    to={item.path}
                    className={`sidebar-item ${isActive ? 'sidebar-item-active' : ''}`}
                    title={collapsed ? item.label : undefined}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span className="sidebar-icon" aria-hidden="true">{item.icon}</span>
                    {!collapsed && <span className="sidebar-label">{item.label}</span>}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        <main className="layout-main" id="main-content" tabIndex={-1}>
          {children}
          <footer className="layout-footer" role="contentinfo">
            <div className="layout-footer-text">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <DenickIcon size={16} />
                  <span>Denick Admin · {new Date().getFullYear()}</span>
                </div>
                {activeSite && (
                  <span style={{ fontSize: '0.7rem', color: '#6b6b80', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>Managing: <SiteSwitcherIcon site={activeSite} size={14} /> {activeSite.name}</span>
                )}
              </div>
            </div>
          </footer>
        </main>
      </div>
      <CommandPalette />
    </div>
  )
}
