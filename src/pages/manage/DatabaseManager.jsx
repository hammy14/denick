import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'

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

// ── Main Component ────────────────────────────────────────────────────────────
export default function DatabaseManager() {
  const [databases, setDatabases] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedDb, setExpandedDb] = useState(null)
  const [health, setHealth] = useState(null)
  const [search, setSearch] = useState('')
  const [siteFilter, setSiteFilter] = useState('')
  const showToast = useToast()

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
  const totalViews = databases.reduce((s, d) => s + (d.view_count || 0), 0)
  const errorCount = databases.filter(d => d.status === 'error').length

  // Get unique sites for filter
  const allSites = [...new Set(Object.values(DB_SITE_MAP).flat())]

  const filtered = databases.filter(d => {
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false
    if (siteFilter) {
      const sites = DB_SITE_MAP[d.name] || []
      if (!sites.includes(siteFilter)) return false
    }
    return true
  })

  return (
    <div className="opp-section">
      {/* KPIs */}
      <div className="opp-header" style={{ marginBottom: 'var(--sp-3)' }}>
        <h3>🗄️ Database Manager</h3>
        <button className="btn-save" onClick={loadDatabases} disabled={loading}>{loading ? 'Loading...' : 'Refresh'}</button>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 'var(--sp-4)' }}>
        <div className="kpi-card">
          <div className="kpi-label">Databases</div>
          <div className="kpi-value">{databases.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Tables</div>
          <div className="kpi-value">{totalTables}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Views</div>
          <div className="kpi-value">{totalViews}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Size</div>
          <div className="kpi-value">{formatSize(totalSize)}</div>
        </div>
        {health && (
          <div className="kpi-card">
            <div className="kpi-label">Active Connections</div>
            <div className="kpi-value">{health.totalActive} / {health.totalLimit}</div>
          </div>
        )}
        {errorCount > 0 && (
          <div className="kpi-card">
            <div className="kpi-label">Errors</div>
            <div className="kpi-value" style={{ color: 'var(--red)' }}>{errorCount}</div>
          </div>
        )}
      </div>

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
    </div>
  )
}
