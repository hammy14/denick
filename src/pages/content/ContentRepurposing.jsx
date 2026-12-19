/**
 * Content Repurposing Strategy Management
 * Manage content repurposing, track formats, and plan repurposing campaigns
 */

import React, { useState, useEffect } from 'react'
import './ContentRepurposing.css'

export default function ContentRepurposing() {
  const [repurposingEntries, setRepurposingEntries] = useState([])
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPlatform, setFilterPlatform] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [stats, setStats] = useState(null)
  const [formData, setFormData] = useState({
    original_content_id: '',
    original_title: '',
    repurpose_type: 'video',
    repurposed_title: '',
    description: '',
    status: 'planned',
    publish_date: '',
    platform: '',
    notes: '',
  })

  // Fetch repurposing entries
  useEffect(() => {
    fetchRepurposingEntries()
    fetchStats()
  }, [filterType, filterStatus, filterPlatform])

  const fetchRepurposingEntries = async () => {
    try {
      const params = new URLSearchParams({
        ...(filterType && { type: filterType }),
        ...(filterStatus && { status: filterStatus }),
        ...(filterPlatform && { platform: filterPlatform }),
      })

      const response = await fetch(`/api/content-calendar/repurposing/list?${params}`)
      const data = await response.json()
      setRepurposingEntries(data)
    } catch (error) {
      console.error('Error fetching repurposing entries:', error)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/content-calendar/repurposing/stats/overview')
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
      const url = editingId
        ? `/api/content-calendar/repurposing/${editingId}`
        : '/api/content-calendar/repurposing/create'
      const method = editingId ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        setShowForm(false)
        setEditingId(null)
        setFormData({
          original_content_id: '',
          original_title: '',
          repurpose_type: 'video',
          repurposed_title: '',
          description: '',
          status: 'planned',
          publish_date: '',
          platform: '',
          notes: '',
        })
        fetchRepurposingEntries()
        fetchStats()
      }
    } catch (error) {
      console.error('Error saving repurposing entry:', error)
    }
  }

  const handleEdit = (entry) => {
    setFormData(entry)
    setEditingId(entry.id)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this entry?')) {
      try {
        const response = await fetch(`/api/content-calendar/repurposing/${id}`, {
          method: 'DELETE',
        })

        if (response.ok) {
          fetchRepurposingEntries()
          fetchStats()
        }
      } catch (error) {
        console.error('Error deleting repurposing entry:', error)
      }
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({
      original_content_id: '',
      original_title: '',
      repurpose_type: 'video',
      repurposed_title: '',
      description: '',
      status: 'planned',
      publish_date: '',
      platform: '',
      notes: '',
    })
  }

  const getStatusColor = (status) => {
    const colors = {
      planned: '#2196F3',
      in_progress: '#FF9800',
      review: '#9C27B0',
      published: '#4CAF50',
      archived: '#757575',
    }
    return colors[status] || '#999'
  }

  const getRepurposeIcon = (type) => {
    const icons = {
      video: '🎥',
      infographic: '📊',
      webinar: '🎓',
      'social-series': '📱',
      'email-series': '📧',
      downloadable: '📥',
      podcast: '🎙️',
      presentation: '🎯',
      'case-study': '📋',
      interactive: '🎮',
    }
    return icons[type] || '🔄'
  }

  const repurposingStrategies = [
    {
      name: 'Blog to Video',
      description: 'Convert blog posts into video content',
      icon: '📝→🎥',
      formats: ['YouTube', 'TikTok', 'Instagram Reels'],
    },
    {
      name: 'Blog to Infographic',
      description: 'Create infographics from blog data',
      icon: '📝→📊',
      formats: ['Pinterest', 'LinkedIn', 'Twitter'],
    },
    {
      name: 'Blog to Webinar',
      description: 'Develop webinars from blog topics',
      icon: '📝→🎓',
      formats: ['Zoom', 'YouTube Live', 'LinkedIn Live'],
    },
    {
      name: 'Blog to Social Series',
      description: 'Break blog into social media posts',
      icon: '📝→📱',
      formats: ['Twitter', 'LinkedIn', 'Facebook'],
    },
    {
      name: 'Blog to Email Series',
      description: 'Create email campaigns from blog content',
      icon: '📝→📧',
      formats: ['Email Newsletter', 'Drip Campaign'],
    },
    {
      name: 'Blog to Downloadable',
      description: 'Convert to PDF guides or checklists',
      icon: '📝→📥',
      formats: ['PDF Guide', 'Checklist', 'Template'],
    },
  ]

  return (
    <div className="content-repurposing">
      <div className="repurposing-header">
        <h1>🔄 Content Repurposing Strategy</h1>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          + Add Repurposing
        </button>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.overview.total_repurposed}</div>
            <div className="stat-label">Total Repurposed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.overview.published}</div>
            <div className="stat-label">Published</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.overview.in_progress}</div>
            <div className="stat-label">In Progress</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.overview.planned}</div>
            <div className="stat-label">Planned</div>
          </div>
        </div>
      )}

      {/* Repurposing Strategies */}
      <div className="strategies-section">
        <h2>📋 Repurposing Strategies</h2>
        <div className="strategies-grid">
          {repurposingStrategies.map((strategy, index) => (
            <div key={index} className="strategy-card">
              <div className="strategy-icon">{strategy.icon}</div>
              <h3>{strategy.name}</h3>
              <p>{strategy.description}</p>
              <div className="formats">
                {strategy.formats.map((format, i) => (
                  <span key={i} className="format-tag">{format}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="filters">
        <div className="filter-group">
          <label>Type:</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">All</option>
            <option value="video">Video</option>
            <option value="infographic">Infographic</option>
            <option value="webinar">Webinar</option>
            <option value="social-series">Social Series</option>
            <option value="email-series">Email Series</option>
            <option value="downloadable">Downloadable</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All</option>
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="published">Published</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Platform:</label>
          <select value={filterPlatform} onChange={(e) => setFilterPlatform(e.target.value)}>
            <option value="">All</option>
            <option value="YouTube">YouTube</option>
            <option value="TikTok">TikTok</option>
            <option value="Instagram">Instagram</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Twitter">Twitter</option>
            <option value="Email">Email</option>
          </select>
        </div>
      </div>

      {/* Repurposing Entries */}
      <div className="repurposing-entries">
        {repurposingEntries.length === 0 ? (
          <div className="empty-state">
            <p>No repurposing entries found for the selected filters.</p>
          </div>
        ) : (
          <table className="entries-table">
            <thead>
              <tr>
                <th>Original Content</th>
                <th>Type</th>
                <th>Repurposed Title</th>
                <th>Platform</th>
                <th>Status</th>
                <th>Publish Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {repurposingEntries.map(entry => (
                <tr key={entry.id}>
                  <td className="original-cell">
                    <strong>{entry.original_title}</strong>
                  </td>
                  <td className="type-cell">
                    <span className="type-icon">{getRepurposeIcon(entry.repurpose_type)}</span>
                    {entry.repurpose_type}
                  </td>
                  <td className="title-cell">
                    <strong>{entry.repurposed_title}</strong>
                    {entry.description && <p className="description">{entry.description}</p>}
                  </td>
                  <td>{entry.platform || '-'}</td>
                  <td>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(entry.status) }}
                    >
                      {entry.status}
                    </span>
                  </td>
                  <td>{entry.publish_date ? new Date(entry.publish_date).toLocaleDateString() : '-'}</td>
                  <td className="actions-cell">
                    <button
                      className="btn-small btn-edit"
                      onClick={() => handleEdit(entry)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn-small btn-delete"
                      onClick={() => handleDelete(entry.id)}
                    >
                      Delete
                    </button>
                  </td>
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
              <h2>{editingId ? 'Edit Repurposing' : 'Add New Repurposing'}</h2>
              <button className="btn-close" onClick={handleCancel}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="repurposing-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Original Content ID</label>
                  <input
                    type="text"
                    name="original_content_id"
                    value={formData.original_content_id}
                    onChange={handleInputChange}
                    placeholder="e.g., 123"
                  />
                </div>

                <div className="form-group">
                  <label>Original Title</label>
                  <input
                    type="text"
                    name="original_title"
                    value={formData.original_title}
                    onChange={handleInputChange}
                    placeholder="Original content title"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Repurpose Type *</label>
                  <select
                    name="repurpose_type"
                    value={formData.repurpose_type}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="video">Video</option>
                    <option value="infographic">Infographic</option>
                    <option value="webinar">Webinar</option>
                    <option value="social-series">Social Series</option>
                    <option value="email-series">Email Series</option>
                    <option value="downloadable">Downloadable</option>
                    <option value="podcast">Podcast</option>
                    <option value="presentation">Presentation</option>
                    <option value="case-study">Case Study</option>
                    <option value="interactive">Interactive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Platform</label>
                  <select
                    name="platform"
                    value={formData.platform}
                    onChange={handleInputChange}
                  >
                    <option value="">Select Platform</option>
                    <option value="YouTube">YouTube</option>
                    <option value="TikTok">TikTok</option>
                    <option value="Instagram">Instagram</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Twitter">Twitter</option>
                    <option value="Email">Email</option>
                    <option value="Website">Website</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Repurposed Title *</label>
                <input
                  type="text"
                  name="repurposed_title"
                  value={formData.repurposed_title}
                  onChange={handleInputChange}
                  required
                  placeholder="Title for repurposed content"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe the repurposed content"
                  rows="3"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                  >
                    <option value="planned">Planned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">Review</option>
                    <option value="published">Published</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Publish Date</label>
                  <input
                    type="datetime-local"
                    name="publish_date"
                    value={formData.publish_date}
                    onChange={handleInputChange}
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
                <button type="submit" className="btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn-secondary" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
