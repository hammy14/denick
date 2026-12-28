// Denick UI Kit (#the "Now" foundation) — thin, dependency-free React components
// over the ui-kit.css token layer. Consistent, theme-aware (focused/command/
// workspace), adopted incrementally by pages. Import from '../components/ui'.
import { useState, useEffect } from 'react'

// ── UI theme (which of the 3 looks) — mirrors useTheme's data-theme pattern ──
export const UI_THEMES = [
  { id: 'focused', name: 'Focused Light', hint: 'Clean, calm, high hierarchy' },
  { id: 'command', name: 'Command Dark', hint: 'Dense, dark, keyboard-first' },
  { id: 'workspace', name: 'Workspace', hint: 'Warm, rounded, friendly' },
]
const UI_KEY = 'denick_ui_theme'

export function useUiTheme() {
  const [ui, setUi] = useState(() => {
    try { return localStorage.getItem(UI_KEY) || 'focused' } catch { return 'focused' }
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-ui', ui)
    try { localStorage.setItem(UI_KEY, ui) } catch { /* ignore */ }
  }, [ui])
  return { ui, setUi, themes: UI_THEMES }
}

const cx = (...c) => c.filter(Boolean).join(' ')

// ── Components ───────────────────────────────────────────────────────────────
export function Button({ variant = 'primary', className, ...p }) {
  return <button className={cx('ui-btn', `ui-btn--${variant}`, className)} {...p} />
}

export function Card({ title, actions, children, className, bodyless, ...p }) {
  return (
    <section className={cx('ui-card', className)} {...p}>
      {title && <header className="ui-card__hd"><span>{title}</span>{actions}</header>}
      {bodyless ? children : <div className="ui-card__bd">{children}</div>}
    </section>
  )
}

export function StatCard({ label, value, delta, deltaTone = 'ok' }) {
  return (
    <div className="ui-stat">
      <div className="ui-stat__k">{label}</div>
      <div className="ui-stat__v">{value}</div>
      {delta != null && <div className="ui-stat__d" style={{ color: `var(--ui-${deltaTone})`, fontWeight: 600 }}>{delta}</div>}
    </div>
  )
}

const TONE = { done: 'ok', ok: 'ok', 'in progress': 'warn', pending: 'warn', warn: 'warn', 'in review': 'info', review: 'info', info: 'info', blocked: 'danger', error: 'danger', danger: 'danger' }
export function Badge({ children, tone, className }) {
  const t = tone || TONE[String(children).toLowerCase()] || 'info'
  return <span className={cx('ui-badge', `ui-badge--${t}`, className)}>{children}</span>
}

// Lightweight table: columns = [{ key, label, render? }], rows = [{...}]
export function Table({ columns = [], rows = [], rowKey = (r, i) => i, empty }) {
  if (!rows.length && empty) return empty
  return (
    <table className="ui-table">
      <thead><tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={rowKey(r, i)}>
            {columns.map(c => <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Input(p) { return <input className="ui-input" {...p} /> }

export function Toast({ tone = 'ok', icon, children, action }) {
  return (
    <div className={cx('ui-toast', `ui-toast--${tone}`)} role="status">
      {icon && <span className="ui-toast__i">{icon}</span>}
      <span>{children}</span>
      {action && <span className="ui-toast__act">{action}</span>}
    </div>
  )
}

export function EmptyState({ icon = '📭', title, children, action }) {
  return (
    <div className="ui-empty">
      <div className="ui-empty__e" aria-hidden="true">{icon}</div>
      {title && <div className="ui-empty__t">{title}</div>}
      <div>{children}</div>
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  )
}

export function Skeleton({ width = '100%', height = 12, style }) {
  return <div className="ui-skeleton" style={{ width, height, ...style }} aria-hidden="true" />
}
