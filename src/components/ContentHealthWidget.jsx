import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { Card, Badge } from './ui'

// Content-health home widget (#2778) + per-site variant-drift surfacing (#2779).
// Reads /api/learn/health; links to the full editor. Admin-only endpoint —
// fail-soft (renders nothing if unavailable, so non-content sites aren't noisy).
const SITE = { 1: 'CardSparky', 3: 'Denick', 5: 'CardVaultIndex', 9: 'CoachEric' }

export default function ContentHealthWidget() {
  const [d, setD] = useState(null)
  useEffect(() => {
    let on = true
    authFetch(`${API_BASE}/api/learn/health`).then(r => (r.ok ? r.json() : null)).then(x => { if (on && x && !x.error) setD(x) }).catch(() => {})
    return () => { on = false }
  }, [])
  if (!d) return null

  const num = (v) => Number(v || 0)
  const stat = (label, value, tone) => (
    <div style={{ textAlign: 'center', minWidth: 72 }}>
      <div style={{ fontFamily: "'Plus Jakarta Sans'", fontWeight: 800, fontSize: 22, color: tone ? `var(--ui-${tone})` : 'var(--ui-brand)' }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--ui-muted)' }}>{label}</div>
    </div>
  )
  const totalDrift = num(d.drift)
  return (
    <div className="ui-surface" style={{ marginBottom: 'var(--sp-6)' }}>
      <Card title="Learn Hub health" actions={<Link to="/content/learn-health" style={{ fontSize: 12.5 }}>Open →</Link>}>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 12 }}>
          {(d.siteCounts || []).map(s => stat(`${SITE[s.site_id] || 'Site ' + s.site_id} published`, `${num(s.published)}/${num(s.total)}`))}
          {stat('Variant drift', totalDrift, totalDrift ? 'warn' : 'ok')}
          {stat('Orphans', (d.orphan || []).length, (d.orphan || []).length ? 'warn' : 'ok')}
          {stat('Missing SEO', (d.needsMeta || []).length, (d.needsMeta || []).length ? 'warn' : 'ok')}
        </div>
        {totalDrift > 0 && (
          <div style={{ fontSize: 12.5, color: 'var(--ui-muted)' }}>
            <Badge tone="warn">drift</Badge> {totalDrift} per-site variant(s) have drifted from their base — <Link to="/content/learn-health">review</Link>.
          </div>
        )}
      </Card>
    </div>
  )
}
