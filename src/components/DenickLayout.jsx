import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSite } from '../context/SiteContext'
import { useTheme } from '../hooks/useTheme'
import DenickLogo, { DenickIcon } from './DenickLogo'
import CommandPalette from './CommandPalette'
import { useUiTheme, UI_THEMES, ToastHost, Icon, navIconName } from './ui'
import KeyboardShortcuts from './KeyboardShortcuts'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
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

// Site switcher (#2784) — a proper ARIA listbox: role=listbox/option,
// aria-selected, aria-activedescendant, and full keyboard operation
// (↑/↓/Home/End to move, Enter/Space to select, Esc to close, type-ahead by
// first letter). Focus moves to the list on open and back to the button on close.
function SiteSwitcher({ sites, activeSite, setActiveSite }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0) // index of the keyboard-focused option
  const ref = useRef(null)
  const btnRef = useRef(null)
  const listRef = useRef(null)
  const listId = 'site-switcher-list'

  useEffect(() => {
    function handleClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // When opening, focus the list and point the active option at the current site.
  useEffect(() => {
    if (!open) return
    const idx = Math.max(0, sites.findIndex(s => s.id === activeSite?.id))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync active option to the current site when the listbox opens
    setActive(idx)
    requestAnimationFrame(() => listRef.current?.focus())
  }, [open, sites, activeSite])

  const choose = (s) => { setActiveSite(s); setOpen(false); requestAnimationFrame(() => btnRef.current?.focus()) }
  const close = () => { setOpen(false); requestAnimationFrame(() => btnRef.current?.focus()) }

  function onListKeyDown(e) {
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive(i => Math.min(sites.length - 1, i + 1)); break
      case 'ArrowUp': e.preventDefault(); setActive(i => Math.max(0, i - 1)); break
      case 'Home': e.preventDefault(); setActive(0); break
      case 'End': e.preventDefault(); setActive(sites.length - 1); break
      case 'Enter': case ' ': e.preventDefault(); if (sites[active]) choose(sites[active]); break
      case 'Escape': e.preventDefault(); close(); break
      case 'Tab': setOpen(false); break
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const k = e.key.toLowerCase()
          const start = (active + 1) % sites.length
          const order = [...sites.slice(start), ...sites.slice(0, start)]
          const hit = order.find(s => s.name.toLowerCase().startsWith(k))
          if (hit) setActive(sites.indexOf(hit))
        }
    }
  }

  function onBtnKeyDown(e) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setOpen(true) }
  }

  const activeId = sites[active] ? `site-opt-${sites[active].id}` : undefined
  return (
    <div ref={ref} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', position: 'relative' }}>
      <div id="site-switcher-label" style={{ fontSize: '0.6rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.4rem' }}>SITE</div>
      <button
        ref={btnRef}
        onClick={() => setOpen(o => !o)}
        onKeyDown={onBtnKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Active site: ${activeSite?.name || 'none selected'}. Change site`}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.5rem', background: '#f8fafc', color: '#1e293b', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: '0.82rem', cursor: 'pointer', textAlign: 'left' }}
      >
        {activeSite && <SiteSwitcherIcon site={activeSite} size={20} />}
        <span style={{ flex: 1, fontWeight: 600 }}>{activeSite?.name || 'Select site'}</span>
        <span aria-hidden="true" style={{ fontSize: '0.6rem', color: '#94a3b8' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby="site-switcher-label"
          aria-activedescendant={activeId}
          onKeyDown={onListKeyDown}
          style={{ position: 'absolute', left: '1rem', right: '1rem', top: '100%', background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 50, overflow: 'hidden', marginTop: 2, listStyle: 'none', padding: 0, outline: 'none' }}
        >
          {sites.map((s, i) => {
            const selected = activeSite?.id === s.id
            const focused = i === active
            return (
              <li
                key={s.id}
                id={`site-opt-${s.id}`}
                role="option"
                aria-selected={selected}
                onClick={() => choose(s)}
                onMouseEnter={() => setActive(i)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', background: focused ? '#eff6ff' : 'transparent', borderBottom: '1px solid #f1f5f9', fontSize: '0.82rem', cursor: 'pointer', color: '#1e293b' }}
              >
                <SiteSwitcherIcon site={s} size={20} />
                <span style={{ fontWeight: selected ? 700 : 400 }}>{s.name}</span>
                {selected && <span aria-hidden="true" style={{ marginLeft: 'auto', color: '#3b82f6', fontSize: '0.75rem' }}>✓</span>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// Breadcrumb trail derived from the route + nav config (#2758): Home › Group › Item.
function titleCase(s) { return String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) }
function Breadcrumbs({ pathname, groups }) {
  let group = null, item = null
  for (const g of groups) {
    for (const it of g.items) {
      if (pathname === it.path || (it.path !== '/' && pathname.startsWith(it.path))) { group = g; item = it }
    }
  }
  const crumbs = [{ label: 'Home', to: '/' }]
  if (pathname !== '/') {
    if (group) crumbs.push({ label: titleCase(group.label) })
    crumbs.push({ label: item ? item.label : titleCase(pathname.replace(/^\//, '').replace(/\//g, ' › ')) })
  } else {
    crumbs[0] = { label: 'Dashboard' }
  }
  return (
    <nav aria-label="Breadcrumb" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', padding: '0.25rem 0 0.75rem', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      {crumbs.map((c, i) => (
        <span key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {i > 0 && <span aria-hidden="true" style={{ opacity: 0.5 }}>›</span>}
          {c.to ? <Link to={c.to} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{c.label}</Link>
                : <span style={i === crumbs.length - 1 ? { color: 'var(--text)', fontWeight: 600 } : undefined}>{c.label}</span>}
        </span>
      ))}
    </nav>
  )
}

// Global quick-create (+) menu (#2767) — create common entities / start a deploy
// from anywhere in the topbar.
function QuickCreate() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const items = [
    { label: 'New task', icon: '📋', to: '/projects?new=task' },
    { label: 'New article', icon: '📝', to: '/content/articles?new=1' },
    { label: 'New announcement', icon: '📢', to: '/content/announcements?new=1' },
    { label: 'New learn path', icon: '📚', to: '/content/learn?new=path' },
    { label: 'Deploy a site', icon: '🚀', to: '/manage/releases' },
  ]
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Quick create" className="hide-mobile"
        style={{ fontSize: '0.78rem', fontWeight: 600, padding: '0.35rem 0.7rem', borderRadius: 8, border: 'none', background: 'var(--brand)', color: '#fff', cursor: 'pointer' }}>+ New ▾</button>
      {open && (
        <div role="menu" style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, width: 220, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: 'var(--shadow-lg)', overflow: 'hidden', zIndex: 60 }}>
          {items.map(it => (
            <Link key={it.to} to={it.to} role="menuitem" onClick={() => setOpen(false)}
              style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '0.55rem 0.8rem', fontSize: '0.85rem', color: 'var(--text)', textDecoration: 'none' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <span aria-hidden="true">{it.icon}</span>{it.label}
            </Link>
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
  const { theme, mode, toggleTheme } = useTheme()
  // UI design theme (Focused Light default) — applies data-ui on <html>. The
  // ui-kit tokens are namespaced (--ui-*/.ui-*), so this doesn't restyle legacy
  // pages until they adopt the kit (#2756).
  const { ui, setUi } = useUiTheme()

  // Density preference (#2780) — comfortable (default) vs compact. Persisted and
  // applied as data-density on <html>, which drives --ui-density in ui-kit.css.
  const [density, setDensity] = useState(() => {
    try { return localStorage.getItem('denick_density') === 'compact' ? 'compact' : 'comfortable' } catch { return 'comfortable' }
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-density', density)
    try { localStorage.setItem('denick_density', density) } catch { /* ignore */ }
  }, [density])
  const toggleDensity = () => setDensity(d => d === 'compact' ? 'comfortable' : 'compact')

  // Sidebar badge counts (#2759) — fail-soft; refresh on navigation.
  const [navCounts, setNavCounts] = useState({})
  useEffect(() => {
    let on = true
    authFetch(`${API_BASE}/api/nav/counts`).then(r => (r.ok ? r.json() : null)).then(d => { if (on && d) setNavCounts(d) }).catch(() => {})
    return () => { on = false }
  }, [location.pathname])
  const badgeFor = (key) => key === 'learn-hub' ? (navCounts.learnReview || 0) + (navCounts.learnDrift || 0)
    : key === 'plan-requests' ? (navCounts.planRequests || 0) : 0

  // Pinned + Recent navigation (#2760) — both persisted; recents auto-tracked.
  const [pins, setPins] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('denick_pins') || '[]')) } catch { return new Set() } })
  const [recents, setRecents] = useState(() => { try { return JSON.parse(localStorage.getItem('denick_recents') || '[]') } catch { return [] } })
  const togglePin = (key) => setPins(prev => {
    const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key)
    try { localStorage.setItem('denick_pins', JSON.stringify([...n])) } catch { /* ignore */ }
    return n
  })
  const itemByKey = (key) => { for (const g of ALL_NAV_GROUPS) for (const it of g.items) if (it.key === key) return it; return null }
  // Persistent page title (#2765): document.title reflects the current page.
  useEffect(() => {
    let label = 'Dashboard'
    if (location.pathname !== '/') {
      for (const g of ALL_NAV_GROUPS) for (const it of g.items) {
        if (location.pathname === it.path || (it.path !== '/' && location.pathname.startsWith(it.path))) label = it.label
      }
    }
    document.title = `${label} · Denick Admin`
  }, [location.pathname])

  useEffect(() => {
    let found = null
    for (const g of ALL_NAV_GROUPS) for (const it of g.items) {
      if (location.pathname === it.path || (it.path !== '/' && location.pathname.startsWith(it.path))) found = it
    }
    if (!found) return
    setRecents(prev => {
      const next = [{ key: found.key, path: found.path, label: found.label, icon: found.icon }, ...prev.filter(r => r.key !== found.key)].slice(0, 5)
      try { localStorage.setItem('denick_recents', JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }, [location.pathname])
  const pinnedItems = [...pins].map(itemByKey).filter(Boolean).filter(it => isItemVisibleForSite(it, activeSite))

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
          <button type="button" aria-label="Open command search (Command K)"
            style={{ width: '100%', maxWidth: 460, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', padding: '0.45rem 0.75rem', background: 'var(--gray-50)', borderRadius: 8, color: 'var(--text-muted)', border: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left' }}
            onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}>
            <span aria-hidden="true">🔍</span>
            <span>Search or run a command…</span>
            <span style={{ marginLeft: 'auto', fontSize: '0.68rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 6px' }}>⌘K</span>
          </button>
        </div>
        <div className="layout-topbar-right" style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Mobile-only search/command entry (#2787) — the center search bar is
              hidden on phones and ⌘K needs a keyboard, so give touch users a tap
              target that opens the same command palette. */}
          <button type="button" className="show-mobile" aria-label="Search or run a command"
            onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
            style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.5rem', cursor: 'pointer', fontSize: '0.9rem', lineHeight: 1 }}>🔍</button>
          <QuickCreate />
          <select value={ui} onChange={e => setUi(e.target.value)} className="hide-mobile" aria-label="UI theme" title="UI theme" style={{ fontSize: '0.72rem', padding: '0.3rem 0.4rem', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--text)', cursor: 'pointer' }}>
            {UI_THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button onClick={toggleDensity} className="hide-mobile" aria-pressed={density === 'compact'} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.5rem', cursor: 'pointer', fontSize: '0.9rem', lineHeight: 1 }} aria-label={density === 'compact' ? 'Switch to comfortable density' : 'Switch to compact density'} title={density === 'compact' ? 'Comfortable density' : 'Compact density'}>
            {density === 'compact' ? '▦' : '▤'}
          </button>
          <button onClick={toggleTheme} className="theme-toggle" style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.5rem', cursor: 'pointer', fontSize: '0.9rem', lineHeight: 1 }} aria-label={`Theme: ${mode}. Click to change`} title={mode === 'system' ? `System (${theme}) — click for light` : mode === 'light' ? 'Light — click for dark' : 'Dark — click for system'}>
            {mode === 'system' ? '🖥️' : mode === 'dark' ? '🌙' : '☀️'}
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
          {!collapsed && (pinnedItems.length > 0 || recents.length > 0) && [
            { label: 'PINNED', items: pinnedItems },
            { label: 'RECENT', items: recents },
          ].filter(sec => sec.items.length > 0).map(sec => (
            <div key={sec.label}>
              <div style={{ padding: '0.75rem 1rem 0.25rem', fontSize: '0.6rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{sec.label}</div>
              {sec.items.map(it => {
                const isActive = location.pathname === it.path || (it.path !== '/' && location.pathname.startsWith(it.path))
                return (
                  <Link key={sec.label + it.key} to={it.path} className={`sidebar-item ${isActive ? 'sidebar-item-active' : ''}`} onClick={() => setMobileOpen(false)}>
                    <span className="sidebar-icon" aria-hidden="true">{navIconName(it.key) ? <Icon name={navIconName(it.key)} size={16} /> : it.icon}</span>
                    <span className="sidebar-label" style={{ flex: 1 }}>{it.label}</span>
                  </Link>
                )
              })}
            </div>
          ))}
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
                    <span className="sidebar-icon" aria-hidden="true">{navIconName(item.key) ? <Icon name={navIconName(item.key)} size={16} /> : item.icon}</span>
                    {!collapsed && <span className="sidebar-label" style={{ flex: 1 }}>{item.label}</span>}
                    {!collapsed && !item.comingSoon && badgeFor(item.key) > 0 && (
                      <span aria-label={`${badgeFor(item.key)} pending`} style={{ fontSize: '0.6rem', fontWeight: 800, color: 'var(--brand)', background: 'var(--brand-subtle)', padding: '0.05rem 0.4rem', borderRadius: 999 }}>{badgeFor(item.key)}</span>
                    )}
                    {!collapsed && item.comingSoon && (
                      <span style={{ fontSize: '0.55rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#f59e0b', background: 'rgba(245,158,11,0.14)', padding: '0.05rem 0.35rem', borderRadius: 999 }}>soon</span>
                    )}
                    {!collapsed && !item.comingSoon && (
                      <span role="button" tabIndex={0} aria-label={pins.has(item.key) ? `Unpin ${item.label}` : `Pin ${item.label}`} title={pins.has(item.key) ? 'Unpin' : 'Pin'}
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); togglePin(item.key) }}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); togglePin(item.key) } }}
                        style={{ marginLeft: 6, fontSize: '0.72rem', lineHeight: 1, opacity: pins.has(item.key) ? 1 : 0.3, cursor: 'pointer' }}>
                        {pins.has(item.key) ? '★' : '☆'}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        <main className="layout-main" id="main-content" tabIndex={-1}>
          <Breadcrumbs pathname={location.pathname} groups={NAV_GROUPS} />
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
      <ToastHost />
      <KeyboardShortcuts />
    </div>
  )
}
