import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useSite } from '../../context/SiteContext'
import { useToast } from '../../components/Toast'

const API = `${API_BASE}/api/sites`

export default function EnvironmentViewer() {
  const { activeSite } = useSite()
  const [envData, setEnvData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(null)
  const showToast = useToast()

  async function loadEnvironment() {
    if (!activeSite) return
    setLoading(true)
    try {
      const res = await authFetch(`${API}/${activeSite.id}/environment`)
      if (res.ok) {
        const data = await res.json()
        setEnvData(data)
      } else {
        showToast('Failed to load environment', 'error')
      }
    } catch (err) {
      console.error('Failed to load environment:', err)
      showToast('Error loading environment', 'error')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadEnvironment()
  }, [activeSite])

  function copyToClipboard(text, label) {
    navigator.clipboard.writeText(text)
    setCopied(label)
    showToast(`Copied ${label}`, 'success')
    setTimeout(() => setCopied(null), 2000)
  }

  if (!activeSite) {
    return (
      <div className="opp-section">
        <div className="opp-empty">Please select a site to view environment configuration.</div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="opp-section">
        <div className="opp-loading">Loading environment configuration...</div>
      </div>
    )
  }

  if (!envData) {
    return (
      <div className="opp-section">
        <div className="opp-header">
          <h3>⚙️ Environment Configuration</h3>
          <button className="btn-save" onClick={loadEnvironment}>Refresh</button>
        </div>
        <div className="opp-empty">No environment data available for {activeSite.name}.</div>
      </div>
    )
  }

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>⚙️ Environment Configuration — {activeSite.name}</h3>
        <button className="btn-save" onClick={loadEnvironment}>Refresh</button>
      </div>

      {/* API URLs */}
      {envData.apiUrls && Object.keys(envData.apiUrls).length > 0 && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-3)' }}>🔗 API URLs</h4>
          <div className="opp-table-wrap">
            <table className="opp-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>URL</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(envData.apiUrls).map(([service, url]) => (
                  <tr key={service}>
                    <td style={{ fontWeight: 600 }}>{service}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{url}</td>
                    <td>
                      <span className="badge" style={{ background: 'var(--green)22', color: 'var(--green)' }}>✓ Active</span>
                    </td>
                    <td>
                      <button
                        className="row-hover-btn"
                        onClick={() => copyToClipboard(url, service)}
                        style={{ color: copied === service ? 'var(--green)' : 'var(--blue)' }}
                      >
                        {copied === service ? '✓ Copied' : '📋 Copy'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Database Info */}
      {envData.database && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-3)' }}>🗄️ Database Configuration</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--sp-3)' }}>
            {Object.entries(envData.database).map(([key, value]) => (
              <div key={key} className="home-card" style={{ padding: 'var(--sp-3)' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-1)' }}>
                  {key.replace(/_/g, ' ')}
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text)', wordBreak: 'break-all', marginBottom: 'var(--sp-2)' }}>
                  {value}
                </div>
                <button
                  className="row-hover-btn"
                  onClick={() => copyToClipboard(String(value), key)}
                  style={{ fontSize: '0.75rem', color: copied === key ? 'var(--green)' : 'var(--blue)' }}
                >
                  {copied === key ? '✓ Copied' : '📋 Copy'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feature Flags */}
      {envData.featureFlags && Object.keys(envData.featureFlags).length > 0 && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-3)' }}>🚀 Feature Flags</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--sp-3)' }}>
            {Object.entries(envData.featureFlags).map(([flag, enabled]) => (
              <div key={flag} className="home-card" style={{ padding: 'var(--sp-3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{flag}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {enabled ? 'Enabled' : 'Disabled'}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '1.2rem',
                    color: enabled ? 'var(--green)' : 'var(--text-muted)',
                  }}
                >
                  {enabled ? '✓' : '✕'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Environment Variables */}
      {envData.variables && Object.keys(envData.variables).length > 0 && (
        <div style={{ marginBottom: 'var(--sp-6)' }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-3)' }}>📝 Environment Variables</h4>
          <div className="opp-table-wrap">
            <table className="opp-table">
              <thead>
                <tr>
                  <th>Variable</th>
                  <th>Value</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(envData.variables).map(([key, value]) => (
                  <tr key={key}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.8rem' }}>{key}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)', wordBreak: 'break-all', maxWidth: 400 }}>
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </td>
                    <td>
                      <button
                        className="row-hover-btn"
                        onClick={() => copyToClipboard(typeof value === 'object' ? JSON.stringify(value) : String(value), key)}
                        style={{ fontSize: '0.75rem', color: copied === key ? 'var(--green)' : 'var(--blue)' }}
                      >
                        {copied === key ? '✓ Copied' : '📋 Copy'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Server Info */}
      {envData.serverInfo && (
        <div>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-3)' }}>💻 Server Information</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--sp-3)' }}>
            {Object.entries(envData.serverInfo).map(([key, value]) => (
              <div key={key} className="home-card" style={{ padding: 'var(--sp-3)' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 'var(--sp-1)' }}>
                  {key.replace(/_/g, ' ')}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text)', wordBreak: 'break-all' }}>
                  {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
