import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useSite } from '../../context/SiteContext'
import { useToast } from '../../components/Toast'
import { SiteSwitcherIcon } from '../../components/SiteIcon'

// The portal can only see localhost dev servers when it's actually running on
// the same machine as the sites (i.e. you're using it locally). On denick.com
// the backend is the VPS, so local port checks are meaningless and hidden.
const IS_LOCAL = typeof window !== 'undefined' &&
  /^(localhost|127\.|192\.168\.|10\.|0\.0\.0\.0)/.test(window.location.hostname)

function Dot({ up, label, title }) {
  return (
    <span title={title} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', fontWeight: 600, color: up ? 'var(--green)' : 'var(--text-muted)' }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: up ? 'var(--green)' : 'var(--gray-200)', display: 'inline-block', flexShrink: 0 }} />
      {label}
    </span>
  )
}

export default function EnvironmentViewer() {
  const { sites, activeSite, setActiveSite } = useSite()
  const [envData, setEnvData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [ops, setOps] = useState({})
  const [copied, setCopied] = useState(null)
  const showToast = useToast()

  const loadEnvironment = useCallback(async () => {
    if (!activeSite) return
    setLoading(true)
    try {
      const res = await authFetch(`${API_BASE}/api/sites/${activeSite.id}/environment`)
      if (res.ok) setEnvData(await res.json())
      else showToast('Failed to load environment', 'error')
    } catch {
      showToast('Error loading environment', 'error')
    }
    setLoading(false)
  }, [activeSite, showToast])

  const loadOps = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/sites/ops-status`)
      if (res.ok) setOps(await res.json())
    } catch { /* leave previous */ }
  }, [])

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadEnvironment() }, [loadEnvironment])

  // Poll operational status so the overview stays live.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOps()
    const t = setInterval(loadOps, 15000)
    return () => clearInterval(t)
  }, [loadOps])

  function copy(text, label) {
    if (!text) return
    navigator.clipboard.writeText(text)
    setCopied(label)
    showToast(`Copied ${label}`, 'success')
    setTimeout(() => setCopied(null), 1800)
  }

  if (!activeSite) {
    return <div className="opp-section"><div className="opp-empty">Select a site to view its environment and ops.</div></div>
  }

  const copyBtn = (text, label) => (
    <button className="row-hover-btn" onClick={() => copy(text, label)} style={{ fontSize: '0.75rem', color: copied === label ? 'var(--green)' : 'var(--blue)' }}>
      {copied === label ? '✓ Copied' : '📋 Copy'}
    </button>
  )

  return (
    <div>
      <div style={{ marginBottom: 'var(--sp-5)' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>⚙️ Environment &amp; Ops</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Local dev and production status for every site, plus the selected site&apos;s configuration and run commands.
        </p>
      </div>

      {/* All-sites operational overview */}
      <div className="opp-section" style={{ marginBottom: 'var(--sp-4)' }}>
        <div className="opp-header">
          <h3>🌐 Sites Overview</h3>
          <button className="btn-save" onClick={loadOps}>Refresh</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 'var(--sp-3)', padding: 'var(--sp-4)' }}>
          {sites.map(site => {
            const o = ops[site.id]
            const isActive = site.id === activeSite.id
            return (
              <button
                key={site.id}
                onClick={() => setActiveSite(site)}
                style={{
                  textAlign: 'left', cursor: 'pointer', background: 'var(--card)',
                  border: `1px solid ${isActive ? 'var(--blue)' : 'var(--border)'}`,
                  boxShadow: isActive ? '0 0 0 1px var(--blue)' : 'none',
                  borderRadius: 'var(--radius)', padding: 'var(--sp-3)', display: 'flex', flexDirection: 'column', gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <SiteSwitcherIcon site={site} size={22} />
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text)' }}>{site.name}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem 0.9rem' }}>
                  {IS_LOCAL && <Dot up={o?.local?.frontend?.up} label={`FE :${o?.local?.frontend?.port ?? '—'}`} title="Local frontend dev server" />}
                  {IS_LOCAL && <Dot up={o?.local?.backend?.up} label={`BE :${o?.local?.backend?.port ?? '—'}`} title="Local backend server" />}
                  <Dot up={o?.prod?.live} label="prod" title={o?.prod?.live ? `Live (HTTP ${o.prod.code})` : 'Production not reachable'} />
                </div>
              </button>
            )
          })}
        </div>
        {!IS_LOCAL && (
          <div style={{ padding: '0 var(--sp-4) var(--sp-4)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Local dev-server status is hidden because this portal isn&apos;t running on your machine. Open the portal locally to see it.
          </div>
        )}
      </div>

      {loading && !envData ? (
        <div className="opp-section"><div className="opp-loading">Loading {activeSite.name}…</div></div>
      ) : !envData ? (
        <div className="opp-section">
          <div className="opp-header"><h3>Configuration — {activeSite.name}</h3><button className="btn-save" onClick={loadEnvironment}>Refresh</button></div>
          <div className="opp-empty">No environment data for {activeSite.name}.</div>
        </div>
      ) : (
        <>
          {/* Local dev ops for the selected site */}
          {IS_LOCAL && envData.localOps && (
            <div className="opp-section" style={{ marginBottom: 'var(--sp-4)' }}>
              <div className="opp-header"><h3>💻 Local Dev — {activeSite.name}</h3></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--sp-3)', padding: 'var(--sp-4)' }}>
                {['frontend', 'backend'].map(which => {
                  const cfg = envData.localOps[which]
                  const o = ops[activeSite.id]?.local?.[which]
                  if (!cfg?.command && !cfg?.port) return null
                  return (
                    <div key={which} className="home-card" style={{ padding: 'var(--sp-3)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.8rem', textTransform: 'capitalize' }}>{which}</span>
                        <Dot up={o?.up} label={o?.up ? `running :${cfg.port}` : `stopped :${cfg.port ?? '—'}`} />
                      </div>
                      {cfg.startCommand && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <code style={{ flex: 1, fontSize: '0.74rem', background: 'var(--gray-100)', padding: '0.35rem 0.5rem', borderRadius: 4, overflowX: 'auto', whiteSpace: 'nowrap' }}>{cfg.startCommand}</code>
                          {copyBtn(cfg.startCommand, `${which} start`)}
                        </div>
                      )}
                      {which === 'frontend' && cfg.url && o?.up && (
                        <a href={cfg.url} target="_blank" rel="noopener noreferrer" className="row-hover-btn" style={{ fontSize: '0.75rem', color: 'var(--blue)' }}>↗ Open {cfg.url}</a>
                      )}
                    </div>
                  )
                })}
              </div>
              {envData.localOps.directory && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0 var(--sp-4) var(--sp-4)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  <span>Repo:</span>
                  <code style={{ fontSize: '0.74rem' }}>{envData.localOps.directory}</code>
                  {copyBtn(envData.localOps.directory, 'repo path')}
                </div>
              )}
            </div>
          )}

          {/* API URLs */}
          <Section title="🔗 API URLs">
            <Table head={['Service', 'URL', '']}>
              {Object.entries(envData.apiUrls).map(([service, url]) => (
                <tr key={service}>
                  <td style={{ fontWeight: 600 }}>{service}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{url}</td>
                  <td>{copyBtn(url, service)}</td>
                </tr>
              ))}
            </Table>
          </Section>

          {/* Feature flags (real, per-site) */}
          <Section title="🚀 Modules (per-site capabilities)">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 'var(--sp-3)' }}>
              {Object.entries(envData.featureFlags).map(([flag, enabled]) => (
                <div key={flag} className="home-card" style={{ padding: 'var(--sp-3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.82rem' }}>{flag}</span>
                  <span style={{ fontSize: '1.1rem', color: enabled ? 'var(--green)' : 'var(--text-muted)' }}>{enabled ? '✓' : '✕'}</span>
                </div>
              ))}
            </div>
          </Section>

          {/* Database */}
          <Section title="🗄️ Database">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--sp-3)' }}>
              {Object.entries(envData.database).map(([key, value]) => (
                <div key={key} className="home-card" style={{ padding: 'var(--sp-3)' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-1)' }}>{key}</div>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text)', wordBreak: 'break-all', marginBottom: 'var(--sp-2)' }}>{value}</div>
                  {copyBtn(String(value), key)}
                </div>
              ))}
            </div>
          </Section>

          {/* Portal runtime (clearly the portal, not the site) */}
          {envData.portalRuntime && (
            <Section title="🛡️ Denick Portal Runtime" note="This is the admin portal's own process — the same for every site, not the selected site's server.">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--sp-3)' }}>
                {Object.entries(envData.portalRuntime).map(([key, value]) => (
                  <div key={key} className="home-card" style={{ padding: 'var(--sp-3)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-1)' }}>{key}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text)' }}>{String(value)}</div>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </div>
  )
}

function Section({ title, note, children }) {
  return (
    <div className="opp-section" style={{ marginBottom: 'var(--sp-4)', padding: 'var(--sp-4)' }}>
      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: note ? 'var(--sp-1)' : 'var(--sp-3)' }}>{title}</h4>
      {note && <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 'var(--sp-3)' }}>{note}</p>}
      {children}
    </div>
  )
}

function Table({ head, children }) {
  return (
    <div className="opp-table-wrap">
      <table className="opp-table">
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
