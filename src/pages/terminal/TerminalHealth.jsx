import { useState, useEffect } from 'react'
import { useSite } from '../../context/SiteContext'
import './Terminal.css'

export default function TerminalHealth() {
  const { activeSite } = useSite()
  const [terminals, setTerminals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshInterval, setRefreshInterval] = useState(30) // seconds

  useEffect(() => {
    fetchTerminalHealth()
    const interval = setInterval(fetchTerminalHealth, refreshInterval * 1000)
    return () => clearInterval(interval)
  }, [refreshInterval, activeSite])

  const fetchTerminalHealth = async () => {
    try {
      // Mock data - replace with actual API call
      // In production, this would fetch from: /api/terminal/health?siteId=${activeSite?.id}
      
      const mockDataBySite = {
        1: [ // CardSparky - 3 terminals
          {
            id: 1,
            name: 'API Server 1',
            status: 'healthy',
            uptime: '45d 12h 34m',
            cpu: 32,
            memory: 58,
            disk: 72,
            network: 'Connected',
            processes: 156,
            responseTime: 45,
          },
          {
            id: 2,
            name: 'API Server 2',
            status: 'healthy',
            uptime: '45d 10h 22m',
            cpu: 28,
            memory: 52,
            disk: 68,
            network: 'Connected',
            processes: 152,
            responseTime: 42,
          },
          {
            id: 3,
            name: 'Background Worker',
            status: 'healthy',
            uptime: '45d 8h 10m',
            cpu: 35,
            memory: 61,
            disk: 75,
            network: 'Connected',
            processes: 158,
            responseTime: 48,
          },
        ],
        2: [ // CaseCipher - 3 terminals
          {
            id: 1,
            name: 'API Server 1',
            status: 'healthy',
            uptime: '45d 12h 34m',
            cpu: 30,
            memory: 55,
            disk: 70,
            network: 'Connected',
            processes: 154,
            responseTime: 44,
          },
          {
            id: 2,
            name: 'API Server 2',
            status: 'healthy',
            uptime: '45d 10h 22m',
            cpu: 29,
            memory: 54,
            disk: 69,
            network: 'Connected',
            processes: 153,
            responseTime: 43,
          },
          {
            id: 3,
            name: 'Cache Server',
            status: 'healthy',
            uptime: '45d 8h 10m',
            cpu: 33,
            memory: 59,
            disk: 73,
            network: 'Connected',
            processes: 157,
            responseTime: 46,
          },
        ],
        3: [ // Denick - 10 terminals
          {
            id: 1,
            name: 'API Server 1',
            status: 'healthy',
            uptime: '45d 12h 34m',
            cpu: 32,
            memory: 58,
            disk: 72,
            network: 'Connected',
            processes: 156,
            responseTime: 45,
          },
          {
            id: 2,
            name: 'API Server 2',
            status: 'healthy',
            uptime: '45d 10h 22m',
            cpu: 28,
            memory: 52,
            disk: 68,
            network: 'Connected',
            processes: 152,
            responseTime: 42,
          },
          {
            id: 3,
            name: 'Background Worker 1',
            status: 'warning',
            uptime: '2d 5h 15m',
            cpu: 78,
            memory: 85,
            disk: 91,
            network: 'Connected',
            processes: 189,
            responseTime: 156,
          },
          {
            id: 4,
            name: 'API Server 3',
            status: 'healthy',
            uptime: '45d 8h 10m',
            cpu: 35,
            memory: 61,
            disk: 75,
            network: 'Connected',
            processes: 158,
            responseTime: 48,
          },
          {
            id: 5,
            name: 'Cache Server',
            status: 'healthy',
            uptime: '45d 6h 45m',
            cpu: 31,
            memory: 56,
            disk: 70,
            network: 'Connected',
            processes: 154,
            responseTime: 44,
          },
          {
            id: 6,
            name: 'Background Worker 2',
            status: 'healthy',
            uptime: '45d 4h 30m',
            cpu: 29,
            memory: 54,
            disk: 69,
            network: 'Connected',
            processes: 153,
            responseTime: 43,
          },
          {
            id: 7,
            name: 'API Server 4',
            status: 'healthy',
            uptime: '45d 2h 15m',
            cpu: 33,
            memory: 59,
            disk: 73,
            network: 'Connected',
            processes: 157,
            responseTime: 46,
          },
          {
            id: 8,
            name: 'Monitoring Agent',
            status: 'healthy',
            uptime: '45d 0h 5m',
            cpu: 30,
            memory: 55,
            disk: 71,
            network: 'Connected',
            processes: 155,
            responseTime: 45,
          },
          {
            id: 9,
            name: 'API Server 5',
            status: 'healthy',
            uptime: '44d 22h 50m',
            cpu: 32,
            memory: 57,
            disk: 72,
            network: 'Connected',
            processes: 156,
            responseTime: 45,
          },
          {
            id: 10,
            name: 'Backup Service',
            status: 'healthy',
            uptime: '44d 20h 35m',
            cpu: 31,
            memory: 56,
            disk: 70,
            network: 'Connected',
            processes: 154,
            responseTime: 44,
          },
        ],
        4: [ // CardVaultIndex - 4 terminals
          {
            id: 1,
            name: 'API Server 1',
            status: 'healthy',
            uptime: '45d 12h 34m',
            cpu: 32,
            memory: 58,
            disk: 72,
            network: 'Connected',
            processes: 156,
            responseTime: 45,
          },
          {
            id: 2,
            name: 'API Server 2',
            status: 'healthy',
            uptime: '45d 10h 22m',
            cpu: 28,
            memory: 52,
            disk: 68,
            network: 'Connected',
            processes: 152,
            responseTime: 42,
          },
          {
            id: 3,
            name: 'Background Worker',
            status: 'healthy',
            uptime: '45d 8h 10m',
            cpu: 35,
            memory: 61,
            disk: 75,
            network: 'Connected',
            processes: 158,
            responseTime: 48,
          },
          {
            id: 4,
            name: 'Cache Server',
            status: 'healthy',
            uptime: '45d 6h 45m',
            cpu: 31,
            memory: 56,
            disk: 70,
            network: 'Connected',
            processes: 154,
            responseTime: 44,
          },
        ],
        5: [ // SoccerBeacon - 3 terminals
          {
            id: 1,
            name: 'API Server 1',
            status: 'healthy',
            uptime: '45d 12h 34m',
            cpu: 32,
            memory: 58,
            disk: 72,
            network: 'Connected',
            processes: 156,
            responseTime: 45,
          },
          {
            id: 2,
            name: 'API Server 2',
            status: 'healthy',
            uptime: '45d 10h 22m',
            cpu: 28,
            memory: 52,
            disk: 68,
            network: 'Connected',
            processes: 152,
            responseTime: 42,
          },
          {
            id: 3,
            name: 'Data Sync Worker',
            status: 'healthy',
            uptime: '45d 8h 10m',
            cpu: 35,
            memory: 61,
            disk: 75,
            network: 'Connected',
            processes: 158,
            responseTime: 48,
          },
        ],
      }

      const siteId = activeSite?.id || 3
      const mockData = mockDataBySite[siteId] || []
      setTerminals(mockData)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return '#22c55e'
      case 'warning':
        return '#eab308'
      case 'critical':
        return '#ef4444'
      default:
        return '#94a3b8'
    }
  }

  const getHealthStatus = (cpu, memory, disk) => {
    if (cpu > 80 || memory > 80 || disk > 90) return 'critical'
    if (cpu > 70 || memory > 70 || disk > 80) return 'warning'
    return 'healthy'
  }

  const healthyCount = terminals.filter(t => t.status === 'healthy').length
  const warningCount = terminals.filter(t => t.status === 'warning').length
  const criticalCount = terminals.filter(t => t.status === 'critical').length

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header">
          <h1>💚 Health Dashboard</h1>
        </div>
        <div className="terminal-loading">Loading terminal health data...</div>
      </div>
    )
  }

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>💚 Health Dashboard</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {activeSite ? `Real-time monitoring of ${activeSite.name} terminals` : 'Real-time monitoring of all production terminals'}
          </p>
        </div>
        <div className="terminal-header-actions">
          <select
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(Number(e.target.value))}
            style={{
              padding: '0.5rem 0.75rem',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            <option value={10}>Refresh: 10s</option>
            <option value={30}>Refresh: 30s</option>
            <option value={60}>Refresh: 60s</option>
          </select>
          <button
            onClick={fetchTerminalHealth}
            style={{
              padding: '0.5rem 1rem',
              background: 'var(--blue)',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: 500,
            }}
          >
            🔄 Refresh Now
          </button>
        </div>
      </div>

      {error && <div className="terminal-error">Error: {error}</div>}

      {/* Summary Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        <div
          style={{
            background: 'white',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#22c55e' }}>
            {healthyCount}
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Healthy
          </div>
        </div>
        <div
          style={{
            background: 'white',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#eab308' }}>
            {warningCount}
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Warning
          </div>
        </div>
        <div
          style={{
            background: 'white',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#ef4444' }}>
            {criticalCount}
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Critical
          </div>
        </div>
        <div
          style={{
            background: 'white',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#3b82f6' }}>
            {terminals.length}
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Total
          </div>
        </div>
      </div>

      {/* Terminal Cards */}
      <div className="terminal-health">
        {terminals.map((terminal) => (
          <div key={terminal.id} className="terminal-card">
            <div className="terminal-card-header">
              <h3 className="terminal-card-title">{terminal.name}</h3>
              <span className={`terminal-status-badge ${terminal.status}`}>
                <span className="terminal-status-indicator" />
                {terminal.status}
              </span>
            </div>

            <div className="terminal-metrics">
              <div className="terminal-metric">
                <span className="terminal-metric-label">CPU</span>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span className="terminal-metric-value">{terminal.cpu}</span>
                  <span className="terminal-metric-unit">%</span>
                </div>
                <div
                  style={{
                    height: '4px',
                    background: '#e2e8f0',
                    borderRadius: '2px',
                    marginTop: '0.5rem',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${terminal.cpu}%`,
                      background: getStatusColor(getHealthStatus(terminal.cpu, 0, 0)),
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>

              <div className="terminal-metric">
                <span className="terminal-metric-label">Memory</span>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span className="terminal-metric-value">{terminal.memory}</span>
                  <span className="terminal-metric-unit">%</span>
                </div>
                <div
                  style={{
                    height: '4px',
                    background: '#e2e8f0',
                    borderRadius: '2px',
                    marginTop: '0.5rem',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${terminal.memory}%`,
                      background: getStatusColor(getHealthStatus(0, terminal.memory, 0)),
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>

              <div className="terminal-metric">
                <span className="terminal-metric-label">Disk</span>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span className="terminal-metric-value">{terminal.disk}</span>
                  <span className="terminal-metric-unit">%</span>
                </div>
                <div
                  style={{
                    height: '4px',
                    background: '#e2e8f0',
                    borderRadius: '2px',
                    marginTop: '0.5rem',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${terminal.disk}%`,
                      background: getStatusColor(getHealthStatus(0, 0, terminal.disk)),
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>

              <div className="terminal-metric">
                <span className="terminal-metric-label">Response Time</span>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span className="terminal-metric-value">{terminal.responseTime}</span>
                  <span className="terminal-metric-unit">ms</span>
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <div>🕐 Uptime: {terminal.uptime}</div>
              <div>📡 Network: {terminal.network}</div>
              <div>⚙️ Processes: {terminal.processes}</div>
            </div>
          </div>
        ))}
      </div>

      {terminals.length === 0 && (
        <div className="terminal-empty">
          <div className="terminal-empty-icon">📭</div>
          <p>No terminals found</p>
        </div>
      )}
    </div>
  )
}
