/**
 * User Behavior Tracking
 * Heatmap tracking, session recording, and user behavior analysis
 */

import React, { useState, useEffect } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Monitoring.css'

export default function UserBehavior() {
  const { activeSite } = useSite()
  const [heatmapData, setHeatmapData] = useState([])
  const [behaviorData, setBehaviorData] = useState([])
  const [selectedPage, setSelectedPage] = useState('')
  const [showHeatmapForm, setShowHeatmapForm] = useState(false)
  const [showBehaviorForm, setShowBehaviorForm] = useState(false)
  const [stats, setStats] = useState(null)
  const [heatmapForm, setHeatmapForm] = useState({
    page: '',
    clickX: '',
    clickY: '',
    elementId: '',
    elementText: '',
    notes: '',
  })
  const [behaviorForm, setBehaviorForm] = useState({
    sessionId: '',
    eventType: 'page_view',
    page: '',
    duration: '',
    notes: '',
  })

  useEffect(() => {
    if (activeSite) {
      fetchHeatmapData()
      fetchBehaviorData()
      fetchStats()
    }
  }, [activeSite, selectedPage])

  const fetchHeatmapData = async () => {
    try {
      const params = new URLSearchParams({
        siteId: activeSite.id,
        ...(selectedPage && { page: selectedPage }),
      })

      const response = await authFetch(`${API_BASE}/api/monitoring/heatmap?${params}`)
      const data = await response.json()
      setHeatmapData(data)
    } catch (error) {
      console.error('Error fetching heatmap data:', error)
    }
  }

  const fetchBehaviorData = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/user-behavior?siteId=${activeSite.id}`)
      const data = await response.json()
      setBehaviorData(data)
    } catch (error) {
      console.error('Error fetching behavior data:', error)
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

  const handleHeatmapChange = (e) => {
    const { name, value } = e.target
    setHeatmapForm(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleBehaviorChange = (e) => {
    const { name, value } = e.target
    setBehaviorForm(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleHeatmapSubmit = async (e) => {
    e.preventDefault()

    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/heatmap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          ...heatmapForm,
          clickX: heatmapForm.clickX ? parseInt(heatmapForm.clickX) : null,
          clickY: heatmapForm.clickY ? parseInt(heatmapForm.clickY) : null,
        }),
      })

      if (response.ok) {
        setShowHeatmapForm(false)
        setHeatmapForm({
          page: '',
          clickX: '',
          clickY: '',
          elementId: '',
          elementText: '',
          notes: '',
        })
        fetchHeatmapData()
        fetchStats()
      }
    } catch (error) {
      console.error('Error saving heatmap data:', error)
    }
  }

  const handleBehaviorSubmit = async (e) => {
    e.preventDefault()

    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/user-behavior`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          ...behaviorForm,
          duration: behaviorForm.duration ? parseInt(behaviorForm.duration) : null,
        }),
      })

      if (response.ok) {
        setShowBehaviorForm(false)
        setBehaviorForm({
          sessionId: '',
          eventType: 'page_view',
          page: '',
          duration: '',
          notes: '',
        })
        fetchBehaviorData()
        fetchStats()
      }
    } catch (error) {
      console.error('Error saving behavior data:', error)
    }
  }

  const getEventIcon = (eventType) => {
    const icons = {
      page_view: '👁️',
      click: '🖱️',
      scroll: '📜',
      form_submit: '📝',
      video_play: '▶️',
      download: '📥',
      exit: '🚪',
    }
    return icons[eventType] || '📊'
  }

  if (!activeSite) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Please select a site</div>
  }

  return (
    <div className="monitoring-container">
      <div className="monitoring-header">
        <h1>🔥 User Behavior & Heatmap Tracking</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-primary" onClick={() => setShowHeatmapForm(true)}>
            + Add Heatmap Click
          </button>
          <button className="btn-primary" onClick={() => setShowBehaviorForm(true)}>
            + Add Behavior Event
          </button>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.heatmap.total_clicks?.toLocaleString() || '0'}</div>
            <div className="stat-label">Total Clicks</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.heatmap.pages_tracked || '0'}</div>
            <div className="stat-label">Pages Tracked</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.userBehavior.total_sessions || '0'}</div>
            <div className="stat-label">Sessions</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.userBehavior.total_events?.toLocaleString() || '0'}</div>
            <div className="stat-label">Total Events</div>
          </div>
        </div>
      )}

      {/* Heatmap Section */}
      <div className="monitoring-section">
        <h2>🔥 Heatmap Data</h2>
        <div className="filters">
          <input
            type="text"
            placeholder="Filter by page..."
            value={selectedPage}
            onChange={(e) => setSelectedPage(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
          />
        </div>

        {heatmapData.length === 0 ? (
          <div className="empty-state">No heatmap data yet</div>
        ) : (
          <table className="monitoring-table">
            <thead>
              <tr>
                <th>Page</th>
                <th>Element</th>
                <th>Position (X, Y)</th>
                <th>Tracked Date</th>
              </tr>
            </thead>
            <tbody>
              {heatmapData.map(data => (
                <tr key={data.id}>
                  <td><strong>{data.page}</strong></td>
                  <td>{data.element_text || data.element_id || '-'}</td>
                  <td>{data.click_x}, {data.click_y}</td>
                  <td>{new Date(data.tracked_date).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* User Behavior Section */}
      <div className="monitoring-section">
        <h2>📊 User Behavior Events</h2>
        {behaviorData.length === 0 ? (
          <div className="empty-state">No behavior events yet</div>
        ) : (
          <table className="monitoring-table">
            <thead>
              <tr>
                <th>Session ID</th>
                <th>Event Type</th>
                <th>Page</th>
                <th>Duration (s)</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {behaviorData.map(data => (
                <tr key={data.id}>
                  <td><code style={{ fontSize: '0.85em' }}>{data.session_id.substring(0, 12)}...</code></td>
                  <td>
                    <span style={{ marginRight: '5px' }}>{getEventIcon(data.event_type)}</span>
                    {data.event_type}
                  </td>
                  <td>{data.page || '-'}</td>
                  <td>{data.duration || '-'}</td>
                  <td>{new Date(data.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Heatmap Form Modal */}
      {showHeatmapForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Add Heatmap Click</h2>
              <button className="btn-close" onClick={() => setShowHeatmapForm(false)}>×</button>
            </div>

            <form onSubmit={handleHeatmapSubmit} className="monitoring-form">
              <div className="form-group">
                <label>Page *</label>
                <input
                  type="text"
                  name="page"
                  value={heatmapForm.page}
                  onChange={handleHeatmapChange}
                  required
                  placeholder="e.g., /mycards"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Click X</label>
                  <input
                    type="number"
                    name="clickX"
                    value={heatmapForm.clickX}
                    onChange={handleHeatmapChange}
                    placeholder="e.g., 250"
                  />
                </div>

                <div className="form-group">
                  <label>Click Y</label>
                  <input
                    type="number"
                    name="clickY"
                    value={heatmapForm.clickY}
                    onChange={handleHeatmapChange}
                    placeholder="e.g., 150"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Element ID</label>
                <input
                  type="text"
                  name="elementId"
                  value={heatmapForm.elementId}
                  onChange={handleHeatmapChange}
                  placeholder="e.g., btn-add-card"
                />
              </div>

              <div className="form-group">
                <label>Element Text</label>
                <input
                  type="text"
                  name="elementText"
                  value={heatmapForm.elementText}
                  onChange={handleHeatmapChange}
                  placeholder="e.g., Add Card Button"
                />
              </div>

              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={heatmapForm.notes}
                  onChange={handleHeatmapChange}
                  placeholder="Additional notes"
                  rows="2"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">Add Click</button>
                <button type="button" className="btn-secondary" onClick={() => setShowHeatmapForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Behavior Form Modal */}
      {showBehaviorForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Add Behavior Event</h2>
              <button className="btn-close" onClick={() => setShowBehaviorForm(false)}>×</button>
            </div>

            <form onSubmit={handleBehaviorSubmit} className="monitoring-form">
              <div className="form-group">
                <label>Session ID *</label>
                <input
                  type="text"
                  name="sessionId"
                  value={behaviorForm.sessionId}
                  onChange={handleBehaviorChange}
                  required
                  placeholder="e.g., sess_123456"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Event Type *</label>
                  <select
                    name="eventType"
                    value={behaviorForm.eventType}
                    onChange={handleBehaviorChange}
                    required
                  >
                    <option value="page_view">Page View</option>
                    <option value="click">Click</option>
                    <option value="scroll">Scroll</option>
                    <option value="form_submit">Form Submit</option>
                    <option value="video_play">Video Play</option>
                    <option value="download">Download</option>
                    <option value="exit">Exit</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Duration (seconds)</label>
                  <input
                    type="number"
                    name="duration"
                    value={behaviorForm.duration}
                    onChange={handleBehaviorChange}
                    placeholder="e.g., 45"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Page</label>
                <input
                  type="text"
                  name="page"
                  value={behaviorForm.page}
                  onChange={handleBehaviorChange}
                  placeholder="e.g., /mycards"
                />
              </div>

              <div className="form-group">
                <label>Notes</label>
                <textarea
                  name="notes"
                  value={behaviorForm.notes}
                  onChange={handleBehaviorChange}
                  placeholder="Additional notes"
                  rows="2"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">Add Event</button>
                <button type="button" className="btn-secondary" onClick={() => setShowBehaviorForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
