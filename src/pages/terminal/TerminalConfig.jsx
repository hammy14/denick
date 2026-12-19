import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalConfig() {
  const { activeSite } = useSite()
  const [config, setConfig] = useState({
    healthCheckInterval: '30',
    alertThresholdCpu: '80',
    alertThresholdMemory: '85',
    alertThresholdDisk: '90',
    backupSchedule: 'daily',
    backupTime: '02:00',
    logRetention: '30',
    enableAutoRestart: true,
  })
  const [audit, setAudit] = useState([])
  const [drift, setDrift] = useState(null)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showAudit, setShowAudit] = useState(false)

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/config?siteId=${siteId}`)
      const data = await res.json()
      if (data.ok && Object.keys(data.config).length > 0) {
        const mapped = {}
        for (const [key, obj] of Object.entries(data.config)) {
          mapped[key] = obj.value
        }
        setConfig(prev => ({ ...prev, ...mapped }))
      }
    } catch (err) {
      console.error('Error fetching config:', err)
    } finally {
      setLoading(false)
    }
  }, [activeSite])

  const fetchAudit = useCallback(async () => {
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/config/audit?siteId=${siteId}`)
      const data = await res.json()
      if (data.ok) setAudit(data.audit)
    } catch (err) {
      console.error('Error fetching audit:', err)
    }
  }, [activeSite])

  const fetchDrift = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/terminal/config/drift`)
      const data = await res.json()
      if (data.ok) setDrift(data)
    } catch (err) {
      console.error('Error fetching drift:', err)
    }
  }, [])

  useEffect(() => {
    fetchConfig()
    fetchDrift()
  }, [fetchConfig, fetchDrift])

  useEffect(() => {
    if (showAudit) fetchAudit()
  }, [showAudit, fetchAudit])

  const handleChange = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    try {
      const siteId = activeSite?.id || 3
      const configPayload = {}
      for (const [key, value] of Object.entries(config)) {
        let type = 'string'
        if (['healthCheckInterval', 'alertThresholdCpu', 'alertThresholdMemory', 'alertThresholdDisk', 'logRetention'].includes(key)) type = 'number'
        if (key === 'enableAutoRestart') type = 'boolean'
        configPayload[key] = { value: String(value), type }
      }

      const res = await authFetch(`${API_BASE}/api/terminal/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: configPayload, siteId })
      })
      const data = await res.json()
      if (data.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch (err) {
      console.error('Error saving config:', err)
    }
  }

  const handleReset = async () => {
    if (!confirm('Reset all configuration to defaults?')) return
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/config/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId })
      })
      const data = await res.json()
      if (data.ok) {
        fetchConfig()
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch (err) {
      console.error('Error resetting config:', err)
    }
  }

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>⚙️ Configuration</h1></div>
        <div className="terminal-loading">Loading configuration...</div>
      </div>
    )
  }

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>⚙️ Configuration</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Manage terminal monitoring and operation settings. Changes are version-controlled.
          </p>
        </div>
        <div className="terminal-header-actions">
          <button onClick={() => setShowAudit(!showAudit)}
            style={{ padding: '0.5rem 1rem', border: '1px solid var(--border)', background: showAudit ? '#6366f1' : 'white', color: showAudit ? 'white' : 'inherit', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem' }}>
            📜 Audit Log
          </button>
        </div>
      </div>

      {saved && (
        <div style={{ background: 'rgba(34, 197, 94, 0.1)', border: '1px solid #22c55e', borderRadius: 'var(--radius)', padding: '1rem', marginBottom: '1rem', color: '#22c55e' }}>
          ✓ Configuration saved successfully
        </div>
      )}

      {/* Drift Warning */}
      {drift && drift.hasDrift && (
        <div style={{ background: 'rgba(234, 179, 8, 0.1)', border: '1px solid #f59e0b', borderRadius: 'var(--radius)', padding: '1rem', marginBottom: '1rem', color: '#d97706', fontSize: '0.85rem' }}>
          ⚠️ Configuration drift detected across {drift.drift.length} setting(s). Some sites have different values.
        </div>
      )}

      {/* Audit Log */}
      {showAudit && audit.length > 0 && (
        <div style={{ marginBottom: '1.5rem', background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', fontWeight: 600 }}>Recent Changes</h3>
          {audit.slice(0, 10).map(a => (
            <div key={a.id} style={{ padding: '0.4rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
              <span><strong>{a.config_key}</strong>: {a.old_value} -&gt; {a.new_value}</span>
              <span style={{ color: 'var(--text-muted)' }}>{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      <div className="terminal-config">
        <div className="terminal-config-section">
          <h3 className="terminal-config-title">Health Monitoring</h3>

          <div className="terminal-config-group">
            <label className="terminal-config-label">Health Check Interval (seconds)</label>
            <input type="number" className="terminal-config-input" value={config.healthCheckInterval}
              onChange={e => handleChange('healthCheckInterval', e.target.value)} />
            <div className="terminal-config-help">How often to check terminal health</div>
          </div>

          <div className="terminal-config-group">
            <label className="terminal-config-label">CPU Alert Threshold (%)</label>
            <input type="number" className="terminal-config-input" value={config.alertThresholdCpu}
              onChange={e => handleChange('alertThresholdCpu', e.target.value)} />
            <div className="terminal-config-help">Alert when CPU usage exceeds this percentage</div>
          </div>

          <div className="terminal-config-group">
            <label className="terminal-config-label">Memory Alert Threshold (%)</label>
            <input type="number" className="terminal-config-input" value={config.alertThresholdMemory}
              onChange={e => handleChange('alertThresholdMemory', e.target.value)} />
            <div className="terminal-config-help">Alert when memory usage exceeds this percentage</div>
          </div>

          <div className="terminal-config-group">
            <label className="terminal-config-label">Disk Alert Threshold (%)</label>
            <input type="number" className="terminal-config-input" value={config.alertThresholdDisk}
              onChange={e => handleChange('alertThresholdDisk', e.target.value)} />
            <div className="terminal-config-help">Alert when disk usage exceeds this percentage</div>
          </div>
        </div>

        <div className="terminal-config-section">
          <h3 className="terminal-config-title">Backup Settings</h3>

          <div className="terminal-config-group">
            <label className="terminal-config-label">Backup Schedule</label>
            <select className="terminal-config-input" value={config.backupSchedule}
              onChange={e => handleChange('backupSchedule', e.target.value)}>
              <option value="hourly">Hourly</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div className="terminal-config-group">
            <label className="terminal-config-label">Backup Time</label>
            <input type="time" className="terminal-config-input" value={config.backupTime}
              onChange={e => handleChange('backupTime', e.target.value)} />
            <div className="terminal-config-help">Time to run daily backups (24-hour format)</div>
          </div>

          <div className="terminal-config-group">
            <label className="terminal-config-label">Log Retention (days)</label>
            <input type="number" className="terminal-config-input" value={config.logRetention}
              onChange={e => handleChange('logRetention', e.target.value)} />
            <div className="terminal-config-help">How long to keep logs before archiving</div>
          </div>
        </div>

        <div className="terminal-config-section">
          <h3 className="terminal-config-title">Automation</h3>

          <div className="terminal-config-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={config.enableAutoRestart === true || config.enableAutoRestart === 'true'}
                onChange={e => handleChange('enableAutoRestart', e.target.checked)} />
              <span className="terminal-config-label" style={{ margin: 0 }}>Enable Automatic Restart on Failure</span>
            </label>
            <div className="terminal-config-help">Automatically restart terminals if they fail health checks</div>
          </div>
        </div>

        <div className="terminal-config-actions">
          <button onClick={handleSave}
            style={{ padding: '0.75rem 1.5rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
            💾 Save Configuration
          </button>
          <button onClick={handleReset}
            style={{ padding: '0.75rem 1.5rem', background: 'white', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
            ↺ Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  )
}
