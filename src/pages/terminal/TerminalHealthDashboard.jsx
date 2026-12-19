/**
 * Terminal Health Dashboard - Enhanced
 * Real-time monitoring of all terminals with comprehensive health metrics
 * 
 * Task 737: Real-Time Health Check Dashboard
 * - Real-time status of all terminals
 * - CPU/Memory/Disk monitoring
 * - Network connectivity
 * - Application process status
 * - Database connection health
 * - Response time metrics
 */

import { useState, useEffect, useRef } from 'react'
import { useSite } from '../../context/SiteContext'
import { fetchTerminalHealth, connectToMonitoringStream, disconnectFromMonitoringStream } from '../../services/monitoringApi'
import { sendAlert } from '../../services/alertingService'
import './Terminal.css'

export default function TerminalHealthDashboard() {
  const { activeSite } = useSite()
  const [terminals, setTerminals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(5000)
  const [selectedTerminal, setSelectedTerminal] = useState(null)
  const [useWebSocket, setUseWebSocket] = useState(false)
  const wsRef = useRef(null)
  const refreshTimerRef = useRef(null)

  // Fetch terminal health data
  const loadTerminalHealth = async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const data = await fetchTerminalHealth(siteId)
      setTerminals(data)
      setError(null)
    } catch (err) {
      setError(err.message)
      console.error('Failed to load terminal health:', err)
    } finally {
      setLoading(false)
    }
  }

  // Setup WebSocket connection for real-time updates
  useEffect(() => {
    if (!useWebSocket || !activeSite) return

    const siteId = activeSite.id || 3
    wsRef.current = connectToMonitoringStream(
      siteId,
      (data) => {
        // Update terminals with real-time data
        if (data.type === 'health_update') {
          setTerminals(prev => 
            prev.map(t => t.id === data.terminalId ? { ...t, ...data.metrics } : t)
          )
        }
      },
      (error) => {
        console.error('WebSocket error:', error)
        setUseWebSocket(false)
      }
    )

    return () => {
      if (wsRef.current) {
        disconnectFromMonitoringStream(wsRef.current)
      }
    }
  }, [useWebSocket, activeSite])

  // Setup auto-refresh polling
  useEffect(() => {
    if (!autoRefresh || useWebSocket) return

    loadTerminalHealth()
    refreshTimerRef.current = setInterval(loadTerminalHealth, refreshInterval)

    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
      }
    }
  }, [autoRefresh, refreshInterval, activeSite, useWebSocket])

  // Initial load
  useEffect(() => {
    loadTerminalHealth()
  }, [activeSite])

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return '#10b981'
      case 'stopped': return '#ef4444'
      case 'warning': return '#f59e0b'
      case 'error': return '#dc2626'
      default: return '#6b7280'
    }
  }

  // Get metric color based on value
  const getMetricColor = (value, thresholds = { warning: 70, critical: 90 }) => {
    if (value >= thresholds.critical) return '#dc2626'
    if (value >= thresholds.warning) return '#f59e0b'
    return '#10b981'
  }

  // Format uptime
  const formatUptime = (uptime) => {
    if (!uptime) return 'N/A'
    return uptime
  }

  // Handle alert for critical metric
  const handleCriticalMetric = async (terminal, metric, value) => {
    try {
      await sendAlert(
        {
          title: `Critical ${metric} on ${terminal.name}`,
          message: `${metric} has reached ${value}% on terminal ${terminal.name}`,
          severity: 'critical',
          terminalId: terminal.id,
          siteId: activeSite?.id || 3
        },
        ['in_app', 'email', 'slack'],
        {
          email: 'ops@example.com',
          slack: '#alerts'
        }
      )
    } catch (err) {
      console.error('Failed to send alert:', err)
    }
  }

  if (loading && terminals.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div style={{ fontSize: '1.2rem', color: '#6b7280' }}>Loading terminal health data...</div>
      </div>
    )
  }

  return (
    <div style={{ padding: '2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          💚 Real-time Terminal Health Dashboard
        </h1>
        <p style={{ color: '#6b7280', marginBottom: '1rem' }}>
          Monitoring {terminals.length} terminals on {activeSite?.name || 'Denick'}
        </p>

        {/* Controls */}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <button
            onClick={loadTerminalHealth}
            style={{
              padding: '0.5rem 1rem',
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: '0.875rem'
            }}
          >
            🔄 Refresh Now
          </button>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.875rem' }}>Auto-refresh</span>
          </label>

          {autoRefresh && (
            <select
              value={refreshInterval}
              onChange={(e) => setRefreshInterval(Number(e.target.value))}
              style={{
                padding: '0.4rem 0.6rem',
                border: '1px solid #e2e8f0',
                borderRadius: 4,
                fontSize: '0.875rem'
              }}
            >
              <option value={2000}>Every 2s</option>
              <option value={5000}>Every 5s</option>
              <option value={10000}>Every 10s</option>
              <option value={30000}>Every 30s</option>
            </select>
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={useWebSocket}
              onChange={(e) => setUseWebSocket(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.875rem' }}>Real-time WebSocket</span>
          </label>
        </div>

        {error && (
          <div style={{
            padding: '1rem',
            background: '#fee2e2',
            color: '#991b1b',
            borderRadius: 6,
            marginBottom: '1rem'
          }}>
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ padding: '1rem', background: '#f0fdf4', border: '1px solid #dcfce7', borderRadius: 8 }}>
          <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Running</div>
          <div style={{ fontSize: '1.875rem', fontWeight: 700, color: '#10b981' }}>
            {terminals.filter(t => t.status === 'running').length}
          </div>
        </div>
        <div style={{ padding: '1rem', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8 }}>
          <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Warning</div>
          <div style={{ fontSize: '1.875rem', fontWeight: 700, color: '#f59e0b' }}>
            {terminals.filter(t => t.status === 'warning').length}
          </div>
        </div>
        <div style={{ padding: '1rem', background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8 }}>
          <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Critical</div>
          <div style={{ fontSize: '1.875rem', fontWeight: 700, color: '#ef4444' }}>
            {terminals.filter(t => t.status === 'error' || t.status === 'stopped').length}
          </div>
        </div>
        <div style={{ padding: '1rem', background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: 8 }}>
          <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>Total</div>
          <div style={{ fontSize: '1.875rem', fontWeight: 700, color: '#1f2937' }}>
            {terminals.length}
          </div>
        </div>
      </div>

      {/* Terminal Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
        {terminals.map(terminal => (
          <div
            key={terminal.id}
            onClick={() => setSelectedTerminal(selectedTerminal?.id === terminal.id ? null : terminal)}
            style={{
              padding: '1.5rem',
              background: 'white',
              border: `2px solid ${selectedTerminal?.id === terminal.id ? '#3b82f6' : '#e5e7eb'}`,
              borderRadius: 8,
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: selectedTerminal?.id === terminal.id ? '0 4px 12px rgba(59, 130, 246, 0.2)' : 'none'
            }}
            onMouseEnter={(e) => {
              if (selectedTerminal?.id !== terminal.id) {
                e.currentTarget.style.borderColor = '#d1d5db'
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)'
              }
            }}
            onMouseLeave={(e) => {
              if (selectedTerminal?.id !== terminal.id) {
                e.currentTarget.style.borderColor = '#e5e7eb'
                e.currentTarget.style.boxShadow = 'none'
              }
            }}
          >
            {/* Terminal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, marginBottom: '0.25rem' }}>
                  {terminal.name}
                </h3>
                <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: 0 }}>
                  {terminal.command}
                </p>
              </div>
              <div style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: getStatusColor(terminal.status),
                flexShrink: 0
              }} />
            </div>

            {/* Folder Path */}
            <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#f3f4f6', borderRadius: 4 }}>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Folder</div>
              <div style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: '#1f2937', wordBreak: 'break-all' }}>
                {terminal.folder}
              </div>
            </div>

            {/* Status and Uptime */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Status</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, textTransform: 'capitalize' }}>
                  {terminal.status}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Uptime</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                  {formatUptime(terminal.uptime)}
                </div>
              </div>
            </div>

            {/* Metrics */}
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.5rem', fontWeight: 600 }}>
                METRICS
              </div>

              {/* CPU */}
              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.875rem' }}>CPU</span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: getMetricColor(terminal.cpu) }}>
                    {terminal.cpu}%
                  </span>
                </div>
                <div style={{
                  height: 6,
                  background: '#e5e7eb',
                  borderRadius: 3,
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${terminal.cpu}%`,
                    background: getMetricColor(terminal.cpu),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>

              {/* Memory */}
              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.875rem' }}>Memory</span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: getMetricColor(terminal.memory) }}>
                    {terminal.memory}%
                  </span>
                </div>
                <div style={{
                  height: 6,
                  background: '#e5e7eb',
                  borderRadius: 3,
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${terminal.memory}%`,
                    background: getMetricColor(terminal.memory),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>

              {/* Disk */}
              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.875rem' }}>Disk</span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: getMetricColor(terminal.disk) }}>
                    {terminal.disk}%
                  </span>
                </div>
                <div style={{
                  height: 6,
                  background: '#e5e7eb',
                  borderRadius: 3,
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${terminal.disk}%`,
                    background: getMetricColor(terminal.disk),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.875rem', color: '#6b7280' }}>
              <div>
                <div style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Network</div>
                <div style={{ fontWeight: 600, color: '#1f2937' }}>{terminal.network}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Response Time</div>
                <div style={{ fontWeight: 600, color: '#1f2937' }}>{terminal.responseTime}ms</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Processes</div>
                <div style={{ fontWeight: 600, color: '#1f2937' }}>{terminal.processes}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Last Restart</div>
                <div style={{ fontWeight: 600, color: '#1f2937' }}>{terminal.lastRestart}</div>
              </div>
            </div>

            {/* Last Updated */}
            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb', fontSize: '0.75rem', color: '#9ca3af' }}>
              Last updated: {new Date().toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>

      {terminals.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
          <p>No terminals found for this site</p>
        </div>
      )}
    </div>
  )
}
