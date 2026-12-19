import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

/**
 * Recurring Tasks Component
 * Phase 7 Task 719: Create repeating task patterns
 * 
 * Features:
 * - Create recurring task templates
 * - Support daily, weekly, monthly, custom patterns
 * - Track recurrence history
 * - Manage active recurring tasks
 */

export default function RecurringTasks({ onClose }) {
  const [recurringTasks, setRecurringTasks] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    recurrencePattern: 'weekly', // daily, weekly, monthly, custom
    recurrenceInterval: 1,
    daysOfWeek: [], // for weekly
    dayOfMonth: 1, // for monthly
    enabled: true,
  })

  // Load recurring tasks from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recurringTasks')
    if (saved) {
      setRecurringTasks(JSON.parse(saved))
    }
  }, [])

  const saveRecurringTasks = (tasks) => {
    localStorage.setItem('recurringTasks', JSON.stringify(tasks))
    setRecurringTasks(tasks)
  }

  const handleAddTask = () => {
    setEditingTask(null)
    setFormData({
      title: '',
      description: '',
      recurrencePattern: 'weekly',
      recurrenceInterval: 1,
      daysOfWeek: [],
      dayOfMonth: 1,
      enabled: true,
    })
    setShowForm(true)
  }

  const handleEditTask = (task) => {
    setEditingTask(task.id)
    setFormData(task)
    setShowForm(true)
  }

  const handleSaveTask = () => {
    if (!formData.title.trim()) {
      alert('Task title is required')
      return
    }

    let updated
    if (editingTask) {
      updated = recurringTasks.map(t => t.id === editingTask ? { ...formData, id: editingTask } : t)
    } else {
      updated = [...recurringTasks, { ...formData, id: Date.now(), createdAt: new Date().toISOString() }]
    }

    saveRecurringTasks(updated)
    setShowForm(false)
    setFormData({
      title: '',
      description: '',
      recurrencePattern: 'weekly',
      recurrenceInterval: 1,
      daysOfWeek: [],
      dayOfMonth: 1,
      enabled: true,
    })
  }

  const handleDeleteTask = (taskId) => {
    if (confirm('Delete this recurring task?')) {
      saveRecurringTasks(recurringTasks.filter(t => t.id !== taskId))
    }
  }

  const handleToggleTask = (taskId) => {
    const updated = recurringTasks.map(t =>
      t.id === taskId ? { ...t, enabled: !t.enabled } : t
    )
    saveRecurringTasks(updated)
  }

  const toggleDayOfWeek = (day) => {
    const updated = formData.daysOfWeek.includes(day)
      ? formData.daysOfWeek.filter(d => d !== day)
      : [...formData.daysOfWeek, day]
    setFormData({ ...formData, daysOfWeek: updated })
  }

  const getRecurrenceDescription = (task) => {
    switch (task.recurrencePattern) {
      case 'daily':
        return `Every ${task.recurrenceInterval} day(s)`
      case 'weekly':
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const selectedDays = task.daysOfWeek.map(d => days[d]).join(', ')
        return `Every ${task.recurrenceInterval} week(s) on ${selectedDays || 'no days selected'}`
      case 'monthly':
        return `Every ${task.recurrenceInterval} month(s) on day ${task.dayOfMonth}`
      case 'custom':
        return 'Custom pattern'
      default:
        return 'Unknown pattern'
    }
  }

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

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
        maxWidth: '800px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>🔄 Recurring Tasks</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {!showForm ? (
          <>
            <button onClick={handleAddTask} style={{
              padding: '0.5rem 1rem',
              background: 'var(--blue)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              marginBottom: '1rem',
            }}>
              + Create Recurring Task
            </button>

            {recurringTasks.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                No recurring tasks yet. Create one to automate repetitive work!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recurringTasks.map(task => (
                  <div key={task.id} style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: '1rem',
                    background: task.enabled ? 'white' : 'var(--gray-50)',
                    opacity: task.enabled ? 1 : 0.6,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem' }}>{task.title}</h4>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {task.description}
                        </p>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={task.enabled}
                          onChange={() => handleToggleTask(task.id)}
                          style={{ cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {task.enabled ? 'Active' : 'Inactive'}
                        </span>
                      </label>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                      <strong>Pattern:</strong> {getRecurrenceDescription(task)}
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => handleEditTask(task)} style={{
                        padding: '0.4rem 0.8rem',
                        background: 'var(--blue)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 3,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}>
                        Edit
                      </button>
                      <button onClick={() => handleDeleteTask(task.id)} style={{
                        padding: '0.4rem 0.8rem',
                        background: 'var(--red)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 3,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Task Title
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Weekly team standup"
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
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the recurring task"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                  minHeight: '60px',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Recurrence Pattern
              </label>
              <select
                value={formData.recurrencePattern}
                onChange={(e) => setFormData({ ...formData, recurrencePattern: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                }}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Repeat Every (days/weeks/months)
              </label>
              <input
                type="number"
                min="1"
                value={formData.recurrenceInterval}
                onChange={(e) => setFormData({ ...formData, recurrenceInterval: parseInt(e.target.value) || 1 })}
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

            {formData.recurrencePattern === 'weekly' && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                  Days of Week
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                  {daysOfWeek.map((day, index) => (
                    <label key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={formData.daysOfWeek.includes(index)}
                        onChange={() => toggleDayOfWeek(index)}
                        style={{ cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '0.8rem' }}>{day}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {formData.recurrencePattern === 'monthly' && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Day of Month
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={formData.dayOfMonth}
                  onChange={(e) => setFormData({ ...formData, dayOfMonth: parseInt(e.target.value) || 1 })}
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
            )}

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowForm(false)} style={{
                padding: '0.5rem 1rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}>
                Cancel
              </button>
              <button onClick={handleSaveTask} style={{
                padding: '0.5rem 1rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Save Task
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
