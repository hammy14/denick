import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api`

// Map databases to the sites that use them
const DB_SITE_MAP = {
  'Auth':            ['Denick', 'CardSparky'],
  'ProjectTracker':  ['Denick'],
  'PitchPassport':   ['SoccerBeacon'],
  'true_crime_db':   ['CaseCipher'],
  'IndCards':        ['CardSparky'],
  // Sport databases are all CardSparky
  'Baseball': ['CardSparky'], 'Basketball': ['CardSparky'], 'Football': ['CardSparky'],
  'Soccer': ['CardSparky'], 'Hockey': ['CardSparky'], 'MMA': ['CardSparky'],
  'Wrestling': ['CardSparky'], 'Racing': ['CardSparky'], 'MiscSports': ['CardSparky'],
  'MultiSport': ['CardSparky'], 'Boxing': ['CardSparky'], 'Cricket': ['CardSparky'],
  'Formula1': ['CardSparky'], 'Golf': ['CardSparky'], 'Rugby': ['CardSparky'],
  'Softball': ['CardSparky'], 'Tennis': ['CardSparky'], 'Gaming': ['CardSparky'],
  'Magic': ['CardSparky'], 'Pokemon': ['CardSparky'], 'NonSports': ['CardSparky'],
  'Yugioh': ['CardSparky'], 'Funko': ['CardSparky'],
}

const SITE_COLORS = {
  'Denick': '#3b82f6', 'CardSparky': '#6366f1', 'CaseCipher': '#ef4444',
  'SoccerBeacon': '#10b981', 'CardVaultIndex': '#f59e0b',
}

function SiteBadge({ name }) {
  return (
    <span className="badge" style={{ background: `${SITE_COLORS[name] || '#94a3b8'}18`, color: SITE_COLORS[name] || '#94a3b8', fontSize: '0.7rem' }}>
      {name}
    </span>
  )
}

function formatSize(mb) {
  if (!mb || mb === 0) return '—'
  if (mb < 1) return `${Math.round(mb * 1024)} KB`
  return `${mb} MB`
}

// ── Preview Modal ─────────────────────────────────────────────────────────────
function PreviewModal({ db, table, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      try {
        const res = await authFetch(`${API}/databases/${db}/tables/${table}/preview`)
        if (!res.ok) throw new Error('Failed to load preview')
        setData(await res.json())
      } catch (err) { setError(err.message) }
      setLoading(false)
    }
    load()
  }, [db, table])

  return (
    <div className="panel-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true" style={{ maxWidth: 900, width: '90vw' }}>
        <div className="panel-header">
          <h3 style={{ fontSize: '0.95rem' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{db}.</span>{table}
            <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.8rem' }}> — Preview (5 rows)</span>
          </h3>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>
        <div className="panel-body" style={{ padding: 0, overflow: 'auto', maxHeight: '60vh' }}>
          {loading && <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}
          {error && <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--red)' }}>❌ {error}</div>}
          {data && data.rows.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Table is empty</div>}
          {data && data.rows.length > 0 && (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ background: 'var(--gray-50)', position: 'sticky', top: 0 }}>
                  {data.columns.map(col => (
                    <th key={col} style={{ padding: '0.5rem 0.6rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.03em', borderBottom: '2px solid var(--border)', whiteSpace: 'nowrap' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    {data.columns.map(col => {
                      const val = row[col]
                      const display = val === null ? 'NULL' : String(val).length > 80 ? String(val).slice(0, 80) + '…' : String(val)
                      return (
                        <td key={col} style={{ padding: '0.4rem 0.6rem', fontFamily: 'monospace', fontSize: '0.75rem', color: val === null ? 'var(--text-muted)' : 'var(--text)', whiteSpace: 'nowrap', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {display}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

// ── Database Detail (Tables & Views) ──────────────────────────────────────────
function DatabaseDetail({ db, onClose }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    async function load() {
      try {
        const res = await authFetch(`${API}/databases/${db}/tables`)
        if (res.ok) setItems(await res.json())
      } catch {}
      setLoading(false)
    }
    load()
  }, [db])

  const tables = items.filter(t => t.type === 'BASE TABLE')
  const views = items.filter(t => t.type === 'VIEW')

  return (
    <tr>
      <td colSpan={6} style={{ padding: 0, background: 'var(--gray-50)', borderTop: '2px solid var(--blue)' }}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.95rem' }}>
              <span style={{ color: 'var(--blue)' }}>{db}</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> — {tables.length} tables, {views.length} views</span>
            </h4>
            <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={onClose}>Close</button>
          </div>

          {loading && <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0' }}>Loading...</div>}

          {!loading && (
            <div style={{ display: 'grid', gridTemplateColumns: views.length > 0 ? '1fr 1fr' : '1fr', gap: '1rem' }}>
              {/* Tables Section */}
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>📋 Tables ({tables.length})</div>
                <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--gray-50)' }}>
                        <th style={{ padding: '0.4rem 0.6rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.65rem', textTransform: 'uppercase' }}>Table</th>
                        <th style={{ padding: '0.4rem 0.6rem', textAlign: 'right', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.65rem', textTransform: 'uppercase' }}>Rows</th>
                        <th style={{ padding: '0.4rem 0.6rem', textAlign: 'right', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.65rem', textTransform: 'uppercase' }}>Size</th>
                        <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.65rem', textTransform: 'uppercase' }}>Preview</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tables.map(t => (
                        <tr key={t.name} style={{ borderTop: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.4rem 0.6rem', fontFamily: 'monospace', fontSize: '0.78rem' }}>{t.name}</td>
                          <td style={{ padding: '0.4rem 0.6rem', textAlign: 'right', color: 'var(--text-muted)' }}>{t.row_count?.toLocaleString() ?? '—'}</td>
                          <td style={{ padding: '0.4rem 0.6rem', textAlign: 'right', color: 'var(--text-muted)' }}>{t.size_kb ? `${t.size_kb} KB` : '—'}</td>
                          <td style={{ padding: '0.4rem 0.6rem', textAlign: 'center' }}>
                            <button className="row-hover-btn" style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem' }} onClick={() => setPreview(t.name)}>👁 View</button>
                          </td>
                        </tr>
                      ))}
                      {tables.length === 0 && (
                        <tr><td colSpan={4} style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)' }}>No tables</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Views Section */}
              {views.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>👁 Views ({views.length})</div>
                  <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                      <thead>
                        <tr style={{ background: 'var(--gray-50)' }}>
                          <th style={{ padding: '0.4rem 0.6rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.65rem', textTransform: 'uppercase' }}>View</th>
                          <th style={{ padding: '0.4rem 0.6rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.65rem', textTransform: 'uppercase' }}>Preview</th>
                        </tr>
                      </thead>
                      <tbody>
                        {views.map(v => (
                          <tr key={v.name} style={{ borderTop: '1px solid var(--border)' }}>
                            <td style={{ padding: '0.4rem 0.6rem', fontFamily: 'monospace', fontSize: '0.78rem' }}>{v.name}</td>
                            <td style={{ padding: '0.4rem 0.6rem', textAlign: 'center' }}>
                              <button className="row-hover-btn" style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem' }} onClick={() => setPreview(v.name)}>👁 View</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        {preview && <PreviewModal db={db} table={preview} onClose={() => setPreview(null)} />}
      </td>
    </tr>
  )
}

// ── Monitoring view (merged from the former Terminal "Database Monitor") ──────
// Connection pools, DB sizes, and slow/long-running queries from /terminal/database/*.
function MonitoringView() {
  const [poolStats, setPoolStats] = useState([])
  const [dbStatus, setDbStatus] = useState(null)
  const [sizes, setSizes] = useState([])
  const [slowQueries, setSlowQueries] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    try {
      const [m, s, z, q] = await Promise.all([
        authFetch(`${API}/terminal/database/metrics`).then(r => r.json()).catch(() => ({})),
        authFetch(`${API}/terminal/database/status`).then(r => r.json()).catch(() => ({})),
        authFetch(`${API}/terminal/database/sizes`).then(r => r.json()).catch(() => ({})),
        authFetch(`${API}/terminal/database/slow-queries`).then(r => r.json()).catch(() => ({})),
      ])
      if (m.ok) setPoolStats(m.poolStats || [])
      if (s.ok) setDbStatus(s)
      if (z.ok) setSizes(z.sizes || [])
      if (q.ok) setSlowQueries(q.slowQueries || [])
    } catch (err) { console.error('DB monitoring fetch failed:', err) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    fetchAll()
    const t = setInterval(fetchAll, 30000)
    return () => clearInterval(t)
  }, [fetchAll])

  const recordSnapshot = async () => {
    try { await authFetch(`${API}/terminal/database/metrics/record`, { method: 'POST' }); fetchAll() }
    catch (err) { console.error('snapshot failed:', err) }
  }

  if (loading) return <div style={{ padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading database metrics…</div>

  const totalSize = sizes.reduce((s, db) => s + parseFloat(db.size_mb || 0), 0)

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--sp-3)' }}>
        <button className="btn-save" onClick={recordSnapshot}>📸 Record Snapshot</button>
      </div>

      {/* Connection pools */}
      <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.9rem' }}>Connection Pool Status</h4>
      <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)', marginBottom: 'var(--sp-4)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>Database</th>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>Active</th>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>Idle</th>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>Queued</th>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>Limit</th>
              <th style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>Health</th>
            </tr>
          </thead>
          <tbody>
            {poolStats.map(pool => {
              const usage = pool.limit ? pool.active / pool.limit : 0
              return (
                <tr key={pool.database} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>{pool.database.replace('tex7275_', '')}</td>
                  <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>{pool.active}</td>
                  <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>{pool.idle}</td>
                  <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center', color: pool.queued > 0 ? 'var(--orange)' : 'inherit' }}>{pool.queued}</td>
                  <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>{pool.limit}</td>
                  <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>
                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: usage > 0.9 ? 'var(--red)' : usage > 0.7 ? 'var(--orange)' : 'var(--green)' }} />
                  </td>
                </tr>
              )
            })}
            {poolStats.length === 0 && <tr><td colSpan={6} style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)' }}>No pool data</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Sizes */}
      {sizes.length > 0 && (
        <>
          <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.9rem' }}>Database Sizes</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem', marginBottom: 'var(--sp-4)' }}>
            {sizes.map(db => (
              <div key={db.database_name} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: '0.25rem' }}>{db.database_name.replace('tex7275_', '')}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span>{db.size_mb} MB</span><span>{db.table_count} tables</span>
                </div>
                <div style={{ marginTop: '0.5rem', height: 4, background: 'var(--gray-100)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min(100, (parseFloat(db.size_mb) / Math.max(1, totalSize)) * 100)}%`, background: 'var(--blue)' }} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Slow queries */}
      {slowQueries.length > 0 && (
        <>
          <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.9rem', color: 'var(--orange)' }}>⚠️ Slow / Long-Running Queries ({slowQueries.length})</h4>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            {slowQueries.map((q, i) => (
              <div key={i} style={{ padding: '0.6rem 0.75rem', borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                  <span><strong>{q.user}@{q.host}</strong> on {q.database || 'N/A'}</span>
                  <span style={{ color: q.time > 10 ? 'var(--red)' : 'var(--orange)', fontWeight: 600 }}>{q.time}s</span>
                </div>
                {q.query && <div style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: 'var(--text-muted)', wordBreak: 'break-all', maxHeight: 60, overflow: 'hidden' }}>{q.query.slice(0, 200)}{q.query.length > 200 ? '…' : ''}</div>}
              </div>
            ))}
          </div>
        </>
      )}
      {dbStatus?.status && (
        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 'var(--sp-3)' }}>
          Server: {parseInt(dbStatus.status.Threads_connected || 0)} threads connected · {parseInt(dbStatus.status.Slow_queries || 0)} slow queries (since server start) · auto-refreshes every 30s.
        </p>
      )}
    </>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function DatabaseManager() {
  const [tab, setTab] = useState('monitoring') // monitoring | browse
  const [databases, setDatabases] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedDb, setExpandedDb] = useState(null)
  const [health, setHealth] = useState(null)
  const [search, setSearch] = useState('')
  const [siteFilter, setSiteFilter] = useState('')

  const loadDatabases = useCallback(async () => {
    setLoading(true)
    try {
      const [dbRes, healthRes] = await Promise.all([
        authFetch(`${API}/databases`).then(r => r.ok ? r.json() : []),
        authFetch(`${API}/health`).then(r => r.ok ? r.json() : null).catch(() => null),
      ])
      setDatabases(Array.isArray(dbRes) ? dbRes : [])
      setHealth(healthRes)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { loadDatabases() }, [loadDatabases])

  const totalSize = databases.reduce((s, d) => s + (parseFloat(d.size_mb) || 0), 0)
  const totalTables = databases.reduce((s, d) => s + (d.table_count || 0), 0)
  const errorCount = databases.filter(d => d.status === 'error').length
  const allSites = [...new Set(Object.values(DB_SITE_MAP).flat())]

  const filtered = databases.filter(d => {
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false
    if (siteFilter) {
      const sites = DB_SITE_MAP[d.name] || []
      if (!sites.includes(siteFilter)) return false
    }
    return true
  })

  const tabStyle = id => ({ padding: '0.4rem 1rem', borderRadius: 6, cursor: 'pointer', fontSize: '0.85rem',
    border: `1px solid ${tab === id ? 'var(--blue)' : 'var(--border)'}`,
    background: tab === id ? 'var(--blue)' : 'var(--card)', color: tab === id ? 'white' : 'var(--text)', fontWeight: tab === id ? 700 : 500 })

  return (
    <div className="opp-section">
      <div className="opp-header" style={{ marginBottom: 'var(--sp-3)' }}>
        <h3>🗄️ Databases</h3>
        <button className="btn-save" onClick={loadDatabases} disabled={loading}>{loading ? 'Loading...' : 'Refresh'}</button>
      </div>

      {/* Combined KPI strip */}
      <div className="kpi-grid" style={{ marginBottom: 'var(--sp-4)' }}>
        <div className="kpi-card"><div className="kpi-label">Databases</div><div className="kpi-value">{databases.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Tables</div><div className="kpi-value">{totalTables}</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Size</div><div className="kpi-value">{formatSize(totalSize)}</div></div>
        {health && <div className="kpi-card"><div className="kpi-label">Active Connections</div><div className="kpi-value">{health.totalActive} / {health.totalLimit}</div></div>}
        {errorCount > 0 && <div className="kpi-card"><div className="kpi-label">Errors</div><div className="kpi-value" style={{ color: 'var(--red)' }}>{errorCount}</div></div>}
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: 'var(--sp-4)' }}>
        <button onClick={() => setTab('monitoring')} style={tabStyle('monitoring')}>📊 Monitoring</button>
        <button onClick={() => setTab('browse')} style={tabStyle('browse')}>🔎 Browse</button>
      </div>

      {tab === 'monitoring' && <MonitoringView />}

      {tab === 'browse' && (<>
      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: 'var(--sp-3)', flexWrap: 'wrap' }}>
        <input
          placeholder="Search databases..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.85rem', minWidth: 200 }}
        />
        <select className="opp-filter" value={siteFilter} onChange={e => setSiteFilter(e.target.value)}>
          <option value="">All Sites</option>
          {allSites.map(s => <option key={s}>{s}</option>)}
        </select>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
          Showing {filtered.length} of {databases.length}
        </span>
      </div>

      {/* Database Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Database</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sites</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tables</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Views</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Size</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(db => {
              const sites = DB_SITE_MAP[db.name] || []
              const isExpanded = expandedDb === db.name
              return [
                <tr
                  key={db.name}
                  onClick={() => setExpandedDb(isExpanded ? null : db.name)}
                  style={{ borderBottom: '1px solid var(--border)', background: isExpanded ? 'var(--gray-50)' : 'var(--card)', cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = 'var(--gray-50)' }}
                  onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = 'var(--card)' }}
                >
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', transition: 'transform 0.2s', transform: isExpanded ? 'rotate(90deg)' : 'none' }}>▶</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem' }}>{db.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                      {sites.length > 0 ? sites.map(s => <SiteBadge key={s} name={s} />) : <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>—</span>}
                    </div>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>{db.table_count}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>{db.view_count || '—'}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatSize(db.size_mb)}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                    <span className="badge" style={{ background: db.status === 'connected' ? 'rgba(3,194,82,0.1)' : 'rgba(229,62,62,0.1)', color: db.status === 'connected' ? 'var(--green)' : 'var(--red)' }}>
                      {db.status === 'connected' ? '✓ Connected' : '✗ Error'}
                    </span>
                  </td>
                </tr>,
                isExpanded && <DatabaseDetail key={`${db.name}-detail`} db={db.name} onClose={() => setExpandedDb(null)} />,
              ]
            })}
            {filtered.length === 0 && !loading && (
              <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No databases found</td></tr>
            )}
          </tbody>
        </table>
      </div>
      </>)}
    </div>
  )
}
