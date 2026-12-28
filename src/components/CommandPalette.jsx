import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSite } from '../context/SiteContext'

const PAGES = [
  { label: 'Dashboard', path: '/', icon: '🏠', keywords: 'home overview' },
  { label: 'Project Tracker', path: '/projects', icon: '📋', keywords: 'projects tasks' },
  { label: 'Announcements', path: '/content/announcements', icon: '📢', keywords: 'content news' },
  { label: 'Tips', path: '/content/tips', icon: '💡', keywords: 'content tips' },
  { label: 'News', path: '/content/news', icon: '📰', keywords: 'content news manufacturer topps panini' },
  { label: 'Affiliates', path: '/content/affiliates', icon: '🔗', keywords: 'affiliate links' },
  { label: 'Social Accounts', path: '/social/accounts', icon: '📱', keywords: 'social media' },
  { label: 'Social Posts', path: '/social/posts', icon: '✍️', keywords: 'posts content' },
  { label: 'Social Calendar', path: '/social/calendar', icon: '📅', keywords: 'schedule' },
  { label: 'Social Analytics', path: '/social/analytics', icon: '📊', keywords: 'metrics' },
  { label: 'SEO Research', path: '/seo/research', icon: '🎯', keywords: 'keywords seo' },
  { label: 'SEO Audit', path: '/seo/audit', icon: '🔍', keywords: 'checklist audit' },
  { label: 'Content Analytics', path: '/analytics', icon: '📈', keywords: 'analytics data' },
  { label: 'Users', path: '/manage/users', icon: '👥', keywords: 'user management' },
  { label: 'Databases', path: '/manage/databases', icon: '🗄️', keywords: 'database mysql' },
  { label: 'Login History', path: '/manage/login-history', icon: '🔐', keywords: 'logins auth' },
  { label: 'Permissions', path: '/manage/permissions', icon: '🛡️', keywords: 'roles access' },
  { label: 'Sites', path: '/manage/sites', icon: '🌐', keywords: 'site settings config' },
  { label: 'Leagues', path: '/pp/leagues', icon: '🏆', keywords: 'soccer football' },
  { label: 'Teams', path: '/pp/teams', icon: '👕', keywords: 'soccer teams' },
  { label: 'Players', path: '/pp/players', icon: '🧑', keywords: 'soccer players' },
  { label: 'Matches', path: '/pp/matches', icon: '⚽', keywords: 'soccer games' },
  { label: 'Articles', path: '/pp/articles', icon: '📰', keywords: 'soccer news' },
]

// Runnable actions (verbs), not just navigation (#2761). run(navigate, close).
const ACTIONS = [
  { label: 'New task', icon: '+', keywords: 'create add task project tracker', run: (nav, close) => { nav('/projects?new=task'); close() } },
  { label: 'New article', icon: '+', keywords: 'create add article content', run: (nav, close) => { nav('/content/articles?new=1'); close() } },
  { label: 'New announcement', icon: '+', keywords: 'create add announcement', run: (nav, close) => { nav('/content/announcements?new=1'); close() } },
  { label: 'Open content health', icon: '🩺', keywords: 'health drift orphan lint stale learn', run: (nav, close) => { nav('/content/learn-health'); close() } },
  { label: 'Open UI Kit', icon: '🎨', keywords: 'theme design kit components', run: (nav, close) => { nav('/manage/ui-kit'); close() } },
]
export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const { sites, setActiveSite } = useSite()

  useEffect(() => {
    function handleKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(o => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  if (!open) return null

  const q = query.toLowerCase()
  const match = (s) => !q || String(s).toLowerCase().includes(q)
  const acts = ACTIONS.filter(a => match(a.label) || (a.keywords || '').includes(q))
  const filteredSites = sites.filter(s => match(s.name) || (s.domain || '').toLowerCase().includes(q))
  const filteredPages = PAGES.filter(p => match(p.label) || p.keywords.includes(q))
  const flat = [
    ...acts.map(a => ({ type: 'action', icon: a.icon, label: a.label, run: () => a.run(navigate, () => setOpen(false)) })),
    ...filteredSites.map(s => ({ type: 'site', icon: s.icon || '🌐', label: s.name, meta: s.domain, iconPath: s.icon_path, run: () => { setActiveSite(s); setOpen(false) } })),
    ...filteredPages.map(pg => ({ type: 'page', icon: pg.icon, label: pg.label, run: () => { navigate(pg.path); setOpen(false) } })),
  ]
  const curSel = flat.length ? Math.min(sel, flat.length - 1) : 0
  const HEADERS = { action: 'Actions', site: 'Switch Site', page: 'Go to' }
  function onKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, flat.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (flat[curSel]) flat[curSel].run() }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '15vh' }} onClick={() => setOpen(false)}>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }} />
      <div onClick={e => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 520, background: 'var(--card)', borderRadius: 12, boxShadow: 'var(--shadow-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>🔍</span>
          <input ref={inputRef} value={query} onChange={e => { setQuery(e.target.value); setSel(0) }} onKeyDown={onKey} placeholder="Search or run a command..." style={{ flex: 1, border: 'none', outline: 'none', fontSize: '0.95rem', background: 'transparent', color: 'var(--text)' }} />
          <kbd style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', background: 'var(--gray-100)', borderRadius: 4, color: 'var(--text-muted)', border: '1px solid var(--border)' }}>ESC</kbd>
        </div>
        <div style={{ maxHeight: 360, overflowY: 'auto', padding: '0.5rem' }}>
          {flat.length === 0 && <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No results for "{query}"</div>}
          {flat.map((item, i) => {
            const showHeader = i === 0 || flat[i - 1].type !== item.type
            const active = i === curSel
            return (
              <div key={item.type + i}>
                {showHeader && <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '0.4rem 0.5rem', marginTop: i ? '0.3rem' : 0 }}>{HEADERS[item.type]}</div>}
                <button onClick={item.run} onMouseEnter={() => setSel(i)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.5rem 0.6rem', background: active ? 'var(--gray-100)' : 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer', color: 'var(--text)', fontSize: '0.85rem', textAlign: 'left' }}>
                  {item.iconPath ? <img src={item.iconPath} alt="" width={18} height={18} style={{ borderRadius: 3 }} /> : <span>{item.icon}</span>}
                  <span style={{ fontWeight: 500 }}>{item.label}</span>
                  {item.meta && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>{item.meta}</span>}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
