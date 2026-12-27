import { useState, useEffect, useCallback } from 'react'
import { technicalSeoAuditConfig } from '../../config/technicalSeoAuditConfig'
import { authFetch } from '../../context/AuthContext'
import { useSite } from '../../context/SiteContext'
import { useToast } from '../../components/Toast'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api/seo`

// Stable, content-derived keys (not array index) so reordering the config can't
// mismatch saved checks.
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120)
const chkKey = (cat, item) => `chk:${slug(cat)}:${slug(item)}`
const bpKey = bp => `bp:${slug(bp)}`

const SEV_COLORS = {
  critical: { bg: 'rgba(229,62,62,0.1)', color: 'var(--red)' },
  high:     { bg: 'rgba(245,158,11,0.1)', color: 'var(--orange)' },
  medium:   { bg: 'rgba(27,42,107,0.1)', color: 'var(--blue)' },
  low:      { bg: 'var(--gray-100)', color: 'var(--text-muted)' },
}

export default function SeoAuditChecklist() {
  const { activeSite } = useSite()
  const siteId = activeSite?.id || 3
  const [checked, setChecked] = useState({})
  const [expandedCat, setExpandedCat] = useState(null)
  const [tab, setTab] = useState('issues')
  const [scan, setScan] = useState(null)
  const [scanning, setScanning] = useState(false)
  const showToast = useToast()

  async function runScan() {
    setScanning(true)
    try {
      const r = await authFetch(`${API}/audit/scan?site_id=${siteId}`)
      if (!r.ok) throw new Error()
      setScan(await r.json())
    } catch { showToast('Scan failed', 'error') }
    setScanning(false)
  }

  // Per-site state from the server (replaces per-browser localStorage).
  const load = useCallback(async () => {
    try {
      const r = await authFetch(`${API}/audit?site_id=${siteId}`)
      setChecked(r.ok ? await r.json() : {})
    } catch { setChecked({}) }
  }, [siteId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  async function toggle(key) {
    const next = { ...checked }
    if (next[key]) delete next[key]; else next[key] = true
    setChecked(next) // optimistic
    try {
      const r = await authFetch(`${API}/audit`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site_id: siteId, item_key: key, checked: !!next[key] }) })
      if (!r.ok) throw new Error()
    } catch {
      showToast('Could not save — reverting', 'error')
      load()
    }
  }

  async function resetAll() {
    if (!window.confirm(`Reset the audit checklist for ${activeSite?.name || 'this site'}?`)) return
    try {
      const r = await authFetch(`${API}/audit?site_id=${siteId}`, { method: 'DELETE' })
      if (!r.ok) throw new Error()
      setChecked({}); showToast('Audit checklist reset', 'info')
    } catch { showToast('Reset failed', 'error') }
  }

  const { issueCategories, technicalIssues, auditChecklist, bestPractices } = technicalSeoAuditConfig

  // Stats (stable keys)
  const totalIssues = technicalIssues.length
  const resolvedIssues = technicalIssues.filter(i => checked[i.id]).length
  const checklistKeys = auditChecklist.flatMap(c => c.items.map(item => chkKey(c.category, item)))
  const resolvedChecklist = checklistKeys.filter(k => checked[k]).length
  const bpResolved = bestPractices.filter(bp => checked[bpKey(bp)]).length
  const totalAll = totalIssues + checklistKeys.length + bestPractices.length
  const overallPct = totalAll > 0 ? Math.round(((resolvedIssues + resolvedChecklist + bpResolved) / totalAll) * 100) : 0

  return (
    <div className="opp-section">
      <div className="opp-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>🔍 SEO Audit Checklist <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>— {activeSite?.name || 'Denick'}</span></h3>
        <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={resetAll}>Reset</button>
      </div>

      {/* KPI cards */}
      <div className="kpi-grid" style={{ marginBottom: 'var(--sp-6)' }}>
        <div className="kpi-card">
          <div className="kpi-label">Issues Resolved</div>
          <div className="kpi-value">{resolvedIssues}/{totalIssues}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Checklist Done</div>
          <div className="kpi-value">{resolvedChecklist}/{checklistKeys.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Best Practices</div>
          <div className="kpi-value">{bpResolved}/{bestPractices.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Overall</div>
          <div className="kpi-value" style={{ color: 'var(--green)' }}>{overallPct}%</div>
        </div>
      </div>

      {/* Tabs */}
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-4)' }}>
        <button className={`sub-tab ${tab === 'issues' ? 'sub-tab-active' : ''}`} onClick={() => setTab('issues')}>Technical Issues ({totalIssues})</button>
        <button className={`sub-tab ${tab === 'checklist' ? 'sub-tab-active' : ''}`} onClick={() => setTab('checklist')}>Audit Checklist ({checklistKeys.length})</button>
        <button className={`sub-tab ${tab === 'best' ? 'sub-tab-active' : ''}`} onClick={() => setTab('best')}>Best Practices ({bestPractices.length})</button>
        <button className={`sub-tab ${tab === 'scan' ? 'sub-tab-active' : ''}`} onClick={() => setTab('scan')}>🤖 Live Scan</button>
      </nav>

      {/* Live Scan — real on-page audit of the served HTML */}
      {tab === 'scan' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: 'var(--sp-3)', flexWrap: 'wrap' }}>
            <button className="btn-save" disabled={scanning} onClick={runScan}>{scanning ? 'Scanning…' : `Scan ${activeSite?.name || ''}`}</button>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Fetches the site's robots.txt, sitemap.xml and a sample of pages and checks the <b>initial HTML</b> (what crawlers/social scrapers see — client-rendered content isn't counted).
            </span>
          </div>
          {scan && (
            <>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: 'var(--sp-3)', fontSize: '0.82rem' }}>
                <span className="badge" style={{ background: 'var(--gray-100)' }}>{scan.base}</span>
                <span className="badge" style={{ background: scan.robotsOk ? 'rgba(3,194,82,0.1)' : 'rgba(229,62,62,0.1)', color: scan.robotsOk ? 'var(--green)' : 'var(--red)' }}>robots.txt {scan.robotsOk ? 'OK' : 'missing'}</span>
                <span className="badge" style={{ background: scan.sitemapOk ? 'rgba(3,194,82,0.1)' : 'rgba(229,62,62,0.1)', color: scan.sitemapOk ? 'var(--green)' : 'var(--red)' }}>sitemap.xml {scan.sitemapOk ? 'OK' : 'missing'}</span>
                <span className="badge" style={{ background: 'var(--gray-100)' }}>{scan.pagesScanned} page(s)</span>
                <span className="badge" style={{ background: 'var(--gray-100)' }}>{scan.findings.length} finding(s)</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>scanned {new Date(scan.scannedAt).toLocaleString()}</span>
              </div>
              {scan.findings.length === 0 ? (
                <div className="opp-empty" style={{ padding: '1.5rem' }}>No issues found in the served HTML. 🎉</div>
              ) : (
                <div className="opp-table-wrap">
                  <table className="opp-table">
                    <thead><tr><th>Severity</th><th>Area</th><th>Issue</th><th>URL</th></tr></thead>
                    <tbody>
                      {scan.findings.map((f, i) => {
                        const sev = SEV_COLORS[f.severity] || SEV_COLORS.low
                        return (
                          <tr key={i}>
                            <td><span className="badge" style={{ background: sev.bg, color: sev.color, fontSize: '0.7rem' }}>{f.severity}</span></td>
                            <td style={{ fontSize: '0.8rem' }}>{f.area}</td>
                            <td style={{ fontSize: '0.82rem' }}>{f.issue}</td>
                            <td style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-muted)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.url.replace(scan.base, '') || '/'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
          {!scan && !scanning && <div className="opp-empty" style={{ padding: '1.5rem' }}>Run a scan to see real on-page SEO findings for this site.</div>}
        </div>
      )}

      {/* Technical Issues */}
      {tab === 'issues' && issueCategories.map(cat => {
        const issues = technicalIssues.filter(i => i.category === cat.id)
        const catResolved = issues.filter(i => checked[i.id]).length
        const isOpen = expandedCat === cat.id
        const sev = SEV_COLORS[cat.severity] || SEV_COLORS.low
        return (
          <div key={cat.id} style={{ marginBottom: 'var(--sp-3)' }}>
            <button
              onClick={() => setExpandedCat(isOpen ? null : cat.id)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--sp-3) var(--sp-4)', background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
                <span>{isOpen ? '▾' : '▸'}</span>
                <span>{cat.name}</span>
                <span className="badge" style={{ background: sev.bg, color: sev.color, fontSize: '0.7rem' }}>{cat.severity}</span>
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{catResolved}/{issues.length}</span>
            </button>
            {isOpen && (
              <div style={{ padding: 'var(--sp-2) 0' }}>
                {issues.map(issue => (
                  <label key={issue.id} style={{ display: 'flex', gap: 'var(--sp-3)', padding: 'var(--sp-3) var(--sp-4)', cursor: 'pointer', borderBottom: '1px solid var(--border)', alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={!!checked[issue.id]} onChange={() => toggle(issue.id)} style={{ marginTop: 3 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', textDecoration: checked[issue.id] ? 'line-through' : undefined, opacity: checked[issue.id] ? 0.5 : 1 }}>{issue.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>{issue.description}</div>
                      {issue.fix && <div style={{ fontSize: '0.78rem', color: 'var(--green)', marginTop: 2 }}>Fix: {issue.fix}</div>}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {/* Audit Checklist */}
      {tab === 'checklist' && auditChecklist.map(cat => (
        <div key={cat.category} style={{ marginBottom: 'var(--sp-4)' }}>
          <h4 style={{ fontSize: '0.9rem', marginBottom: 'var(--sp-2)', color: 'var(--blue)' }}>{cat.category}</h4>
          {cat.items.map(item => {
            const id = chkKey(cat.category, item)
            return (
              <label key={id} style={{ display: 'flex', gap: 'var(--sp-3)', padding: 'var(--sp-2) var(--sp-4)', cursor: 'pointer', alignItems: 'center' }}>
                <input type="checkbox" checked={!!checked[id]} onChange={() => toggle(id)} />
                <span style={{ fontSize: '0.85rem', textDecoration: checked[id] ? 'line-through' : undefined, opacity: checked[id] ? 0.5 : 1 }}>{item}</span>
              </label>
            )
          })}
        </div>
      ))}

      {/* Best Practices */}
      {tab === 'best' && bestPractices.map(bp => {
        const id = bpKey(bp)
        return (
          <label key={id} style={{ display: 'flex', gap: 'var(--sp-3)', padding: 'var(--sp-2) var(--sp-4)', cursor: 'pointer', alignItems: 'center' }}>
            <input type="checkbox" checked={!!checked[id]} onChange={() => toggle(id)} />
            <span style={{ fontSize: '0.85rem', textDecoration: checked[id] ? 'line-through' : undefined, opacity: checked[id] ? 0.5 : 1 }}>{bp}</span>
          </label>
        )
      })}
    </div>
  )
}
