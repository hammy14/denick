/**
 * Rank Tracking and Monitoring
 * Monitor keyword rankings, competitor rankings, and SERP features
 */

import React, { useState, useEffect } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Monitoring.css'

export default function RankTracking() {
  const { activeSite } = useSite()
  const [rankings, setRankings] = useState([])
  const [competitorRankings, setCompetitorRankings] = useState([])
  const [selectedKeyword, setSelectedKeyword] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [stats, setStats] = useState(null)
  const [formData, setFormData] = useState({
    keyword: '',
    rank: '',
    searchVolume: '',
    difficulty: '',
    url: '',
    notes: '',
  })
  const [competitorForm, setCompetitorForm] = useState({
    keyword: '',
    competitor: '',
    rank: '',
    url: '',
    notes: '',
  })

  useEffect(() => {
    if (activeSite) {
      fetchRankings()
      fetchStats()
    }
  }, [activeSite, selectedKeyword])

  const fetchRankings = async () => {
    try {
      const params = new URLSearchParams({
        siteId: activeSite.id,
        ...(selectedKeyword && { keyword: selectedKeyword }),
      })

      const response = await authFetch(`${API_BASE}/api/monitoring/rank-tracking?${params}`)
      const data = await response.json()
      setRankings(data)
    } catch (error) {
      console.error('Error fetching rankings:', error)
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

  const handleCompetitorChange = (e) => {
    const { name, value } = e.target
    setCompetitorForm(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/rank-tracking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          ...formData,
          rank: parseInt(formData.rank),
          searchVolume: formData.searchVolume ? parseInt(formData.searchVolume) : null,
          difficulty: formData.difficulty ? parseInt(formData.difficulty) : null,
        }),
      })

      if (response.ok) {
        setShowForm(false)
        setFormData({
          keyword: '',
          rank: '',
          searchVolume: '',
          difficulty: '',
          url: '',
          notes: '',
        })
        fetchRankings()
        fetchStats()
      }
    } catch (error) {
      console.error('Error saving ranking:', error)
    }
  }

  const handleCompetitorSubmit = async (e) => {
    e.preventDefault()

    try {
      const response = await authFetch(`${API_BASE}/api/monitoring/competitor-rankings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: activeSite.id,
          ...competitorForm,
          rank: parseInt(competitorForm.rank),
        }),
      })

      if (response.ok) {
        setCompetitorForm({
          keyword: '',
          competitor: '',
          rank: '',
          url: '',
          notes: '',
        })
        fetchRankings()
      }
    } catch (error) {
      console.error('Error saving competitor ranking:', error)
    }
  }

  const getRankColor = (rank) => {
    if (rank <= 3) return '#4CAF50'
    if (rank <= 10) return '#2196F3'
    if (rank <= 30) return '#FF9800'
    return '#f44336'
  }

  const getDifficultyColor = (difficulty) => {
    if (difficulty <= 20) return '#4CAF50'
    if (difficulty <= 50) return '#FF9800'
    return '#f44336'
  }

  if (!activeSite) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Please select a site</div>
  }

  return (
    <div className="monitoring-container">
      <div className="monitoring-header">
        <h1>🎯 Rank Tracking & Monitoring</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            + Add Ranking
          </button>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.rankTracking.total_keywords}</div>
            <div className="stat-label">Keywords Tracked</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.rankTracking.avg_rank?.toFixed(1) || '-'}</div>
            <div className="stat-label">Average Rank</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.rankTracking.best_rank || '-'}</div>
            <div className="stat-label">Best Rank</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <input
          type="text"
          placeholder="Filter by keyword..."
          value={selectedKeyword}
          onChange={(e) => setSelectedKeyword(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
        />
      </div>

      {/* Rankings Table */}
      <div className="monitoring-section">
        <h2>📊 Keyword Rankings</h2>
        {rankings.length === 0 ? (
          <div className="empty-state">No rankings tracked yet</div>
        ) : (
          <table className="monitoring-table">
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Rank</th>
                <th>Search Volume</th>
                <th>Difficulty</th>
                <th>URL</th>
                <th>Tracked Date</th>
              </tr>
            </thead>
            <tbody>
              {rankings.map(ranking => (
                <tr key={ranking.id}>
                  <td><strong>{ranking.keyword}</strong></td>
                  <td>
                    <span
                      style={{
                        background: getRankColor(ranking.rank),
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontWeight: 'bold',
                      }}
                    >
                      #{ranking.rank}
                    </span>
                  </td>
                  <td>{ranking.search_volume?.toLocaleString() || '-'}</td>
                  <td>
                    {ranking.difficulty && (
                      <span
                        style={{
                          background: getDifficultyColor(ranking.difficulty),
                          color: 'white',
                          padding: '4px 12px',
                          borderRadius: '4px',
                        }}
                      >
                        {ranking.difficulty}
                      </span>
                    )}
                  </td>
                  <td>
                    {ranking.url && (
                      <a href={ranking.url} target="_blank" rel="noopener noreferrer" style={{ color: '#2196F3' }}>
                        View
                      </a>
                    )}
                  </td>
                  <td>{new Date(ranking.tracked_date).toLocaleDateString()}</td>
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
              <h2>Add Keyword Ranking</h2>
              <button className="btn-close" onClick={() => setShowForm(false)}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="monitoring-form">
              <div className="form-group">
                <label>Keyword *</label>
                <input
                  type="text"
                  name="keyword"
                  value={formData.keyword}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., sports cards price"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Rank *</label>
                  <input
                    type="number"
                    name="rank"
                    value={formData.rank}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., 5"
                  />
                </div>

                <div className="form-group">
                  <label>Search Volume</label>
                  <input
                    type="number"
                    name="searchVolume"
                    value={formData.searchVolume}
                    onChange={handleInputChange}
                    placeholder="e.g., 1200"
                  />
                </div>

                <div className="form-group">
                  <label>Difficulty</label>
                  <input
                    type="number"
                    name="difficulty"
                    value={formData.difficulty}
                    onChange={handleInputChange}
                    placeholder="e.g., 45"
                    min="0"
                    max="100"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>URL</label>
                <input
                  type="url"
                  name="url"
                  value={formData.url}
                  onChange={handleInputChange}
                  placeholder="https://..."
                />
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
                <button type="submit" className="btn-primary">Add Ranking</button>
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
