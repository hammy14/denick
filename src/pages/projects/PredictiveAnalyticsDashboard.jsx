import { useState, useEffect } from 'react'
import { useToast } from '../../components/Toast'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

export default function PredictiveAnalyticsDashboard() {
  const [forecast, setForecast] = useState(null)
  const [patterns, setPatterns] = useState(null)
  const [anomalies, setAnomalies] = useState(null)
  const [insights, setInsights] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('forecast')
  const [filters, setFilters] = useState({ state: '', crimeType: '' })
  const showToast = useToast()

  const authFetch = async (url, options = {}) => {
    const token = localStorage.getItem('token')
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${token}`,
      },
    })
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.state) params.append('state', filters.state)
      if (filters.crimeType) params.append('crime_type', filters.crimeType)

      const [forecastRes, patternsRes, anomaliesRes, insightsRes] = await Promise.all([
        authFetch(`${API}/predictive/forecast?${params}`),
        authFetch(`${API}/predictive/patterns?${params}`),
        authFetch(`${API}/predictive/anomalies?${params}`),
        authFetch(`${API}/predictive/insights?${params}`),
      ])

      if (forecastRes.ok) {
        const data = await forecastRes.json()
        setForecast(data.data)
      }
      if (patternsRes.ok) {
        const data = await patternsRes.json()
        setPatterns(data.data)
      }
      if (anomaliesRes.ok) {
        const data = await anomaliesRes.json()
        setAnomalies(data.data)
      }
      if (insightsRes.ok) {
        const data = await insightsRes.json()
        setInsights(data.data)
      }

      showToast('Data loaded successfully', 'success')
    } catch (error) {
      console.error('Error loading data:', error)
      showToast('Failed to load data', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleExport = async (format = 'csv') => {
    try {
      const params = new URLSearchParams({ format })
      if (filters.state) params.append('state', filters.state)
      if (filters.crimeType) params.append('crime_type', filters.crimeType)

      const response = await authFetch(`${API}/predictive/export?${params}`)
      if (response.ok) {
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `predictive-forecast.${format}`
        a.click()
        URL.revokeObjectURL(url)
        showToast('Export successful', 'success')
      }
    } catch (error) {
      console.error('Export error:', error)
      showToast('Export failed', 'error')
    }
  }

  return (
    <div style={{ padding: '1.5rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>📊 Predictive Analytics Dashboard</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => handleExport('csv')}
            style={{ padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 'var(--radius)', cursor: 'pointer', fontSize: '0.85rem' }}
          >
            📥 Export CSV
          </button>
          <button
            onClick={() => handleExport('json')}
            style={{ padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 'var(--radius)', cursor: 'pointer', fontSize: '0.85rem' }}
          >
            📥 Export JSON
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="State (e.g., TX)"
          value={filters.state}
          onChange={(e) => setFilters({ ...filters, state: e.target.value })}
          style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem' }}
        />
        <input
          type="text"
          placeholder="Crime Type"
          value={filters.crimeType}
          onChange={(e) => setFilters({ ...filters, crimeType: e.target.value })}
          style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem' }}
        />
        <button
          onClick={loadData}
          disabled={loading}
          style={{ padding: '0.5rem 1rem', background: 'var(--green)', color: 'white', border: 'none', borderRadius: 'var(--radius)', cursor: 'pointer', fontSize: '0.9rem', opacity: loading ? 0.6 : 1 }}
        >
          {loading ? '⏳ Loading...' : '🔄 Refresh'}
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '2px solid var(--border)', paddingBottom: '0.5rem' }}>
        {['forecast', 'patterns', 'anomalies', 'insights'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0.5rem 1rem',
              background: activeTab === tab ? 'var(--blue)' : 'transparent',
              color: activeTab === tab ? 'white' : 'var(--text)',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: activeTab === tab ? 700 : 400,
            }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Content */}
      <div>
        {activeTab === 'forecast' && forecast && (
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Crime Trend Forecast</h3>
            <div style={{ background: 'var(--gray-50)', padding: '1rem', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
              <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                <strong>Confidence:</strong> {(forecast.confidence * 100).toFixed(1)}%
              </p>
              <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                <strong>Model Type:</strong> {forecast.modelType}
              </p>
              <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                <strong>Generated:</strong> {new Date(forecast.generatedAt).toLocaleString()}
              </p>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
                    <th style={{ padding: '0.5rem', textAlign: 'left' }}>Period</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Value</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Std Dev</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {forecast.forecast.slice(0, 12).map((f, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.5rem' }}>{f.period}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>{f.value.toFixed(2)}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>{(f.stdDev || 0).toFixed(2)}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>{(f.confidence * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'patterns' && patterns && (
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Pattern Analysis</h3>
            {patterns.patterns.seasonal && patterns.patterns.seasonal.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Seasonal Patterns</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
                  {patterns.patterns.seasonal.map((p, i) => (
                    <div key={i} style={{ background: 'var(--gray-50)', padding: '0.75rem', borderRadius: 'var(--radius)', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{p.month}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.average.toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {patterns.patterns.trend && patterns.patterns.trend.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Trend Analysis</h4>
                <div style={{ background: 'var(--gray-50)', padding: '1rem', borderRadius: 'var(--radius)' }}>
                  <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                    <strong>Type:</strong> {patterns.patterns.trend[0].type}
                  </p>
                  <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                    <strong>Slope:</strong> {patterns.patterns.trend[0].slope.toFixed(4)}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'anomalies' && anomalies && (
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Anomaly Detection</h3>
            <div style={{ background: 'var(--gray-50)', padding: '1rem', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
              <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                <strong>Total Anomalies:</strong> {anomalies.statistics.anomalyCount}
              </p>
              <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                <strong>Anomaly Rate:</strong> {anomalies.statistics.anomalyPercentage.toFixed(2)}%
              </p>
            </div>
            {anomalies.anomalies.length > 0 && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
                      <th style={{ padding: '0.5rem', textAlign: 'left' }}>Period</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>Value</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>Z-Score</th>
                      <th style={{ padding: '0.5rem', textAlign: 'left' }}>Severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anomalies.anomalies.map((a, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.5rem' }}>{a.period}</td>
                        <td style={{ padding: '0.5rem', textAlign: 'right' }}>{a.value.toFixed(2)}</td>
                        <td style={{ padding: '0.5rem', textAlign: 'right' }}>{a.zScore.toFixed(2)}</td>
                        <td style={{ padding: '0.5rem' }}>
                          <span style={{
                            padding: '0.25rem 0.5rem',
                            borderRadius: '0.25rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            background: a.severity === 'critical' ? '#fee2e2' : a.severity === 'high' ? '#fef3c7' : '#dbeafe',
                            color: a.severity === 'critical' ? '#991b1b' : a.severity === 'high' ? '#92400e' : '#1e40af',
                          }}>
                            {a.severity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'insights' && insights && (
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Actionable Insights</h3>
            {insights.insights.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {insights.insights.map((insight, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '1rem',
                      borderRadius: 'var(--radius)',
                      borderLeft: '4px solid',
                      borderColor: insight.severity === 'critical' ? '#dc2626' : insight.severity === 'high' ? '#f59e0b' : insight.severity === 'medium' ? '#3b82f6' : '#10b981',
                      background: insight.severity === 'critical' ? '#fef2f2' : insight.severity === 'high' ? '#fffbeb' : insight.severity === 'medium' ? '#eff6ff' : '#f0fdf4',
                    }}
                  >
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      {insight.title}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {insight.description}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', textAlign: 'center', color: 'var(--text-muted)' }}>
                No insights available
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
