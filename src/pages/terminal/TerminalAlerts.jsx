import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalAlerts() {
  const { activeSite } = useSite()
  const [alerts, setAlerts] = useState([])
  const [securitySummary, setSecuritySummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showSecurity, setShowSecurity] = useState(false)
  const [securityEvents, setSecurityEvents] = useState([])

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const params = new URLSearchParams({ siteId })
      if (filter !== 'all') params.set('type', filter)

      const [alertsRes, secSummaryRes] = await Promise.all([
        authFetch(`${API_BASE}/api/terminal/alerts?${params}`),
        authFetch(`${API_BASE}/api/terminal/security/summary?siteId=${siteId}`),
      ])
      const [alertsJson, secJson] = await Promise.all([alertsRes.json(), secSummaryRes.json()])
      if (alertsJson.ok) setAlerts(alertsJson.alerts)
      if (secJson.ok) setSecuritySummary(secJson)
    } catch (err) {
      console.error('Error fetching alerts:', err)
    } finally {
      setLoading(false)
    }
  }, [activeSite, filter])

  const fetchSecurityEvents = useCallback(async () => {
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/security/events?siteId=${siteId}&resolved=0`)
      const data = await res.json()
      if (data.ok) setSecurityEvents(data.events)
    } catch (err) {
      console.error('Error fetching security events:', err)
    }
  }, [activeSite])

  useEffect(() => { fetchAlerts() }, [fetchAlerts])

  useEffect(() => {
    if (showSecurity) fetchSecurityEvents()
  }, [showSecurity, fetchSecurityEvents])

  const acknowledgeAlert = async (id) => {
    try {
      await authFetch(`${API_BASE}/api/terminal/alerts/${id}/acknowledge`, { method: 'PUT' })
      setAlerts(prev => prev.filter(a => a.id !== id))
    } catch (err) {
      console.error('Error acknowledging alert:', err)
    }
  }

  const resolveSecurityEvent = async (id) => {
    try {
      await authFetch(`${API_BASE}/api/terminal/security/events/${id}/resolve`, { method: 'PUT' })
      setSecurityEvents(prev => prev.filter(e => e.id !== id))
      fetchAlerts() // Refresh security summary
    } catch (err) {
      console.error('Error resolving security event:', err)
    }
  }

  const getAlertIcon = (type) => {
    switch (type) {
      case 'critical': return '🔴'
      case 'warning': return '🟡'
      case 'info': return '🔵'
      default: return '⚪'
    }
  }

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#ef4444'
      case 'high': return '#f97316'
      case 'medium': return '#f59e0b'
      case 'low': return '#6b7280'
      default: return '#94a3b8'
    }
  }

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>🔔 Alerts & Notifications</h1></div>
        <div className="terminal-loading">Loading alerts...</div>
      </div>
    )
  }

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>🔔 Alerts & Security Monitoring</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Monitor system alerts and security events
          </p>
        </div>
        <div className="terminal-header-actions">
          <button
            onClick={() => setShowSecurity(!showSecurity)}
            style={{
              padding: '0.5rem 1rem', border: '1px solid var(--border)',
              background: showSecurity ? '#6366f1' : 'white',
              color: showSecurity ? 'white' : 'inherit',
              borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500,
            }}
          >
            🛡️ Security
          </button>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '0.875rem', cursor: 'pointer' }}
          >
            <option value="all">All Alerts</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
        </div>
      </div>

      {/* Security Summary */}
      {securitySummary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: securitySummary.unresolvedCount > 0 ? 'rgba(239,68,68,0.05)' : 'rgba(34,197,94,0.05)', border: `1px solid ${securitySummary.unresolvedCount > 0 ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`, borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: securitySummary.unresolvedCount > 0 ? '#ef4444' : '#22c55e' }}>
              {securitySummary.unresolvedCount}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Unresolved Events</div>
          </div>
          {securitySummary.bySeverity.map(s => (
            <div key={s.severity} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: getSeverityColor(s.severity) }}>{s.count}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{s.severity}</div>
            </div>
          ))}
        </div>
      )}

      {/* Security Events Section */}
      {showSecurity && (
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600 }}>🛡️ Security Events (Unresolved)</h3>
          {securityEvents.length > 0 ? (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {securityEvents.map(event => (
                <div key={event.id} style={{
                  background: 'white', border: `1px solid ${getSeverityColor(event.severity)}20`,
                  borderLeft: `4px solid ${getSeverityColor(event.severity)}`,
                  borderRadius: 'var(--radius)', padding: '1rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', background: getSeverityColor(event.severity) + '20', color: getSeverityColor(event.severity), padding: '0.15rem 0.5rem', borderRadius: '3px', fontWeight: 600, textTransform: 'uppercase' }}>
                        {event.severity}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                        {event.event_type.replace(/_/g, ' ')}
                      </span>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem' }}>{event.message}</p>
                      {event.source_ip && <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>IP: {event.source_ip}</p>}
                      <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(event.created_at).toLocaleString()}</p>
                    </div>
                    <button onClick={() => resolveSecurityEvent(event.id)}
                      style={{ padding: '0.3rem 0.7rem', background: '#22c55e', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}>
                      Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem', background: 'rgba(34,197,94,0.05)', borderRadius: 'var(--radius)' }}>
              ✓ No unresolved security events
            </div>
          )}
        </div>
      )}

      {/* System Alerts */}
      <div className="terminal-alerts">
        {alerts.length > 0 ? (
          alerts.map((alert) => (
            <div key={alert.id} className={`terminal-alert-item ${alert.type}`}>
              <div className="terminal-alert-icon">{getAlertIcon(alert.type)}</div>
              <div className="terminal-alert-content" style={{ flex: 1 }}>
                <h3 className="terminal-alert-title">{alert.title}</h3>
                <p className="terminal-alert-message">{alert.message}</p>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {alert.terminal_name && <span>{alert.terminal_name}</span>}
                  <span>{new Date(alert.created_at).toLocaleString()}</span>
                </div>
              </div>
              {!alert.acknowledged && (
                <button onClick={() => acknowledgeAlert(alert.id)}
                  style={{ padding: '0.3rem 0.7rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                  Acknowledge
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="terminal-empty">
            <div className="terminal-empty-icon">✨</div>
            <p>No alerts</p>
          </div>
        )}
      </div>
    </div>
  )
}
