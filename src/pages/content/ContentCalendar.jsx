/**
 * Content Calendar Management
 * Manage content calendar, publishing schedule, and seasonal planning
 */

import React, { useState, useEffect } from 'react'
import './ContentCalendar.css'

export default function ContentCalendar() {
  const [calendarEntries, setCalendarEntries] = useState([])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [stats, setStats] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    content_type: 'blog',
    publish_date: '',
    status: 'planned',
    category: '',
    keywords: '',
    target_audience: '',
    notes: '',
  })

  // Fetch calendar entries
  useEffect(() => {
    fetchCalendarEntries()
    fetchStats()
  }, [selectedMonth, selectedYear, filterStatus, filterType])

  const fetchCalendarEntries = async () => {
    try {
      const params = new URLSearchParams({
        month: selectedMonth,
        year: selectedYear,
        ...(filterStatus && { status: filterStatus }),
        ...(filterType && { type: filterType }),
      })

      const response = await fetch(`/api/content-calendar?${params}`)
      const data = await response.json()
      setCalendarEntries(data)
    } catch (error) {
      console.error('Error fetching calendar entries:', error)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/content-calendar/stats/overview')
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
        ? `/api/content-calendar/${editingId}`
        : '/api/content-calendar'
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
          title: '',
          description: '',
          content_type: 'blog',
          publish_date: '',
          status: 'planned',
          category: '',
          keywords: '',
          target_audience: '',
          notes: '',
        })
        fetchCalendarEntries()
        fetchStats()
      }
    } catch (error) {
      console.error('Error saving calendar entry:', error)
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
        const response = await fetch(`/api/content-calendar/${id}`, {
          method: 'DELETE',
        })

        if (response.ok) {
          fetchCalendarEntries()
          fetchStats()
        }
      } catch (error) {
        console.error('Error deleting calendar entry:', error)
      }
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({
      title: '',
      description: '',
      content_type: 'blog',
      publish_date: '',
      status: 'planned',
      category: '',
      keywords: '',
      target_audience: '',
      notes: '',
    })
  }

  const getStatusColor = (status) => {
    const colors = {
      draft: '#999',
      planned: '#2196F3',
      scheduled: '#FF9800',
      published: '#4CAF50',
      archived: '#757575',
    }
    return colors[status] || '#999'
  }

  const getContentTypeIcon = (type) => {
    const icons = {
      blog: '📝',
      video: '🎥',
      infographic: '📊',
      webinar: '🎓',
      social: '📱',
      email: '📧',
      guide: '📖',
      'case-study': '📋',
      whitepaper: '📄',
      podcast: '🎙️',
    }
    return icons[type] || '📄'
  }

  return (
    <div className="content-calendar">
      <div className="calendar-header">
        <h1>📅 Content Calendar</h1>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          + Add Content
        </button>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.overview.total_entries}</div>
            <div className="stat-label">Total Entries</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.overview.published}</div>
            <div className="stat-label">Published</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.overview.scheduled}</div>
            <div className="stat-label">Scheduled</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.overview.planned}</div>
            <div className="stat-label">Planned</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <div className="filter-group">
          <label>Month:</label>
          <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i).toLocaleString('default', { month: 'long' })}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Year:</label>
          <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
            {Array.from({ length: 3 }, (_, i) => {
              const year = new Date().getFullYear() - 1 + i
              return (
                <option key={year} value={year}>
                  {year}
                </option>
              )
            })}
          </select>
        </div>

        <div className="filter-group">
          <label>Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="planned">Planned</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Type:</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">All</option>
            <option value="blog">Blog</option>
            <option value="video">Video</option>
            <option value="infographic">Infographic</option>
            <option value="webinar">Webinar</option>
            <option value="social">Social</option>
          </select>
        </div>
      </div>

      {/* Calendar Entries */}
      <div className="calendar-entries">
        {calendarEntries.length === 0 ? (
          <div className="empty-state">
            <p>No content entries found for the selected filters.</p>
          </div>
        ) : (
          <table className="entries-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Publish Date</th>
                <th>Status</th>
                <th>Category</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {calendarEntries.map(entry => (
                <tr key={entry.id}>
                  <td className="type-cell">
                    <span className="type-icon">{getContentTypeIcon(entry.content_type)}</span>
                    {entry.content_type}
                  </td>
                  <td className="title-cell">
                    <strong>{entry.title}</strong>
                    {entry.description && <p className="description">{entry.description}</p>}
                  </td>
                  <td>{new Date(entry.publish_date).toLocaleDateString()}</td>
                  <td>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(entry.status) }}
                    >
                      {entry.status}
                    </span>
                  </td>
                  <td>{entry.category || '-'}</td>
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
              <h2>{editingId ? 'Edit Content' : 'Add New Content'}</h2>
              <button className="btn-close" onClick={handleCancel}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="content-form">
              <div className="form-group">
                <label>Title *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter content title"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter content description"
                  rows="3"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Content Type *</label>
                  <select
                    name="content_type"
                    value={formData.content_type}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="blog">Blog</option>
                    <option value="video">Video</option>
                    <option value="infographic">Infographic</option>
                    <option value="webinar">Webinar</option>
                    <option value="social">Social</option>
                    <option value="email">Email</option>
                    <option value="guide">Guide</option>
                    <option value="case-study">Case Study</option>
                    <option value="whitepaper">Whitepaper</option>
                    <option value="podcast">Podcast</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Publish Date *</label>
                  <input
                    type="datetime-local"
                    name="publish_date"
                    value={formData.publish_date}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                  >
                    <option value="draft">Draft</option>
                    <option value="planned">Planned</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="published">Published</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <input
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    placeholder="e.g., SEO, Marketing"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Keywords</label>
                <input
                  type="text"
                  name="keywords"
                  value={formData.keywords}
                  onChange={handleInputChange}
                  placeholder="Comma-separated keywords"
                />
              </div>

              <div className="form-group">
                <label>Target Audience</label>
                <input
                  type="text"
                  name="target_audience"
                  value={formData.target_audience}
                  onChange={handleInputChange}
                  placeholder="e.g., Collectors, Investors"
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
