import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSite } from '../context/SiteContext'
import { useTheme } from '../hooks/useTheme'
import DenickLogo, { DenickIcon } from './DenickLogo'
import CommandPalette from './CommandPalette'
import { SiteSwitcherIcon } from './SiteIcon'
import { ALL_NAV_GROUPS, isGroupVisibleForSite, isItemVisibleForSite } from '../config/nav'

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

  // Filter nav groups by the active site's capabilities (shared logic, so the
  // Site Tab Matrix page stays in sync with what the sidebar actually shows).
  const NAV_GROUPS = ALL_NAV_GROUPS.filter(g => isGroupVisibleForSite(g, activeSite))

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
              {!collapsedSections[group.label] && group.items.filter(item => isItemVisibleForSite(item, activeSite)).map(item => {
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
                    {!collapsed && item.comingSoon && (
                      <span style={{ marginLeft: 'auto', fontSize: '0.55rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#f59e0b', background: 'rgba(245,158,11,0.14)', padding: '0.05rem 0.35rem', borderRadius: 999 }}>soon</span>
                    )}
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
