import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalControl() {
  const { activeSite } = useSite()
  const [terminals, setTerminals] = useState([])
  const [operations, setOperations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionInProgress, setActionInProgress] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)

  const fetchTerminals = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const [instancesRes, opsRes] = await Promise.all([
        authFetch(`${API_BASE}/api/terminal/instances?siteId=${siteId}`),
        authFetch(`${API_BASE}/api/terminal/operations?siteId=${siteId}&limit=10`),
      ])
      const [instancesJson, opsJson] = await Promise.all([instancesRes.json(), opsRes.json()])
      if (instancesJson.ok) setTerminals(instancesJson.instances)
      if (opsJson.ok) setOperations(opsJson.operations)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [activeSite])

  useEffect(() => { fetchTerminals() }, [fetchTerminals])

  const handleAction = async (terminalId, action) => {
    setConfirmAction(null)
    setActionInProgress(`${terminalId}-${action}`)
    try {
      const res = await authFetch(`${API_BASE}/api/terminal/instances/${terminalId}/action`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      })
      const data = await res.json()
      if (data.ok) {
        setTerminals(prev => prev.map(t =>
          t.id === terminalId ? { ...t, status: data.status, last_restart: new Date().toISOString() } : t
        ))
      } else {
        setError(data.error || `Failed to ${action}`)
      }
    } catch (err) {
      setError(`Failed to ${action} terminal: ${err.message}`)
    } finally {
      setActionInProgress(null)
    }
  }

  const handleBulkAction = async (action) => {
    setConfirmAction(null)
    setActionInProgress(`bulk-${action}`)
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/instances/bulk-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, siteId })
      })
      const data = await res.json()
      if (data.ok) {
        fetchTerminals()
      } else {
        setError(data.error || 'Bulk action failed')
      }
    } catch (err) {
      setError(`Failed: ${err.message}`)
    } finally {
      setActionInProgress(null)
    }
  }

  const handleRollingRestart = async () => {
    setConfirmAction(null)
    setActionInProgress('rolling-restart')
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/instances/rolling-restart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId })
      })
      const data = await res.json()
      if (data.ok) {
        fetchTerminals()
      }
    } catch (err) {
      setError(`Rolling restart failed: ${err.message}`)
    } finally {
      setActionInProgress(null)
    }
  }

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>🎮 Terminal Control</h1></div>
        <div className="terminal-loading">Loading terminals...</div>
      </div>
    )
  }

  const runningCount = terminals.filter(t => t.status === 'running').length
  const stoppedCount = terminals.filter(t => t.status === 'stopped').length

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>🎮 Terminal Control</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {activeSite ? `Manage ${activeSite.name} terminals` : 'Manage terminal lifecycle - start, stop, and restart operations'}
          </p>
        </div>
        <div className="terminal-header-actions">
          <button onClick={() => setConfirmAction('rolling-restart')} disabled={!!actionInProgress}
            style={{ padding: '0.5rem 1rem', background: '#6366f1', color: 'white', border: 'none', borderRadius: '6px', cursor: actionInProgress ? 'not-allowed' : 'pointer', fontSize: '0.875rem', fontWeight: 500, opacity: actionInProgress ? 0.5 : 1 }}>
            🔄 Rolling Restart
          </button>
          <button onClick={() => setConfirmAction('bulk-start')} disabled={!!actionInProgress}
            style={{ padding: '0.5rem 1rem', background: '#22c55e', color: 'white', border: 'none', borderRadius: '6px', cursor: actionInProgress ? 'not-allowed' : 'pointer', fontSize: '0.875rem', fontWeight: 500, opacity: actionInProgress ? 0.5 : 1 }}>
            ▶️ Start All
          </button>
          <button onClick={() => setConfirmAction('bulk-stop')} disabled={!!actionInProgress}
            style={{ padding: '0.5rem 1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: actionInProgress ? 'not-allowed' : 'pointer', fontSize: '0.875rem', fontWeight: 500, opacity: actionInProgress ? 0.5 : 1 }}>
            ⏹️ Stop All
          </button>
        </div>
      </div>

      {error && <div className="terminal-error">Error: {error}</div>}

      {/* Status Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#22c55e' }}>{runningCount}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Running</div>
        </div>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#ef4444' }}>{stoppedCount}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Stopped</div>
        </div>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#6366f1' }}>{terminals.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Total</div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: 'var(--radius)', padding: '2rem', maxWidth: '400px', boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)' }}>
            <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem', fontWeight: 600 }}>Confirm Action</h2>
            <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-muted)' }}>
              {confirmAction === 'bulk-start' ? 'Start all terminals? This will bring all terminals online.' :
               confirmAction === 'bulk-stop' ? 'Stop all terminals? This will take all terminals offline.' :
               confirmAction === 'rolling-restart' ? 'Perform a rolling restart? Terminals will be restarted one at a time to maintain availability.' :
               'Are you sure?'}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirmAction(null)}
                style={{ padding: '0.5rem 1rem', border: '1px solid var(--border)', background: 'white', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
                Cancel
              </button>
              <button
                onClick={() => {
                  if (confirmAction === 'bulk-start') handleBulkAction('start')
                  else if (confirmAction === 'bulk-stop') handleBulkAction('stop')
                  else if (confirmAction === 'rolling-restart') handleRollingRestart()
                }}
                style={{ padding: '0.5rem 1rem', background: confirmAction === 'bulk-stop' ? '#ef4444' : '#22c55e', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terminal Controls */}
      <div className="terminal-control">
        {terminals.map((terminal) => (
          <div key={terminal.id} className="terminal-control-panel">
            <div className="terminal-control-header">
              <h3 className="terminal-control-title">{terminal.name}</h3>
              <span className="terminal-control-status" style={{
                background: terminal.status === 'running' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                color: terminal.status === 'running' ? '#22c55e' : '#6b7280',
              }}>
                {terminal.status === 'running' ? '🟢 Running' : terminal.status === 'restarting' ? '🟡 Restarting' : '🔴 Stopped'}
              </span>
            </div>

            <div style={{ marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              {terminal.command && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <strong>Command:</strong>
                  <div style={{ background: '#f1f5f9', padding: '0.5rem', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.8rem', marginTop: '0.25rem', wordBreak: 'break-all' }}>
                    {terminal.command}
                  </div>
                </div>
              )}
              {terminal.folder && (
                <div>
                  <strong>Folder:</strong>
                  <div style={{ background: '#f1f5f9', padding: '0.5rem', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.8rem', marginTop: '0.25rem', wordBreak: 'break-all' }}>
                    {terminal.folder}
                  </div>
                </div>
              )}
              {terminal.last_restart && (
                <div style={{ marginTop: '0.5rem' }}>Last Restart: {new Date(terminal.last_restart).toLocaleString()}</div>
              )}
              {terminal.port && <div style={{ marginTop: '0.25rem' }}>Port: {terminal.port}</div>}
            </div>

            <div className="terminal-control-actions">
              <button onClick={() => handleAction(terminal.id, 'start')}
                disabled={actionInProgress === `${terminal.id}-start` || terminal.status === 'running'}
                className="terminal-action-btn primary"
                style={{ opacity: (actionInProgress === `${terminal.id}-start` || terminal.status === 'running') ? 0.5 : 1, cursor: (actionInProgress === `${terminal.id}-start` || terminal.status === 'running') ? 'not-allowed' : 'pointer' }}>
                {actionInProgress === `${terminal.id}-start` ? '... Starting' : '▶️ Start'}
              </button>
              <button onClick={() => handleAction(terminal.id, 'stop')}
                disabled={actionInProgress === `${terminal.id}-stop` || terminal.status === 'stopped'}
                className="terminal-action-btn danger"
                style={{ opacity: (actionInProgress === `${terminal.id}-stop` || terminal.status === 'stopped') ? 0.5 : 1, cursor: (actionInProgress === `${terminal.id}-stop` || terminal.status === 'stopped') ? 'not-allowed' : 'pointer' }}>
                {actionInProgress === `${terminal.id}-stop` ? '... Stopping' : '⏹️ Stop'}
              </button>
              <button onClick={() => handleAction(terminal.id, 'restart')}
                disabled={!!actionInProgress}
                className="terminal-action-btn"
                style={{ opacity: actionInProgress ? 0.5 : 1, cursor: actionInProgress ? 'not-allowed' : 'pointer' }}>
                {actionInProgress === `${terminal.id}-restart` ? '... Restarting' : '🔄 Restart'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {terminals.length === 0 && (
        <div className="terminal-empty">
          <div className="terminal-empty-icon">📭</div>
          <p>No terminals registered for this site. Add terminals using the API.</p>
        </div>
      )}

      {/* Recent Operations */}
      {operations.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600 }}>Recent Operations</h3>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            {operations.slice(0, 5).map(op => (
              <div key={op.id} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                <div>
                  <strong>{op.terminal_name || `Terminal #${op.terminal_id}`}</strong> - {op.action}
                  <span style={{ marginLeft: '0.5rem', color: op.status === 'completed' ? '#22c55e' : op.status === 'failed' ? '#ef4444' : '#f59e0b', fontSize: '0.75rem' }}>
                    [{op.status}]
                  </span>
                </div>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {new Date(op.started_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
