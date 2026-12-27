import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const fnum = n => Number(n ?? 0).toLocaleString()

// A labeled horizontal-bar breakdown (e.g. lessons by age group). Module-scoped
// so it isn't recreated on every render.
function Breakdown({ title, rows, labelKey }) {
  const max = Math.max(...(rows || []).map(r => Number(r.n) || 0), 1)
  return (
    <div className="home-card" style={{ padding: '1rem' }}>
      <h3 style={{ fontSize: '0.9rem', margin: '0 0 0.75rem' }}>{title}</h3>
      {(!rows || rows.length === 0) ? (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>No data.</div>
      ) : rows.map((r, i) => (
        <div key={i} style={{ marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.15rem' }}>
            <span>{r[labelKey] || '—'}</span><strong>{fnum(r.n)}</strong>
          </div>
          <div style={{ height: 6, background: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ width: `${(Number(r.n) / max) * 100}%`, height: '100%', background: 'var(--blue)' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// CoachEric (site 9) content + engagement metrics, read from the Denick backend
// (GET /api/coacheric/metrics) which reads tex7275_CoachEric directly. Admin-only.
// Mirrors the CardSparky "Card Tracked" page — it lives only in the admin portal.
export default function CoachEricMetrics() {
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading') // loading | ok | error
  const [tab, setTab] = useState('lessons')     // lessons | videos
  const [content, setContent] = useState({})    // { lessons: [...], videos: [...] }
  const [contentState, setContentState] = useState('idle')

  useEffect(() => {
    let active = true
    authFetch(`${API_BASE}/api/coacheric/metrics`)
      .then(r => { if (!r.ok) throw new Error(`metrics ${r.status}`); return r.json() })
      .then(d => { if (active) { setData(d); setState('ok') } })
      .catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [])

  const loadContent = (type) => {
    setTab(type)
    if (content[type]) return
    setContentState('loading')
    authFetch(`${API_BASE}/api/coacheric/content?type=${type}`)
      .then(r => { if (!r.ok) throw new Error(`content ${r.status}`); return r.json() })
      .then(d => { setContent(c => ({ ...c, [type]: d.items || [] })); setContentState('ok') })
      .catch(() => setContentState('error'))
  }

  useEffect(() => { loadContent('lessons') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const kpis = data ? [
    { label: 'Lessons Published', value: data.lessons?.published, sub: `${fnum(data.lessons?.total)} total`, accent: 'var(--blue)' },
    { label: 'Videos Published', value: data.videos?.published, sub: `${fnum(data.videos?.total)} total`, accent: 'var(--green)' },
    { label: 'Signups (30 days)', value: data.signups?.last_30d, sub: `${fnum(data.signups?.total)} all time`, accent: 'var(--orange)' },
    { label: 'Page Views (30 days)', value: data.traffic?.views_30d, sub: 'from sitemap pages', accent: 'var(--purple)' },
  ] : []

  const items = content[tab] || []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-header-title">⚽ CoachEric — Coaching Metrics</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
          Content and engagement for coacheric.net. Data lives in <code>tex7275_CoachEric</code>. Admin-only.
        </p>
      </div>

      {state === 'loading' && <div style={{ padding: '1.5rem', color: 'var(--text-muted)' }}>Loading metrics…</div>}
      {state === 'error' && <div style={{ padding: '1.5rem', color: 'var(--red)' }}>⚠️ Could not load CoachEric metrics.</div>}

      {state === 'ok' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            {kpis.map(k => (
              <div key={k.label} className="kpi-card" style={{ borderLeft: `4px solid ${k.accent}`, padding: '1rem' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{k.label}</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: k.accent }}>{fnum(k.value)}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{k.sub}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <Breakdown title="Lessons by Age Group" rows={data.lessons?.by_age} labelKey="age_group" />
            <Breakdown title="Lessons by Category" rows={data.lessons?.by_category} labelKey="category" />
            <Breakdown title="Videos by Level" rows={data.videos?.by_level} labelKey="level" />
          </div>

          <div className="home-card" style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
              {['lessons', 'videos'].map(t => (
                <button key={t} onClick={() => loadContent(t)}
                  style={{ padding: '0.35rem 0.9rem', borderRadius: 6, cursor: 'pointer', textTransform: 'capitalize',
                    border: `1px solid ${tab === t ? 'var(--blue)' : 'var(--border)'}`,
                    background: tab === t ? 'var(--blue)' : 'var(--card)', color: tab === t ? 'white' : 'var(--text)',
                    fontWeight: tab === t ? 700 : 500, fontSize: '0.82rem' }}>{t}</button>
              ))}
            </div>
            {contentState === 'loading' && <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Loading {tab}…</div>}
            {contentState === 'error' && <div style={{ color: 'var(--red)', fontSize: '0.82rem' }}>Could not load {tab}.</div>}
            {contentState === 'ok' && items.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>No {tab} yet.</div>}
            {items.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.4rem 0.5rem' }}>Title</th>
                    {tab === 'lessons'
                      ? <><th style={{ padding: '0.4rem 0.5rem' }}>Age</th><th style={{ padding: '0.4rem 0.5rem' }}>Category</th></>
                      : <><th style={{ padding: '0.4rem 0.5rem' }}>Level</th><th style={{ padding: '0.4rem 0.5rem' }}>Duration</th></>}
                    <th style={{ padding: '0.4rem 0.5rem', textAlign: 'center' }}>Published</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(it => (
                    <tr key={it.slug} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.4rem 0.5rem' }}>{it.emoji} {it.title}</td>
                      {tab === 'lessons'
                        ? <><td style={{ padding: '0.4rem 0.5rem' }}>{it.age_group}</td><td style={{ padding: '0.4rem 0.5rem' }}>{it.category}</td></>
                        : <><td style={{ padding: '0.4rem 0.5rem' }}>{it.level}</td><td style={{ padding: '0.4rem 0.5rem' }}>{it.duration}</td></>}
                      <td style={{ padding: '0.4rem 0.5rem', textAlign: 'center' }}>{it.is_published ? '✅' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}
