import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { Card, Table, Badge, Button, Skeleton, toast } from '../../components/ui'

// Release / deploy status (#2762) — read-only: each site's deployed commit vs
// origin + working-tree state. The guarded Deploy action is #2763.
const TONE = { synced: 'ok', ahead: 'warn', behind: 'warn', dirty: 'danger' }

export default function ReleasePanel() {
  const [repos, setRepos] = useState(null)
  const [err, setErr] = useState(null)
  const [msg, setMsg] = useState(null)

  // Guarded deploy (#2763): confirm by typing the site name, POST, show result.
  // The endpoint is admin-only + off unless ALLOW_UI_DEPLOY=1, and refuses a
  // dirty/behind tree server-side; this UI mirrors those guards.
  const deploy = async (site) => {
    const confirm = window.prompt(`Deploy ${site} to production?\n\nType "${site}" to confirm:`)
    if (confirm !== site) { setMsg({ site, ok: false, text: 'Deploy cancelled.' }); return }
    setMsg({ site, ok: null, text: `Deploying ${site}…` })
    try {
      const r = await authFetch(`${API_BASE}/api/release/deploy`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site, confirm }) })
      const d = await r.json().catch(() => ({}))
      const text = r.ok ? `Deployed ${site} @ ${d.head}` : (d.error || 'Deploy failed')
      setMsg({ site, ok: r.ok, text })
      toast({ tone: r.ok ? 'ok' : 'err', message: `${site}: ${text}`, timeout: 6000 })
      if (r.ok) load()
    } catch { setMsg({ site, ok: false, text: 'Request failed' }) }
  }

  const load = useCallback(() => {
    setErr(null)
    authFetch(`${API_BASE}/api/release/status`)
      .then(r => r.json())
      .then(d => (d.error ? setErr(d.error) : setRepos(d.repos || [])))
      .catch(() => setErr('Could not load release status'))
  }, [])
  useEffect(() => { load() }, [load])

  const columns = [
    { key: 'site', label: 'Site', render: r => <strong>{r.site}</strong> },
    { key: 'branch', label: 'Branch', render: r => r.available ? r.branch : '—' },
    { key: 'head', label: 'Deployed', render: r => r.available ? <code>{r.head}</code> : '—' },
    { key: 'state', label: 'Origin', render: r => r.available ? <Badge tone={TONE[r.state] || 'info'}>{r.state}{r.ahead ? ` +${r.ahead}` : ''}{r.behind ? ` -${r.behind}` : ''}</Badge> : <Badge tone="info">n/a</Badge> },
    { key: 'dirty', label: 'Working tree', render: r => !r.available ? '—' : (r.dirty ? <Badge tone="danger">{r.dirtyCount} uncommitted</Badge> : <Badge tone="ok">clean</Badge>) },
    { key: 'lastCommitAt', label: 'Last commit', render: r => r.lastCommitAt ? new Date(r.lastCommitAt).toLocaleString() : '—' },
    { key: 'act', label: '', render: r => r.available
      ? <Button variant="ghost" onClick={() => deploy(r.site)} disabled={r.dirty || r.behind > 0}
          title={r.dirty || r.behind > 0 ? 'Clean + commit (and pull) first' : 'Deploy this site'}>Deploy</Button>
      : null },
  ]

  return (
    <div className="ui-surface" style={{ padding: '1.5rem 2rem', maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div>
          <h1 style={{ fontFamily: "'Plus Jakarta Sans'", fontWeight: 800, fontSize: 23 }}>Release status</h1>
          <p className="ui-muted" style={{ fontSize: 13 }}>Each site's deployed commit vs origin and working-tree state. Read-only.</p>
        </div>
        <Button variant="ghost" onClick={load}>Refresh</Button>
      </div>

      {err && <Card><p style={{ color: 'var(--ui-danger)' }}>{err}</p></Card>}
      {!repos && !err && <Card bodyless><div style={{ padding: 16 }}><Skeleton height={16} width="30%" style={{ marginBottom: 10 }} /><Skeleton height={14} /><div style={{ height: 8 }} /><Skeleton height={14} /></div></Card>}
      {repos && (
        <Card title="Sites" bodyless>
          <Table columns={columns} rows={repos} rowKey={r => r.site} />
        </Card>
      )}
      {msg && <p style={{ marginTop: 10, fontSize: 13, color: msg.ok === false ? 'var(--ui-danger)' : msg.ok ? 'var(--ui-ok)' : 'var(--ui-muted)' }}><strong>{msg.site}:</strong> {msg.text}</p>}
      <p className="ui-muted" style={{ fontSize: 12, marginTop: 12 }}>
        A <Badge tone="danger">dirty</Badge> or <Badge tone="warn">behind</Badge> site should not be deployed until it's clean and committed. One-click (guarded) deploy is a separate, admin-gated action.
      </p>
    </div>
  )
}
