import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { Link } from 'react-router-dom'

// Content-health dashboard (#2660): one editor-facing snapshot to keep the Learn
// Hub healthy — per-site publish state, status/level mix, variant drift, stale and
// orphan articles, basic lint (missing excerpt/SEO), and completion leaders/
// laggards from the central progress store. Read-only; links back to the editor.
const SITE_NAMES = { 1: 'CardSparky', 3: 'Denick', 5: 'CardVaultIndex', 9: 'CoachEric' }

export default function LearnHealth() {
  const [data, setData] = useState(null)
  const [err, setErr] = useState(null)

  useEffect(() => {
    let on = true
    authFetch(`${API_BASE}/api/learn/health`)
      .then(r => r.json())
      .then(d => { if (on) (d.error ? setErr(d.error) : setData(d)) })
      .catch(() => on && setErr('Could not load content health'))
    return () => { on = false }
  }, [])

  if (err) return <div style={{ padding: '2rem' }}><h1>Learn Hub Health</h1><p style={{ color: '#b91c1c' }}>{err}</p></div>
  if (!data) return <div style={{ padding: '2rem' }} aria-busy="true">Loading content health…</div>

  const card = { border: '1px solid #e5e7eb', borderRadius: 12, padding: '1rem 1.25rem', background: '#fff' }
  const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem', margin: '1rem 0' }
  const num = (v) => Number(v || 0)
  const list = (rows, render, empty) => rows && rows.length
    ? <ul style={{ margin: '.5rem 0', paddingLeft: '1.1rem' }}>{rows.map(render)}</ul>
    : <p style={{ color: '#6b7280', margin: '.5rem 0' }}>{empty}</p>

  return (
    <div style={{ padding: '2rem', maxWidth: 1100, margin: '0 auto' }}>
      <h1>Learn Hub Health</h1>
      <p style={{ color: '#6b7280' }}>A read-only snapshot. <Link to="/content/learn">Open the editor →</Link></p>

      {/* Per-site publish state */}
      <div style={grid}>
        {data.siteCounts.map(s => (
          <div key={s.site_id} style={card}>
            <div style={{ fontWeight: 700 }}>{SITE_NAMES[s.site_id] || `Site ${s.site_id}`}</div>
            <div style={{ fontSize: '2rem', fontWeight: 800 }}>{num(s.published)}<span style={{ fontSize: '1rem', color: '#6b7280' }}> / {num(s.total)} published</span></div>
            <div style={{ color: '#6b7280', fontSize: '.9rem' }}>{num(s.variants)} per-site variants</div>
          </div>
        ))}
      </div>

      {/* Status + level mix */}
      <div style={grid}>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>By status</h3>
          {list(data.statusCounts, s => <li key={s.status}>{s.status}: <strong>{s.n}</strong></li>, 'No articles')}
        </div>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>By level</h3>
          {list(data.levelCounts, l => <li key={l.level}>{l.level || '—'}: <strong>{l.n}</strong></li>, 'No articles')}
        </div>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Needs attention</h3>
          <ul style={{ margin: '.5rem 0', paddingLeft: '1.1rem' }}>
            <li>Variant drift: <strong style={{ color: data.drift ? '#b45309' : 'inherit' }}>{data.drift}</strong></li>
            <li>Stale (6mo+): <strong style={{ color: data.stale.length ? '#b45309' : 'inherit' }}>{data.stale.length}</strong></li>
            <li>Orphan (no path): <strong style={{ color: data.orphan.length ? '#b45309' : 'inherit' }}>{data.orphan.length}</strong></li>
            <li>Missing excerpt/SEO: <strong style={{ color: data.needsMeta.length ? '#b45309' : 'inherit' }}>{data.needsMeta.length}</strong></li>
          </ul>
        </div>
      </div>

      {/* Detail lists */}
      <div style={grid}>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Stale published articles</h3>
          {list(data.stale, a => <li key={a.id}>{a.title} <span style={{ color: '#9ca3af' }}>({new Date(a.updated_at).toLocaleDateString()})</span></li>, 'None — all fresh ✓')}
        </div>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Orphan articles (in no path)</h3>
          {list(data.orphan.slice(0, 20), a => <li key={a.id}>{a.title} <code style={{ color: '#9ca3af' }}>{a.slug}</code></li>, 'None ✓')}
          {data.orphan.length > 20 && <p style={{ color: '#6b7280' }}>…and {data.orphan.length - 20} more</p>}
        </div>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Missing excerpt / SEO (published)</h3>
          {list(data.needsMeta, a => <li key={a.id}>{a.title} <code style={{ color: '#9ca3af' }}>{a.slug}</code></li>, 'None ✓')}
        </div>
      </div>

      {/* Completion leaders / laggards */}
      <div style={grid}>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Most completed</h3>
          {list(data.completion.top, (r, i) => <li key={i}>{SITE_NAMES[r.site_id] || r.site_id}: <code>{r.section_key}</code> — <strong>{r.completions}</strong></li>, 'No completions recorded yet')}
        </div>
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Least completed</h3>
          {list(data.completion.bottom, (r, i) => <li key={i}>{SITE_NAMES[r.site_id] || r.site_id}: <code>{r.section_key}</code> — <strong>{r.completions}</strong></li>, '—')}
        </div>
      </div>
    </div>
  )
}
