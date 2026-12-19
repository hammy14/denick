import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalLogs() {
  const { activeSite } = useSite()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [logLevel, setLogLevel] = useState('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [stats, setStats] = useState(null)
  const [exporting, setExporting] = useState(false)
  const limit = 50

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const params = new URLSearchParams({ siteId, page, limit })
      if (logLevel !== 'all') params.set('level', logLevel)
      if (searchTerm) params.set('search', searchTerm)

      const res = await authFetch(`${API_BASE}/api/terminal/logs?${params}`)
      const data = await res.json()
      if (data.ok) {
        setLogs(data.logs)
        setTotal(data.total)
      }
    } catch (err) {
      console.error('Error fetching logs:', err)
    } finally {
      setLoading(false)
    }
  }, [activeSite, page, logLevel, searchTerm])

  const fetchStats = useCallback(async () => {
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/logs/stats?siteId=${siteId}`)
      const data = await res.json()
      if (data.ok) setStats(data)
    } catch (err) {
      console.error('Error fetching log stats:', err)
    }
  }, [activeSite])

  useEffect(() => {
    fetchLogs()
    fetchStats()
  }, [fetchLogs, fetchStats])

  const handleExport = async () => {
    setExporting(true)
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/logs/export?siteId=${siteId}&days=7`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `logs-site${siteId}-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Error exporting logs:', err)
    } finally {
      setExporting(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    fetchLogs()
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>📋 System Logs</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            View and search system logs from all terminals ({total} total entries)
          </p>
        </div>
        <div className="terminal-header-actions">
          <button
            onClick={handleExport}
            disabled={exporting}
            style={{
              padding: '0.5rem 1rem',
              background: 'var(--blue)',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: exporting ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem',
              fontWeight: 500,
              opacity: exporting ? 0.6 : 1,
            }}
          >
            {exporting ? '...' : '📥 Export'}
          </button>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          {stats.levelCounts.map(lc => (
            <div key={lc.level} style={{
              padding: '0.5rem 1rem',
              background: lc.level === 'error' ? 'rgba(239,68,68,0.1)' : lc.level === 'warning' ? 'rgba(234,179,8,0.1)' : 'rgba(59,130,246,0.1)',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 500,
              color: lc.level === 'error' ? '#ef4444' : lc.level === 'warning' ? '#d97706' : '#3b82f6',
            }}>
              {lc.level.toUpperCase()}: {lc.count}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSearch} className="terminal-logs-filter">
        <input
          type="text"
          placeholder="Search logs..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select value={logLevel} onChange={(e) => { setLogLevel(e.target.value); setPage(1) }}>
          <option value="all">All Levels</option>
          <option value="error">Error</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
          <option value="debug">Debug</option>
        </select>
        <button type="submit" style={{
          padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white',
          border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem'
        }}>Search</button>
      </form>

      {loading ? (
        <div className="terminal-loading">Loading logs...</div>
      ) : (
        <div className="terminal-log-viewer">
          {logs.length > 0 ? (
            logs.map((log) => (
              <div key={log.id} className="terminal-log-line">
                <span className="terminal-log-time">{new Date(log.created_at).toLocaleString()}</span>
                <span className={`terminal-log-level ${log.level}`}>{log.level.toUpperCase()}</span>
                {log.terminal_name && (
                  <span style={{ color: '#6366f1', fontSize: '0.75rem', marginRight: '0.5rem' }}>[{log.terminal_name}]</span>
                )}
                <span className="terminal-log-message">{log.message}</span>
              </div>
            ))
          ) : (
            <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>
              No logs found
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: '4px', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.5 : 1 }}>
            Prev
          </button>
          <span style={{ padding: '0.4rem 0.8rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Page {page} of {totalPages}
          </span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border)', borderRadius: '4px', cursor: page === totalPages ? 'not-allowed' : 'pointer', opacity: page === totalPages ? 0.5 : 1 }}>
            Next
          </button>
        </div>
      )}
    </div>
  )
}
