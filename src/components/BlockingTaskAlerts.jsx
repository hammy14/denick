import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

export default function BlockingTaskAlerts() {
  const [blockingTasks, setBlockingTasks] = useState([])
  const [blockedTasks, setBlockedTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAlerts()
  }, [])

  const loadAlerts = async () => {
    try {
      const tasks = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      const dependencies = JSON.parse(localStorage.getItem('taskDependencies') || '{}')

      // Find blocking tasks (tasks that block others but are not done)
      const blocking = []
      for (const [taskId, deps] of Object.entries(dependencies)) {
        const task = tasks.find(t => t.id === parseInt(taskId))
        if (task && task.status !== 'Done' && deps.some(d => d.type === 'blocks')) {
          blocking.push({
            taskId: parseInt(taskId),
            title: task.title,
            status: task.status,
            blockingCount: deps.filter(d => d.type === 'blocks').length
          })
        }
      }

      // Find blocked tasks (tasks that are blocked but not done)
      const blocked = []
      for (const [taskId, deps] of Object.entries(dependencies)) {
        const task = tasks.find(t => t.id === parseInt(taskId))
        if (task && task.status !== 'Done' && deps.some(d => d.type === 'blocked_by')) {
          blocked.push({
            taskId: parseInt(taskId),
            title: task.title,
            status: task.status,
            blockedByCount: deps.filter(d => d.type === 'blocked_by').length
          })
        }
      }

      setBlockingTasks(blocking)
      setBlockedTasks(blocked)
    } catch {}
    setLoading(false)
  }

  return (
    <div style={{ padding: '1rem' }}>
      {/* Blocking Tasks */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          🚫 Blocking Tasks ({blockingTasks.length})
        </div>
        {blockingTasks.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No blocking tasks
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {blockingTasks.map(task => (
              <div
                key={task.taskId}
                style={{
                  padding: '0.75rem',
                  background: '#fef2f2',
                  borderLeft: '3px solid #ef4444',
                  borderRadius: 4,
                  fontSize: '0.85rem'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  #{task.taskId} {task.title}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {task.status} · Blocking {task.blockingCount} task(s)
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Blocked Tasks */}
      <div>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          ⏸️ Blocked Tasks ({blockedTasks.length})
        </div>
        {blockedTasks.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No blocked tasks
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {blockedTasks.map(task => (
              <div
                key={task.taskId}
                style={{
                  padding: '0.75rem',
                  background: '#fef3c7',
                  borderLeft: '3px solid #f97316',
                  borderRadius: 4,
                  fontSize: '0.85rem'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  #{task.taskId} {task.title}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {task.status} · Blocked by {task.blockedByCount} task(s)
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
