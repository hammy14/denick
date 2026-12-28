import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { Card, Badge } from './ui'

// Activity & concurrency awareness (#2764): recent cross-session activity +
// a warning for repos with uncommitted/behind working trees (from release status)
// so parallel sessions stop colliding. Fail-soft.
export default function ActivityConcurrency() {
  const [acts, setActs] = useState([])
  const [dirty, setDirty] = useState([])
  useEffect(() => {
    let on = true
    authFetch(`${API_BASE}/api/activity?limit=8`).then(r => (r.ok ? r.json() : [])).then(d => { if (on) setActs(Array.isArray(d) ? d : []) }).catch(() => {})
    authFetch(`${API_BASE}/api/release/status`).then(r => (r.ok ? r.json() : null)).then(d => { if (on && d) setDirty((d.repos || []).filter(x => x.available && (x.dirty || x.behind > 0))) }).catch(() => {})
    return () => { on = false }
  }, [])

  return (
    <div className="ui-surface" style={{ marginBottom: 'var(--sp-6)' }}>
      <Card title="Activity & concurrency">
        {dirty.length > 0 && (
          <div role="alert" style={{ background: 'var(--ui-danger-bg)', color: 'var(--ui-danger)', borderRadius: 8, padding: '8px 12px', fontSize: 12.5, marginBottom: 12 }}>
            <span aria-hidden="true">⚠ </span>Uncommitted/behind working trees (another session may be editing): {dirty.map(d => `${d.site} (${d.dirty ? d.dirtyCount + ' uncommitted' : d.behind + ' behind'})`).join(', ')}
          </div>
        )}
        {acts.length === 0
          ? <p className="ui-muted" style={{ fontSize: 12.5 }}>No recent activity.</p>
          : acts.map(a => (
            <div key={a.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--ui-border)', fontSize: 12.5 }}>
              <Badge tone="info">{a.action}</Badge>
              <span style={{ flex: 1 }}>{a.message}</span>
              <span className="ui-muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
      </Card>
    </div>
  )
}
