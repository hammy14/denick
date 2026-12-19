import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalDatabase() {
  const [poolStats, setPoolStats] = useState([])
  const [dbStatus, setDbStatus] = useState(null)
  const [sizes, setSizes] = useState([])
  const [slowQueries, setSlowQueries] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true)
      const [metricsRes, statusRes, sizesRes, slowRes] = await Promise.all([
        authFetch(`${API_BASE}/api/terminal/database/metrics`),
        authFetch(`${API_BASE}/api/terminal/database/status`),
        authFetch(`${API_BASE}/api/terminal/database/sizes`),
        authFetch(`${API_BASE}/api/terminal/database/slow-queries`),
      ])
      const [metricsJson, statusJson, sizesJson, slowJson] = await Promise.all([
        metricsRes.json(), statusRes.json(), sizesRes.json(), slowRes.json()
      ])
      if (metricsJson.ok) setPoolStats(metricsJson.poolStats)
      if (statusJson.ok) setDbStatus(statusJson)
      if (sizesJson.ok) setSizes(sizesJson.sizes)
      if (slowJson.ok) setSlowQueries(slowJson.slowQueries)
    } catch (err) {
      console.error('Error fetching database data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 30000)
    return () => clearInterval(interval)
  }, [fetchAll])

  const recordSnapshot = async () => {
    try {
      await authFetch(`${API_BASE}/api/terminal/database/metrics/record`, { method: 'POST' })
      fetchAll()
    } catch (err) {
      console.error('Error recording snapshot:', err)
    }
  }

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>🗄️ Database Monitoring</h1></div>
        <div className="terminal-loading">Loading database metrics...</div>
      </div>
    )
  }

  const totalActive = poolStats.reduce((s, p) => s + p.active, 0)
  const totalLimit = poolStats.reduce((s, p) => s + p.limit, 0)
  const totalSize = sizes.reduce((s, db) => s + parseFloat(db.size_mb || 0), 0)

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>🗄️ Database Monitoring</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Connection pools, query performance, and database health
          </p>
        </div>
        <div className="terminal-header-actions">
          <button onClick={recordSnapshot}
            style={{ padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
            📸 Record Snapshot
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6366f1' }}>{poolStats.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Databases</div>
        </div>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: totalActive > totalLimit * 0.8 ? '#ef4444' : '#22c55e' }}>{totalActive}/{totalLimit}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Connections</div>
        </div>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0ea5e9' }}>{totalSize.toFixed(0)} MB</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Size</div>
        </div>
        {dbStatus?.status && (
          <>
            <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#8b5cf6' }}>{parseInt(dbStatus.status.Threads_connected || 0)}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Threads Connected</div>
            </div>
            <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>{parseInt(dbStatus.status.Slow_queries || 0)}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Slow Queries</div>
            </div>
          </>
        )}
      </div>

      {/* Connection Pool Status */}
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600 }}>Connection Pool Status</h3>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left' }}>Database</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Active</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Idle</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Queued</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Limit</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Health</th>
              </tr>
            </thead>
            <tbody>
              {poolStats.map(pool => {
                const usage = pool.active / pool.limit
                return (
                  <tr key={pool.database} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                      {pool.database.replace('tex7275_', '')}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>{pool.active}</td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>{pool.idle}</td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center', color: pool.queued > 0 ? '#f59e0b' : 'inherit' }}>
                      {pool.queued}
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>{pool.limit}</td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%',
                        background: usage > 0.9 ? '#ef4444' : usage > 0.7 ? '#f59e0b' : '#22c55e'
                      }} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Database Sizes */}
      {sizes.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600 }}>Database Sizes</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
            {sizes.map(db => (
              <div key={db.database_name} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  {db.database_name.replace('tex7275_', '')}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span>{db.size_mb} MB</span>
                  <span>{db.table_count} tables</span>
                </div>
                <div style={{ marginTop: '0.5rem', height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min(100, (parseFloat(db.size_mb) / Math.max(1, totalSize)) * 100 * poolStats.length)}%`, background: '#6366f1', borderRadius: '2px' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Slow Queries */}
      {slowQueries.length > 0 && (
        <div>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600, color: '#f59e0b' }}>
            ⚠️ Slow/Long-Running Queries ({slowQueries.length})
          </h3>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            {slowQueries.map((q, i) => (
              <div key={i} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span><strong>{q.user}@{q.host}</strong> on {q.database || 'N/A'}</span>
                  <span style={{ color: q.time > 10 ? '#ef4444' : '#f59e0b', fontWeight: 600 }}>{q.time}s</span>
                </div>
                {q.query && (
                  <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all', maxHeight: '60px', overflow: 'hidden' }}>
                    {q.query.slice(0, 200)}{q.query.length > 200 ? '...' : ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
