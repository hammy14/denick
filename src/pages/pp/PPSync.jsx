import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'

const SB_API = 'http://localhost:5002/api/football-data'

export default function PPSync() {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState({})
  const showToast = useToast()

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch(`${SB_API}/scheduler`)
      if (res.ok) setStatus(await res.json())
      else setStatus(null)
    } catch {
      setStatus(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadStatus() }, [loadStatus])

  async function triggerSync(job) {
    setSyncing(s => ({ ...s, [job]: true }))
    try {
      const res = await fetch(`${SB_API}/sync/${job}`, { method: 'POST' })
      if (res.ok) {
        showToast(`${job} sync triggered`, 'success')
        setTimeout(loadStatus, 2000)
      } else {
        const d = await res.json()
        showToast(d.error || 'Sync failed', 'error')
      }
    } catch (err) {
      showToast('Cannot reach Soccer Beacon backend', 'error')
    } finally {
      setSyncing(s => ({ ...s, [job]: false }))
    }
  }

  async function togglePolling(action) {
    try {
      await fetch(`${SB_API}/polling/${action}`, { method: 'POST' })
      showToast(`Live polling ${action}ed`, 'success')
      setTimeout(loadStatus, 1000)
    } catch {
      showToast('Cannot reach Soccer Beacon backend', 'error')
    }
  }

  if (loading) return <div className="opp-section"><p>Loading sync status...</p></div>

  if (!status) {
    return (
      <div className="opp-section">
        <div className="opp-header"><h3>📡 API Sync</h3></div>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>⚠️ Cannot connect to Soccer Beacon backend</p>
          <p>Make sure the backend is running at <code>localhost:5001</code></p>
          <button className="btn-save" style={{ marginTop: '1rem' }} onClick={loadStatus}>Retry</button>
        </div>
      </div>
    )
  }

  const jobs = status.jobs || {}
  const livePolling = status.livePolling || {}

  const JOB_INFO = {
    fixtures: { label: 'Fixtures', icon: '📅', desc: 'Import upcoming & recent matches' },
    standings: { label: 'Standings', icon: '📊', desc: 'Update league tables' },
    teams: { label: 'Teams', icon: '👕', desc: 'Sync team rosters' },
    liveCheck: { label: 'Live Check', icon: '⚡', desc: 'Check for live matches' },
    finished: { label: 'Finished', icon: '✅', desc: 'Update final scores' },
  }

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📡 API Sync — football-data.org</h3>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <span className="badge" style={{ background: status.enabled ? '#dcfce7' : '#fee2e2', color: status.enabled ? '#16a34a' : '#dc2626' }}>
            {status.enabled ? '● Scheduler Active' : '○ Scheduler Off'}
          </span>
        </div>
      </div>

      {/* Live Polling Status */}
      <div style={{ background: 'var(--gray-50)', borderRadius: 8, padding: '1rem', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong>⚡ Live Score Polling</strong>
            <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: livePolling.isPolling ? '#16a34a' : '#888' }}>
              {livePolling.isPolling ? '● Active (every 60s)' : '○ Inactive'}
            </span>
            {livePolling.lastPoll?.timestamp && (
              <span style={{ marginLeft: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Last: {new Date(livePolling.lastPoll.timestamp).toLocaleTimeString()} — {livePolling.lastPoll.liveMatches} live
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn-save" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }} onClick={() => togglePolling('start')} disabled={livePolling.isPolling}>Start</button>
            <button className="btn-cancel" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }} onClick={() => togglePolling('stop')} disabled={!livePolling.isPolling}>Stop</button>
          </div>
        </div>
      </div>

      {/* Job Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {Object.entries(JOB_INFO).map(([key, info]) => {
          const job = jobs[key] || {}
          return (
            <div key={key} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <div>
                  <span style={{ fontSize: '1.1rem' }}>{info.icon}</span>
                  <strong style={{ marginLeft: '0.4rem' }}>{info.label}</strong>
                </div>
                {job.running && <span className="badge" style={{ background: '#dbeafe', color: '#2563eb', fontSize: '0.65rem' }}>Running...</span>}
                {job.error && <span className="badge" style={{ background: '#fee2e2', color: '#dc2626', fontSize: '0.65rem' }}>Error</span>}
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>{info.desc}</p>
              {job.lastRun && (
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Last run: {new Date(job.lastRun).toLocaleString()}
                </p>
              )}
              {job.lastResult && (
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Result: {JSON.stringify(job.lastResult).slice(0, 80)}...
                </p>
              )}
              {job.error && (
                <p style={{ fontSize: '0.72rem', color: '#dc2626', marginTop: '0.25rem' }}>{job.error}</p>
              )}
              <button
                className="btn-save"
                style={{ marginTop: '0.75rem', fontSize: '0.75rem', padding: '0.3rem 0.75rem', width: '100%' }}
                onClick={() => triggerSync(key)}
                disabled={syncing[key] || job.running}
              >
                {syncing[key] ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Refresh */}
      <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
        <button className="btn-cancel" onClick={loadStatus} style={{ fontSize: '0.8rem' }}>↻ Refresh Status</button>
      </div>
    </div>
  )
}
