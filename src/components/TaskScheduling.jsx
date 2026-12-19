import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

/**
 * Task Scheduling & Deadlines Component
 * Phase 7 Task 718: Set and manage task deadlines
 * 
 * Features:
 * - Set start dates and due dates for tasks
 * - Display deadline indicators
 * - Show overdue tasks
 * - Show upcoming deadlines
 * - Estimated duration tracking
 */

export default function TaskScheduling({ onClose }) {
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('all') // all, overdue, upcoming, today
  const [loading, setLoading] = useState(true)
  const [editingTask, setEditingTask] = useState(null)
  const [formData, setFormData] = useState({
    startDate: '',
    dueDate: '',
    estimatedDays: '',
  })

  useEffect(() => {
    loadTasks()
  }, [])

  const loadTasks = async () => {
    try {
      const response = await authFetch(`${API}/pt/tasks`)
      if (response.ok) {
        const data = await response.json()
        setTasks(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error('Error loading tasks:', err)
    }
    setLoading(false)
  }

  const getDeadlineStatus = (task) => {
    if (!task.due_date) return 'no-deadline'

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const dueDate = new Date(task.due_date)
    dueDate.setHours(0, 0, 0, 0)

    const diffTime = dueDate - today
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return 'overdue'
    if (diffDays === 0) return 'today'
    if (diffDays <= 3) return 'urgent'
    if (diffDays <= 7) return 'soon'
    return 'upcoming'
  }

  const getStatusColor = (status) => {
    const colors = {
      'overdue': '#ef4444',
      'today': '#f97316',
      'urgent': '#eab308',
      'soon': '#3b82f6',
      'upcoming': '#10b981',
      'no-deadline': '#9ca3af',
    }
    return colors[status] || '#9ca3af'
  }

  const getStatusLabel = (status) => {
    const labels = {
      'overdue': '🔴 Overdue',
      'today': '🟠 Due Today',
      'urgent': '🟡 Due Soon (3 days)',
      'soon': '🔵 Due This Week',
      'upcoming': '🟢 Upcoming',
      'no-deadline': '⚪ No Deadline',
    }
    return labels[status] || status
  }

  const filteredTasks = tasks.filter(task => {
    const status = getDeadlineStatus(task)
    switch (filter) {
      case 'overdue':
        return status === 'overdue'
      case 'upcoming':
        return ['today', 'urgent', 'soon'].includes(status)
      case 'today':
        return status === 'today'
      default:
        return true
    }
  })

  const handleEditTask = (task) => {
    setEditingTask(task.id)
    setFormData({
      startDate: task.start_date ? task.start_date.split('T')[0] : '',
      dueDate: task.due_date ? task.due_date.split('T')[0] : '',
      estimatedDays: task.estimated_days || '',
    })
  }

  const handleSaveSchedule = async () => {
    try {
      const response = await authFetch(`${API}/pt/tasks/${editingTask}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_date: formData.startDate || null,
          due_date: formData.dueDate || null,
          estimated_days: formData.estimatedDays ? parseInt(formData.estimatedDays) : null,
        }),
      })

      if (response.ok) {
        loadTasks()
        setEditingTask(null)
      }
    } catch (err) {
      console.error('Error saving schedule:', err)
    }
  }

  const getDaysUntilDue = (dueDate) => {
    if (!dueDate) return null
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(dueDate)
    due.setHours(0, 0, 0, 0)
    const diffTime = due - today
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  if (loading) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}>
        <div style={{
          background: 'white',
          borderRadius: 8,
          padding: '2rem',
          textAlign: 'center',
        }}>
          Loading tasks...
        </div>
      </div>
    )
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: '900px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>📅 Task Scheduling & Deadlines</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {editingTask ? (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>Edit Task Schedule</h3>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Start Date
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Estimated Duration (days)
              </label>
              <input
                type="number"
                value={formData.estimatedDays}
                onChange={(e) => setFormData({ ...formData, estimatedDays: e.target.value })}
                placeholder="e.g., 5"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setEditingTask(null)} style={{
                padding: '0.5rem 1rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}>
                Cancel
              </button>
              <button onClick={handleSaveSchedule} style={{
                padding: '0.5rem 1rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Save Schedule
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {['all', 'overdue', 'upcoming', 'today'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    background: filter === f ? 'var(--blue)' : 'var(--gray-100)',
                    color: filter === f ? 'white' : 'var(--text-muted)',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {f === 'all' && 'All Tasks'}
                  {f === 'overdue' && '🔴 Overdue'}
                  {f === 'upcoming' && '📅 Upcoming'}
                  {f === 'today' && '🟠 Today'}
                </button>
              ))}
            </div>

            {filteredTasks.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                No tasks match the selected filter.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {filteredTasks.map(task => {
                  const status = getDeadlineStatus(task)
                  const daysUntil = getDaysUntilDue(task.due_date)

                  return (
                    <div key={task.id} style={{
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '1rem',
                      background: 'white',
                      borderLeft: `4px solid ${getStatusColor(status)}`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem' }}>
                            #{task.id} {task.title}
                          </h4>
                          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {task.description}
                          </p>
                        </div>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.3rem 0.6rem',
                          background: getStatusColor(status),
                          color: 'white',
                          borderRadius: 3,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}>
                          {getStatusLabel(status)}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                        <div>
                          <strong>Start:</strong> {formatDate(task.start_date)}
                        </div>
                        <div>
                          <strong>Due:</strong> {formatDate(task.due_date)}
                          {daysUntil !== null && (
                            <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>
                              ({daysUntil > 0 ? `${daysUntil} days left` : daysUntil === 0 ? 'Today' : `${Math.abs(daysUntil)} days overdue`})
                            </span>
                          )}
                        </div>
                        {task.estimated_days && (
                          <div>
                            <strong>Estimated:</strong> {task.estimated_days} days
                          </div>
                        )}
                      </div>

                      <button onClick={() => handleEditTask(task)} style={{
                        padding: '0.4rem 0.8rem',
                        background: 'var(--blue)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 3,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}>
                        Edit Schedule
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
