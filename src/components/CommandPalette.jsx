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

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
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
  const filteredPages = PAGES.filter(p =>
    p.label.toLowerCase().includes(q) || p.keywords.includes(q)
  )
  const filteredSites = sites.filter(s =>
    s.name.toLowerCase().includes(q) || (s.domain || '').toLowerCase().includes(q)
  )

  function go(path) {
    navigate(path)
    setOpen(false)
  }

  function switchSite(site) {
    setActiveSite(site)
    setOpen(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '15vh' }} onClick={() => setOpen(false)}>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }} />
      <div onClick={e => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 520, background: 'var(--card)', borderRadius: 12, boxShadow: 'var(--shadow-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>🔍</span>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pages, sites..."
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: '0.95rem', background: 'transparent', color: 'var(--text)' }}
          />
          <kbd style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', background: 'var(--gray-100)', borderRadius: 4, color: 'var(--text-muted)', border: '1px solid var(--border)' }}>ESC</kbd>
        </div>
        <div style={{ maxHeight: 360, overflowY: 'auto', padding: '0.5rem' }}>
          {filteredSites.length > 0 && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '0.4rem 0.5rem' }}>Switch Site</div>
              {filteredSites.map(s => (
                <button key={s.id} onClick={() => switchSite(s)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.5rem 0.6rem', background: 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer', color: 'var(--text)', fontSize: '0.85rem', textAlign: 'left' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  {s.icon_path ? <img src={s.icon_path} alt="" width={18} height={18} style={{ borderRadius: 3 }} /> : <span>{s.icon || '🌐'}</span>}
                  <span style={{ fontWeight: 500 }}>{s.name}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>{s.domain}</span>
                </button>
              ))}
            </>
          )}
          {filteredPages.length > 0 && (
            <>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '0.4rem 0.5rem', marginTop: filteredSites.length ? '0.5rem' : 0 }}>Pages</div>
              {filteredPages.map(p => (
                <button key={p.path} onClick={() => go(p.path)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.5rem 0.6rem', background: 'transparent', border: 'none', borderRadius: 6, cursor: 'pointer', color: 'var(--text)', fontSize: '0.85rem', textAlign: 'left' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-100)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <span>{p.icon}</span>
                  <span style={{ fontWeight: 500 }}>{p.label}</span>
                </button>
              ))}
            </>
          )}
          {filteredPages.length === 0 && filteredSites.length === 0 && (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No results for "{query}"</div>
          )}
        </div>
      </div>
    </div>
  )
}
