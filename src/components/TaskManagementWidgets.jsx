import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'
import { siteUrl } from '../utils/siteApi'

const API = `${API_BASE}/api`

// Task Assignment Quick View
export function TaskAssignmentView() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, my-tasks, team-tasks
  const { activeSite } = useSite()

  useEffect(() => {
    loadTasks()
  }, [activeSite?.id])

  const loadTasks = async () => {
    try {
      const data = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      setTasks(data)
    } catch {}
    setLoading(false)
  }

  if (loading) {
    return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading tasks...</div>
  }

  // Filter tasks
  let filtered = tasks
  if (filter === 'my-tasks') {
    filtered = tasks.filter(t => t.assignee && t.assignee.toLowerCase() === 'me')
  } else if (filter === 'team-tasks') {
    filtered = tasks.filter(t => t.assignee && t.assignee.toLowerCase() !== 'me')
  }

  return (
    <div>
      {/* Filter Buttons */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', padding: '0 1rem' }}>
        {[
          { value: 'all', label: 'All Tasks' },
          { value: 'my-tasks', label: '👤 My Tasks' },
          { value: 'team-tasks', label: '👥 Team Tasks' }
        ].map(btn => (
          <button
            key={btn.value}
            onClick={() => setFilter(btn.value)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 4,
              border: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              background: filter === btn.value ? 'var(--blue)' : 'var(--gray-200)',
              color: filter === btn.value ? 'white' : 'var(--text-muted)'
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div style={{ padding: '0 1rem' }}>
        {filtered.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>
            No tasks found
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {filtered.map(task => (
              <div
                key={task.id}
                style={{
                  padding: '0.75rem',
                  background: 'var(--gray-50)',
                  borderRadius: 4,
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                    #{task.id} {task.title}
                  </div>
                  {task.assignee && (
                    <span style={{
                      background: 'var(--blue)',
                      color: 'white',
                      padding: '0.2rem 0.5rem',
                      borderRadius: 3,
                      fontSize: '0.7rem',
                      fontWeight: 600
                    }}>
                      {task.assignee}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Status: {task.status} · Priority: {task.priority}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Overdue/At-Risk Task Alerts
export function OverdueTaskAlerts() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const { activeSite } = useSite()

  useEffect(() => {
    loadTasks()
  }, [activeSite?.id])

  const loadTasks = async () => {
    try {
      const data = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      setTasks(data)
    } catch {}
    setLoading(false)
  }

  if (loading) {
    return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading tasks...</div>
  }

  // Find at-risk tasks (High/Critical priority, not Done)
  const atRiskTasks = tasks.filter(t =>
    (t.priority === 'High' || t.priority === 'Critical') &&
    t.status !== 'Done' &&
    t.status !== 'Cancelled'
  )

  // Find stale tasks (not updated in 7 days, not Done)
  const now = new Date()
  const staleTasks = tasks.filter(t => {
    if (t.status === 'Done' || t.status === 'Cancelled' || t.status === 'Backlog') return false
    if (!t.created_at) return false
    const taskDate = new Date(t.created_at)
    const daysDiff = (now - taskDate) / (1000 * 60 * 60 * 24)
    return daysDiff > 7
  })

  return (
    <div style={{ padding: '1rem' }}>
      {/* At-Risk Tasks */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          ⚠️ At-Risk Tasks ({atRiskTasks.length})
        </div>
        {atRiskTasks.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No at-risk tasks
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {atRiskTasks.map(task => (
              <div
                key={task.id}
                style={{
                  padding: '0.75rem',
                  background: '#fef2f2',
                  borderLeft: '3px solid #ef4444',
                  borderRadius: 4,
                  fontSize: '0.85rem'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  #{task.id} {task.title}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {task.priority} · {task.status}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stale Tasks */}
      <div>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          🐌 Stale Tasks ({staleTasks.length})
        </div>
        {staleTasks.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No stale tasks
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {staleTasks.map(task => (
              <div
                key={task.id}
                style={{
                  padding: '0.75rem',
                  background: '#fef3c7',
                  borderLeft: '3px solid #f97316',
                  borderRadius: 4,
                  fontSize: '0.85rem'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  #{task.id} {task.title}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Not updated in 7+ days · {task.status}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
