/**
 * SEO Recommendations Panel (Task 1895)
 * Shows actionable recommendations based on SEO data analysis
 */

import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api/seo`

const TYPE_ICONS = {
  quick_win: '🎯',
  stale_gap: '⏰',
  coverage_gap: '📝',
  competitive_intel: '🏆',
  progress: '📊',
}

const PRIO_COLORS = { high: 'var(--red)', medium: 'var(--orange)', low: 'var(--text-muted)' }

export default function SeoRecommendations({ siteId }) {
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)
  const [dismissed, setDismissed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('seo_dismissed_recs') || '[]') } catch { return [] }
  })

  useEffect(() => { loadRecs() }, [siteId])

  async function loadRecs() {
    setLoading(true)
    try {
      const res = await authFetch(`${API}/recommendations?site_id=${siteId}`)
      if (res.ok) setRecommendations(await res.json())
    } catch (err) { console.error('Recommendations error:', err) }
    finally { setLoading(false) }
  }

  function dismiss(idx) {
    const key = recommendations[idx]?.title
    if (!key) return
    const next = [...dismissed, key]
    setDismissed(next)
    localStorage.setItem('seo_dismissed_recs', JSON.stringify(next))
  }

  const visible = recommendations.filter(r => !dismissed.includes(r.title))

  if (loading) return <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Analyzing...</div>

  if (visible.length === 0) return (
    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
      No recommendations at this time. Keep adding keywords and closing gaps!
      {dismissed.length > 0 && (
        <div style={{ marginTop: '0.5rem' }}>
          <button onClick={() => { setDismissed([]); localStorage.removeItem('seo_dismissed_recs') }} style={{ fontSize: '0.75rem', background: 'none', border: 'none', color: 'var(--brand)', cursor: 'pointer', textDecoration: 'underline' }}>
            Show dismissed ({dismissed.length})
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {visible.map((rec, i) => (
        <div key={rec.title} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span>{TYPE_ICONS[rec.type] || '💡'}</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{rec.title}</span>
                <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '0.1rem 0.4rem', borderRadius: '3px', background: `${PRIO_COLORS[rec.priority]}15`, color: PRIO_COLORS[rec.priority] }}>
                  {rec.priority}
                </span>
              </div>
              <p style={{ margin: '0.25rem 0 0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{rec.description}</p>
              {rec.items && rec.items.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: '0.5rem' }}>
                  {rec.items.slice(0, 5).map(item => (
                    <span key={item} style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem', background: 'var(--gray-100)', borderRadius: '3px' }}>{item}</span>
                  ))}
                  {rec.items.length > 5 && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>+{rec.items.length - 5} more</span>}
                </div>
              )}
              <div style={{ fontSize: '0.75rem', color: 'var(--brand)', fontWeight: 500 }}>{rec.action}</div>
            </div>
            <button onClick={() => dismiss(recommendations.indexOf(rec))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.9rem' }} title="Dismiss">x</button>
          </div>
        </div>
      ))}
      {dismissed.length > 0 && (
        <div style={{ textAlign: 'center' }}>
          <button onClick={() => { setDismissed([]); localStorage.removeItem('seo_dismissed_recs') }} style={{ fontSize: '0.75rem', background: 'none', border: 'none', color: 'var(--brand)', cursor: 'pointer', textDecoration: 'underline' }}>
            Show dismissed ({dismissed.length})
          </button>
        </div>
      )}
    </div>
  )
}
