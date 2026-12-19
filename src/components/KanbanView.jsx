import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'
import { siteUrl } from '../utils/siteApi'

const API = `${API_BASE}/api`

const STATUS_COLORS = {
  'Backlog': '#6b7280',
  'In Progress': '#3b82f6',
  'Blocked': '#f59e0b',
  'Manual': '#14b8a6',
  'In Review': '#f97316',
  'Done': '#10b981'
}

const STATUS_ORDER = ['Backlog', 'In Progress', 'Blocked', 'Manual', 'In Review', 'Done']

export default function KanbanView({ projectId }) {
  const [tasks, setTasks] = useState({})
  const [loading, setLoading] = useState(true)
  const [draggedTask, setDraggedTask] = useState(null)
  const { activeSite } = useSite()

  useEffect(() => {
    loadTasks()
  }, [projectId, activeSite?.id])

  const loadTasks = async () => {
    try {
      const data = await authFetch(`${API}/pt/tasks?project_id=${projectId}`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      // Group tasks by status
      const grouped = {}
      STATUS_ORDER.forEach(status => {
        grouped[status] = []
      })

      data.forEach(task => {
        if (grouped[task.status]) {
          grouped[task.status].push(task)
        }
      })

      setTasks(grouped)
    } catch {}
    setLoading(false)
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      // Find the task
      let task = null
      for (const status of STATUS_ORDER) {
        const found = tasks[status].find(t => t.id === taskId)
        if (found) {
          task = found
          break
        }
      }

      if (!task) return

      // Update task status
      const response = await authFetch(`${API}/pt/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...task,
          status: newStatus
        })
      })

      if (response.ok) {
        // Update local state
        const newTasks = { ...tasks }
        newTasks[task.status] = newTasks[task.status].filter(t => t.id !== taskId)
        newTasks[newStatus] = [...newTasks[newStatus], { ...task, status: newStatus }]
        setTasks(newTasks)
      }
    } catch (err) {
      console.error('Failed to update task status:', err)
    }
  }

  if (loading) {
    return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Loading tasks...</div>
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '1.5rem',
      padding: '1rem'
    }}>
      {STATUS_ORDER.map(status => (
        <div
          key={status}
          style={{
            background: 'var(--gray-50)',
            borderRadius: 8,
            border: `2px solid ${STATUS_COLORS[status]}`,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Column Header */}
          <div style={{
            padding: '1rem',
            background: STATUS_COLORS[status],
            color: 'white',
            fontWeight: 600,
            fontSize: '0.95rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>{status}</span>
            <span style={{
              background: 'rgba(255, 255, 255, 0.3)',
              padding: '0.25rem 0.5rem',
              borderRadius: 3,
              fontSize: '0.85rem'
            }}>
              {tasks[status].length}
            </span>
          </div>

          {/* Tasks */}
          <div style={{
            flex: 1,
            padding: '1rem',
            overflowY: 'auto',
            minHeight: 300
          }}>
            {tasks[status].length === 0 ? (
              <div style={{
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                padding: '2rem 0'
              }}>
                No tasks
              </div>
            ) : (
              tasks[status].map(task => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => setDraggedTask({ task, fromStatus: status })}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedTask && draggedTask.fromStatus !== status) {
                      handleStatusChange(draggedTask.task.id, status)
                      setDraggedTask(null)
                    }
                  }}
                  style={{
                    background: 'white',
                    padding: '0.75rem',
                    borderRadius: 4,
                    marginBottom: '0.75rem',
                    border: '1px solid var(--border)',
                    cursor: 'grab',
                    opacity: draggedTask?.task.id === task.id ? 0.5 : 1,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    marginBottom: '0.5rem',
                    color: 'var(--text-dark)'
                  }}>
                    #{task.id}
                  </div>
                  <div style={{
                    fontSize: '0.8rem',
                    marginBottom: '0.5rem',
                    color: 'var(--text-muted)',
                    lineHeight: 1.4
                  }}>
                    {task.title}
                  </div>
                  <div style={{
                    display: 'flex',
                    gap: '0.5rem',
                    fontSize: '0.7rem'
                  }}>
                    <span style={{
                      background: 'var(--blue)',
                      color: 'white',
                      padding: '0.2rem 0.4rem',
                      borderRadius: 2
                    }}>
                      {task.priority}
                    </span>
                    <span style={{
                      background: 'var(--gray-200)',
                      color: 'var(--text-muted)',
                      padding: '0.2rem 0.4rem',
                      borderRadius: 2
                    }}>
                      {task.shirt_size}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
