import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

export default function TerminalPerformance() {
  const { activeSite } = useSite()
  const [perfData, setPerfData] = useState(null)
  const [trends, setTrends] = useState(null)
  const [anomalies, setAnomalies] = useState([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState(24) // hours

  const fetchPerformance = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const [perfRes, trendsRes, anomaliesRes] = await Promise.all([
        authFetch(`${API_BASE}/api/terminal/performance?siteId=${siteId}&hours=${timeRange}`),
        authFetch(`${API_BASE}/api/terminal/performance/trends?siteId=${siteId}`),
        authFetch(`${API_BASE}/api/terminal/performance/anomalies?siteId=${siteId}`),
      ])
      const [perfJson, trendsJson, anomaliesJson] = await Promise.all([
        perfRes.json(), trendsRes.json(), anomaliesRes.json()
      ])
      if (perfJson.ok) setPerfData(perfJson)
      if (trendsJson.ok) setTrends(trendsJson.hourlyAvg)
      if (anomaliesJson.ok) setAnomalies(anomaliesJson.anomalies)
    } catch (err) {
      console.error('Error fetching performance data:', err)
    } finally {
      setLoading(false)
    }
  }, [activeSite, timeRange])

  useEffect(() => {
    fetchPerformance()
    const interval = setInterval(fetchPerformance, 60000) // refresh every minute
    return () => clearInterval(interval)
  }, [fetchPerformance])

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>📊 Performance Metrics</h1></div>
        <div className="terminal-loading">Loading performance data...</div>
      </div>
    )
  }

  const { percentiles, systemStats, byTerminal } = perfData || {}

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>📊 Performance Metrics</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Monitor performance metrics, trends, and anomalies
          </p>
        </div>
        <div className="terminal-header-actions">
          <select value={timeRange} onChange={e => setTimeRange(parseInt(e.target.value))}
            style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '0.875rem' }}>
            <option value={1}>Last 1 hour</option>
            <option value={6}>Last 6 hours</option>
            <option value={24}>Last 24 hours</option>
            <option value={72}>Last 3 days</option>
            <option value={168}>Last 7 days</option>
          </select>
        </div>
      </div>

      {/* Response Time Percentiles */}
      {percentiles && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#22c55e' }}>{percentiles.p50}ms</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>P50 Response</div>
          </div>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f59e0b' }}>{percentiles.p95}ms</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>P95 Response</div>
          </div>
          <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ef4444' }}>{percentiles.p99}ms</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>P99 Response</div>
          </div>
          {systemStats && (
            <>
              <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6366f1' }}>{systemStats.cpuUsage.toFixed(1)}%</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>CPU Usage</div>
              </div>
              <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#8b5cf6' }}>{systemStats.memoryUsage.toFixed(1)}%</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Memory Usage</div>
              </div>
              <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0ea5e9' }}>{Math.floor(systemStats.uptime / 3600)}h</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Uptime</div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Hourly Trends */}
      {trends && trends.length > 0 && (
        <div className="terminal-chart" style={{ marginBottom: '2rem' }}>
          <h3 className="terminal-chart-title">24-Hour Trends</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(60px, 1fr))', gap: '0.25rem', padding: '1rem' }}>
            {trends.map(t => (
              <div key={t.hour} style={{ textAlign: 'center' }}>
                <div style={{
                  height: `${Math.max(10, (t.avg_cpu || 0))}px`,
                  background: (t.avg_cpu || 0) > 80 ? '#ef4444' : (t.avg_cpu || 0) > 60 ? '#f59e0b' : '#22c55e',
                  borderRadius: '3px 3px 0 0',
                  minHeight: '4px',
                  transition: 'height 0.3s',
                }} />
                <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{t.hour}h</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            <span><span style={{ color: '#22c55e' }}>&#9632;</span> Normal</span>
            <span><span style={{ color: '#f59e0b' }}>&#9632;</span> Elevated</span>
            <span><span style={{ color: '#ef4444' }}>&#9632;</span> High</span>
          </div>
        </div>
      )}

      {/* Per-Terminal Breakdown */}
      {byTerminal && Object.keys(byTerminal).length > 0 && (
        <div className="terminal-performance" style={{ marginBottom: '2rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600 }}>Per-Terminal Performance</h3>
          <div style={{ display: 'grid', gap: '1rem' }}>
            {Object.entries(byTerminal).map(([name, data]) => {
              const avgCpu = data.cpu.length > 0 ? (data.cpu.reduce((a, b) => a + b, 0) / data.cpu.length).toFixed(1) : 0
              const avgMem = data.memory.length > 0 ? (data.memory.reduce((a, b) => a + b, 0) / data.memory.length).toFixed(1) : 0
              const avgResp = data.responseTime.length > 0 ? (data.responseTime.reduce((a, b) => a + b, 0) / data.responseTime.length).toFixed(0) : 0
              return (
                <div key={name} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>{name}</h4>
                  <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>CPU: <strong style={{ color: avgCpu > 80 ? '#ef4444' : '#22c55e' }}>{avgCpu}%</strong></span>
                    <span>Memory: <strong style={{ color: avgMem > 85 ? '#ef4444' : '#22c55e' }}>{avgMem}%</strong></span>
                    <span>Response: <strong>{avgResp}ms</strong></span>
                    <span>Requests: <strong>{data.requests.toLocaleString()}</strong></span>
                    <span>Errors: <strong style={{ color: data.errors > 0 ? '#ef4444' : 'inherit' }}>{data.errors}</strong></span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Anomalies */}
      {anomalies.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600, color: '#ef4444' }}>
            &#9888; Anomalies Detected ({anomalies.length})
          </h3>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {anomalies.slice(0, 10).map(a => (
              <div key={a.id} style={{
                background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: 'var(--radius)', padding: '0.75rem', fontSize: '0.85rem'
              }}>
                <strong>{a.terminal_name}</strong> - CPU: {a.cpu_percent}%, Memory: {a.memory_percent}%, Response: {a.response_time_ms}ms
                <span style={{ float: 'right', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {new Date(a.recorded_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!perfData && !loading && (
        <div className="terminal-empty">
          <div className="terminal-empty-icon">📊</div>
          <p>No performance data available yet. Metrics are recorded as terminals operate.</p>
        </div>
      )}
    </div>
  )
}
