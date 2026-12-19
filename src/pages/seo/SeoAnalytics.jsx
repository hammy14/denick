/**
 * SEO Analytics Tab (Task 1892)
 * Shows keyword stats, gap completion, and actionable insights
 */

import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api/seo`

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem', textAlign: 'center' }}>
      <div style={{ fontSize: '1.5rem', fontWeight: 700, color: color || 'var(--text)' }}>{value}</div>
      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginTop: '0.25rem' }}>{label}</div>
      {sub && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{sub}</div>}
    </div>
  )
}

function BarChart({ data, colorMap }) {
  if (!data || !data.length) return null
  const max = Math.max(...data.map(d => d.cnt), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
      {data.map(d => (
        <div key={d.label || d.volume || d.difficulty || d.intent || d.status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', width: '80px', textAlign: 'right', color: 'var(--text-muted)' }}>{d.label || d.volume || d.difficulty || d.intent || d.status}</span>
          <div style={{ flex: 1, height: '18px', background: 'var(--gray-100)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(d.cnt / max) * 100}%`, background: colorMap?.[d.label || d.volume || d.difficulty || d.intent || d.status] || 'var(--brand)', borderRadius: '4px', transition: 'width 0.3s' }} />
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, width: '30px' }}>{d.cnt}</span>
        </div>
      ))}
    </div>
  )
}

function ProgressRing({ pct, size = 60 }) {
  const r = (size - 8) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const color = pct < 30 ? 'var(--red)' : pct < 70 ? 'var(--orange)' : 'var(--green)'
  return (
    <svg width={size} height={size} style={{ display: 'block', margin: '0 auto' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--gray-100)" strokeWidth="6" />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="6" strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`} style={{ transition: 'stroke-dashoffset 0.5s' }} />
      <text x="50%" y="50%" textAnchor="middle" dy="0.35em" fontSize="0.75rem" fontWeight="700" fill="var(--text)">{pct}%</text>
    </svg>
  )
}

export default function SeoAnalytics({ siteId }) {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAnalytics()
  }, [siteId])

  async function loadAnalytics() {
    setLoading(true)
    try {
      const res = await authFetch(`${API}/analytics?site_id=${siteId}`)
      if (res.ok) setAnalytics(await res.json())
    } catch (err) { console.error('Analytics error:', err) }
    finally { setLoading(false) }
  }

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading analytics...</div>
  if (!analytics) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No analytics data available.</div>

  const { keywords, gaps, competitors, insights } = analytics

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
        <StatCard label="Keywords Tracked" value={keywords.total} color="var(--brand)" />
        <StatCard label="Unmapped Keywords" value={keywords.unmapped} sub="No target page" color={keywords.unmapped > 0 ? 'var(--orange)' : 'var(--green)'} />
        <StatCard label="Content Gaps" value={gaps.total} />
        <StatCard label="Competitors" value={competitors.total} />
        <StatCard label="Quick Wins" value={insights.quickWins} sub="Easy to rank" color="var(--green)" />
        <StatCard label="Stale Gaps" value={insights.staleGaps} sub="14+ days old" color={insights.staleGaps > 0 ? 'var(--red)' : 'var(--green)'} />
      </div>

      {/* Gap Completion */}
      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem' }}>
        <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem' }}>Content Gap Coverage</h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <ProgressRing pct={gaps.completionPct} size={70} />
          <div>
            <BarChart data={gaps.byStatus.map(s => ({ ...s, label: s.status }))} colorMap={{ Missing: 'var(--red)', Partial: 'var(--orange)', Covered: 'var(--green)' }} />
          </div>
        </div>
      </div>

      {/* Keyword Distribution */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem' }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem' }}>By Volume</h4>
          <BarChart data={keywords.byVolume.map(v => ({ ...v, label: v.volume }))} colorMap={{ High: 'var(--green)', Medium: 'var(--orange)', Low: 'var(--text-muted)' }} />
        </div>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem' }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem' }}>By Difficulty</h4>
          <BarChart data={keywords.byDifficulty.map(d => ({ ...d, label: d.difficulty }))} colorMap={{ High: 'var(--red)', Medium: 'var(--orange)', Low: 'var(--green)' }} />
        </div>
      </div>

      {/* Intent Distribution */}
      {keywords.byIntent.length > 0 && (
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem' }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem' }}>By Intent</h4>
          <BarChart data={keywords.byIntent.map(i => ({ ...i, label: i.intent || '(none)' }))} />
        </div>
      )}

      {/* Actionable Insights */}
      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem' }}>
        <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem' }}>Actionable Insights</h4>
        <ul style={{ margin: 0, padding: '0 0 0 1.25rem', fontSize: '0.85rem', lineHeight: 1.8, color: 'var(--text-muted)' }}>
          {insights.quickWins > 0 && <li><strong style={{ color: 'var(--green)' }}>{insights.quickWins} Quick Win keywords</strong> have Med/High volume + Low difficulty with no page. Create content for easy rankings.</li>}
          {insights.staleGaps > 0 && <li><strong style={{ color: 'var(--red)' }}>{insights.staleGaps} stale content gaps</strong> have been Missing for 14+ days. Address or deprioritize them.</li>}
          {keywords.unmapped > 0 && <li><strong style={{ color: 'var(--orange)' }}>{keywords.unmapped} keywords</strong> have no target page assigned. Map them for better tracking.</li>}
          {insights.quickWins === 0 && insights.staleGaps === 0 && keywords.unmapped === 0 && <li style={{ color: 'var(--green)' }}>All clear! No immediate actions needed.</li>}
        </ul>
      </div>
    </div>
  )
}
