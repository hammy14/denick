import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

// Global keyboard shortcuts + a "?" cheatsheet (#2770). Ignores keystrokes while
// typing in a field. g-combos navigate; / and c open the command palette; ? opens
// this sheet.
const SHORTCUTS = [
  { keys: ['⌘', 'K'], desc: 'Open command palette' },
  { keys: ['/'], desc: 'Search / command palette' },
  { keys: ['c'], desc: 'Create (command palette)' },
  { keys: ['g', 'd'], desc: 'Go to Dashboard' },
  { keys: ['g', 'p'], desc: 'Go to Project Tracker' },
  { keys: ['g', 'c'], desc: 'Go to Content (Learn Hub)' },
  { keys: ['g', 'r'], desc: 'Go to Releases' },
  { keys: ['?'], desc: 'Show / hide this sheet' },
  { keys: ['Esc'], desc: 'Close' },
]
const GO = { d: '/', p: '/projects', c: '/content/learn', r: '/manage/releases' }
const kbd = { fontFamily: "'JetBrains Mono'", fontSize: 11, background: 'var(--gray-100)', border: '1px solid var(--border)', borderRadius: 5, padding: '2px 7px', color: 'var(--text-muted)' }

export default function KeyboardShortcuts() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const pendingG = useRef(false)
  const gTimer = useRef(null)

  useEffect(() => {
    const openPalette = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))
    function onKey(e) {
      const el = e.target
      const tag = (el && el.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (el && el.isContentEditable)) return
      if (e.key === 'Escape') { setOpen(false); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '?') { e.preventDefault(); setOpen(o => !o); return }
      if (e.key === '/') { e.preventDefault(); openPalette(); return }
      if (e.key === 'c') { e.preventDefault(); openPalette(); return }
      if (pendingG.current) {
        pendingG.current = false; clearTimeout(gTimer.current)
        if (GO[e.key]) { e.preventDefault(); navigate(GO[e.key]) }
        return
      }
      if (e.key === 'g') { pendingG.current = true; gTimer.current = setTimeout(() => { pendingG.current = false }, 1200) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navigate])

  if (!open) return null
  return (
    <div onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" style={{ position: 'fixed', inset: 0, zIndex: 10001, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }} />
      <div onClick={e => e.stopPropagation()} style={{ position: 'relative', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, boxShadow: 'var(--shadow-lg)', padding: '1.25rem 1.5rem', width: 440, maxWidth: '90vw' }}>
        <h3 style={{ fontFamily: "'Plus Jakarta Sans'", margin: 0, marginBottom: 12, color: 'var(--text)' }}>Keyboard shortcuts</h3>
        {SHORTCUTS.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: i < SHORTCUTS.length - 1 ? '1px solid var(--border)' : 'none', fontSize: 13 }}>
            <span style={{ color: 'var(--text-muted)' }}>{s.desc}</span>
            <span style={{ display: 'flex', gap: 4 }}>{s.keys.map((k, j) => <kbd key={j} style={kbd}>{k}</kbd>)}</span>
          </div>
        ))}
        <p style={{ marginTop: 12, marginBottom: 0, fontSize: 12, color: 'var(--text-muted)' }}>Press <kbd style={kbd}>?</kbd> anytime to toggle this.</p>
      </div>
    </div>
  )
}
