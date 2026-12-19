import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalBackup() {
  const { activeSite } = useSite()
  const [backups, setBackups] = useState([])
  const [schedule, setSchedule] = useState(null)
  const [loading, setLoading] = useState(true)
  const [startingBackup, setStartingBackup] = useState(false)

  const fetchBackups = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const [backupsRes, scheduleRes] = await Promise.all([
        authFetch(`${API_BASE}/api/terminal/backups?siteId=${siteId}`),
        authFetch(`${API_BASE}/api/terminal/backups/schedule?siteId=${siteId}`),
      ])
      const [backupsJson, scheduleJson] = await Promise.all([
        backupsRes.json(), scheduleRes.json()
      ])
      if (backupsJson.ok) setBackups(backupsJson.backups)
      if (scheduleJson.ok) setSchedule(scheduleJson)
    } catch (err) {
      console.error('Error fetching backups:', err)
    } finally {
      setLoading(false)
    }
  }, [activeSite])

  useEffect(() => { fetchBackups() }, [fetchBackups])

  const startBackup = async (type) => {
    setStartingBackup(true)
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/backups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, siteId, databases: 'all' })
      })
      const data = await res.json()
      if (data.ok) {
        setTimeout(fetchBackups, 3000) // Refresh after a bit to show completed
      }
    } catch (err) {
      console.error('Error starting backup:', err)
    } finally {
      setStartingBackup(false)
    }
  }

  const verifyBackup = async (id) => {
    try {
      await authFetch(`${API_BASE}/api/terminal/backups/${id}/verify`, { method: 'POST' })
      fetchBackups()
    } catch (err) {
      console.error('Error verifying backup:', err)
    }
  }

  const restoreBackup = async (id) => {
    if (!confirm('Are you sure you want to restore from this backup? This is a major operation.')) return
    try {
      const res = await authFetch(`${API_BASE}/api/terminal/backups/${id}/restore`, { method: 'POST' })
      const data = await res.json()
      if (data.ok) alert(`Restore initiated from: ${data.backup}`)
    } catch (err) {
      console.error('Error restoring backup:', err)
    }
  }

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B'
    const gb = bytes / 1073741824
    if (gb >= 1) return `${gb.toFixed(1)} GB`
    const mb = bytes / 1048576
    return `${mb.toFixed(1)} MB`
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#22c55e'
      case 'verified': return '#6366f1'
      case 'running': return '#f59e0b'
      case 'failed': return '#ef4444'
      default: return '#94a3b8'
    }
  }

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>💾 Backup Status</h1></div>
        <div className="terminal-loading">Loading backup data...</div>
      </div>
    )
  }

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>💾 Backup Status</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            View backup history, run backups, and manage disaster recovery
          </p>
        </div>
        <div className="terminal-header-actions">
          <button
            onClick={() => startBackup('incremental')}
            disabled={startingBackup}
            style={{
              padding: '0.5rem 1rem', background: '#6366f1', color: 'white',
              border: 'none', borderRadius: '6px', cursor: startingBackup ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem', fontWeight: 500, opacity: startingBackup ? 0.6 : 1
            }}
          >
            ⚡ Incremental
          </button>
          <button
            onClick={() => startBackup('full')}
            disabled={startingBackup}
            style={{
              padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white',
              border: 'none', borderRadius: '6px', cursor: startingBackup ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem', fontWeight: 500, opacity: startingBackup ? 0.6 : 1
            }}
          >
            💾 Full Backup
          </button>
        </div>
      </div>

      {/* Schedule Info */}
      {schedule && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#22c55e' }}>{schedule.totalBackups}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Backups</div>
          </div>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#6366f1' }}>{schedule.totalSizeGB} GB</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Size</div>
          </div>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0ea5e9' }}>{schedule.retentionDays}d</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Retention</div>
          </div>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#8b5cf6' }}>{schedule.schedule?.full || 'daily'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Schedule</div>
          </div>
        </div>
      )}

      {/* Backup List */}
      <div className="terminal-backup">
        <div className="terminal-backup-status">
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600 }}>
            Backup History
          </h3>
          {backups.length > 0 ? backups.map((backup) => (
            <div key={backup.id} className="terminal-backup-item">
              <div className="terminal-backup-info">
                <h4 className="terminal-backup-name">{backup.name}</h4>
                <p className="terminal-backup-details">
                  {new Date(backup.started_at).toLocaleString()} | {formatBytes(backup.size_bytes)} | {backup.type}
                  <span style={{ marginLeft: '0.5rem', color: getStatusColor(backup.status), fontWeight: 500 }}>
                    [{backup.status}]
                  </span>
                  {backup.encryption_enabled ? ' 🔒' : ''}
                </p>
              </div>
              <div className="terminal-backup-actions">
                {backup.status === 'completed' && (
                  <button className="terminal-backup-btn" onClick={() => verifyBackup(backup.id)}>
                    ✓ Verify
                  </button>
                )}
                {(backup.status === 'completed' || backup.status === 'verified') && (
                  <button className="terminal-backup-btn" onClick={() => restoreBackup(backup.id)}>
                    📥 Restore
                  </button>
                )}
              </div>
            </div>
          )) : (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
              No backups found. Start one above.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
