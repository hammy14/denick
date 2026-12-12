/**
 * Google Search Console Monitoring
 * Monitor search performance, crawl errors, and Core Web Vitals
 */

import React, { useState, useEffect } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Monitoring.css'

export default function SearchConsole() {
  const { activeSite } = useSite()
  const [searchData, setSearchData] = useState([])
  const [days, setDays] = useState(30)
  const [showForm, setShowForm] = useState(false)
  const [stats, setStats] = useState(null)
  const [formData, setFormData] = useState({
    impressions: '',
    clicks: '',
    ctr: '',
    position: '',
    crawlErrors: '',
    indexedPages: '',
    notes: '',
  })

  useEffect(() => {
    if (activeSite) {
      fetchSearchData()
      fetchStats()
    }
  }, [activeSite, days])

  const fetchSearchData = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/search-console?siteId=${activeSite.id}&days=${days}`)
      const data = await response.json()
      setSearchData(data)
    } catch (error) {
      console.error('Error fetching search console data:', error)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/stats/${activeSite.id}`)
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/search-console`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          impressions: formData.impressions ? parseInt(formData.impressions) : null,
          clicks: formData.clicks ? parseInt(formData.clicks) : null,
          ctr: formData.ctr ? parseFloat(formData.ctr) : null,
          position: formData.position ? parseFloat(formData.position) : null,
          crawlErrors: formData.crawlErrors ? parseInt(formData.crawlErrors) : null,
          indexedPages: formData.indexedPages ? parseInt(formData.indexedPages) : null,
          notes: formData.notes,
        }),
      })

      if (response.ok) {
        setShowForm(false)
        setFormData({
          impressions: '',
          clicks: '',
          ctr: '',
          position: '',
          crawlErrors: '',
          indexedPages: '',
          notes: '',
        })
        fetchSearchData()
        fetchStats()
      }
    } catch (error) {
      console.error('Error saving search console data:', error)
    }
  }

  if (!activeSite) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Please select a site</div>
  }

  return (
    <div className="monitoring-container">
      <div className="monitoring-header">
        <h1>🔍 Google Search Console</h1>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          + Add Data
        </button>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.searchConsole.avg_impressions?.toLocaleString() || '-'}</div>
            <div className="stat-label">Avg Impressions</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.searchConsole.avg_clicks?.toLocaleString() || '-'}</div>
            <div className="stat-label">Avg Clicks</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.searchConsole.avg_ctr?.toFixed(2) || '-'}%</div>
            <div className="stat-label">Avg CTR</div>
          </div>
        </div>
      )}

      {/* Time Range Filter */}
      <div className="filters">
        <label>Time Range:</label>
        <select value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* Search Console Data */}
      <div className="monitoring-section">
        <h2>📈 Search Performance</h2>
        {searchData.length === 0 ? (
          <div className="empty-state">No search console data yet</div>
        ) : (
          <table className="monitoring-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Impressions</th>
                <th>Clicks</th>
                <th>CTR</th>
                <th>Avg Position</th>
                <th>Crawl Errors</th>
                <th>Indexed Pages</th>
              </tr>
            </thead>
            <tbody>
              {searchData.map(data => (
                <tr key={data.id}>
                  <td>{new Date(data.date).toLocaleDateString()}</td>
                  <td>{data.impressions?.toLocaleString() || '-'}</td>
                  <td>{data.clicks?.toLocaleString() || '-'}</td>
                  <td>{data.ctr ? `${data.ctr.toFixed(2)}%` : '-'}</td>
                  <td>{data.position ? data.position.toFixed(1) : '-'}</td>
                  <td>
                    {data.crawl_errors > 0 && (
                      <span style={{ color: '#f44336', fontWeight: 'bold' }}>
                        {data.crawl_errors}
                      </span>
                    )}
                  </td>
                  <td>{data.indexed_pages?.toLocaleString() || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Add Search Console Data</h2>
              <button className="btn-close" onClick={() => setShowForm(false)}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="monitoring-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Impressions</label>
                  <input
                    type="number"
                    name="impressions"
                    value={formData.impressions}
                    onChange={handleInputChange}
                    placeholder="e.g., 5000"
                  />
                </div>

                <div className="form-group">
                  <label>Clicks</label>
                  <input
                    type="number"
                    name="clicks"
                    value={formData.clicks}
                    onChange={handleInputChange}
                    placeholder="e.g., 250"
                  />
                </div>

                <div className="form-group">
                  <label>CTR (%)</label>
                  <input
                    type="number"
                    name="ctr"
                    value={formData.ctr}
                    onChange={handleInputChange}
                    placeholder="e.g., 5.0"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Avg Position</label>
                  <input
                    type="number"
                    name="position"
                    value={formData.position}
                    onChange={handleInputChange}
                    placeholder="e.g., 8.5"
                    step="0.1"
                  />
                </div>

                <div className="form-group">
                  <label>Crawl Errors</label>
                  <input
                    type="number"
                    name="crawlErrors"
                    value={formData.crawlErrors}
                    onChange={handleInputChange}
                    placeholder="e.g., 0"
                  />
                </div>

                <div className="form-group">
                  <label>Indexed Pages</label>
                  <input
                    type="number"
                    name="indexedPages"
                    value={formData.indexedPages}
                    onChange={handleInputChange}
                    placeholder="e.g., 500"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Additional notes"
                  rows="2"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">Add Data</button>
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
