import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

export default function TaskDependencyLinker({ taskId, onClose }) {
  const [tasks, setTasks] = useState([])
  const [selectedDependencies, setSelectedDependencies] = useState(new Set())
  const [dependencyType, setDependencyType] = useState('blocks') // blocks, blocked_by, related_to
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    loadTasks()
  }, [])

  const loadTasks = async () => {
    try {
      const data = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])
      // Filter out current task
      setTasks(data.filter(t => t.id !== taskId))
    } catch {}
    setLoading(false)
  }

  const toggleDependency = (id) => {
    const updated = new Set(selectedDependencies)
    if (updated.has(id)) {
      updated.delete(id)
    } else {
      updated.add(id)
    }
    setSelectedDependencies(updated)
  }

  const saveDependencies = async () => {
    if (selectedDependencies.size === 0) {
      setMessage('Please select at least one task')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      // Save dependencies to localStorage
      const dependencies = JSON.parse(localStorage.getItem('taskDependencies') || '{}')
      
      if (!dependencies[taskId]) {
        dependencies[taskId] = []
      }

      for (const depId of selectedDependencies) {
        const dep = {
          taskId: depId,
          type: dependencyType,
          createdAt: new Date().toISOString()
        }

        // Check if dependency already exists
        const exists = dependencies[taskId].some(d => d.taskId === depId && d.type === dependencyType)
        if (!exists) {
          dependencies[taskId].push(dep)
        }
      }

      localStorage.setItem('taskDependencies', JSON.stringify(dependencies))
      setMessage(`✅ Added ${selectedDependencies.size} dependencies`)
      setSelectedDependencies(new Set())
      
      setTimeout(() => {
        onClose()
      }, 1000)
    } catch (err) {
      setMessage(`❌ Error: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const filteredTasks = tasks.filter(t =>
    t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.id.toString().includes(searchTerm)
  )

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: 700,
        width: '90%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem' }}>
          🔗 Link Task Dependencies
        </h2>

        {message && (
          <div style={{
            padding: '0.75rem',
            background: message.includes('✅') ? '#dcfce7' : '#fee2e2',
            color: message.includes('✅') ? '#166534' : '#991b1b',
            borderRadius: 4,
            marginBottom: '1rem',
            fontSize: '0.9rem'
          }}>
            {message}
          </div>
        )}

        {/* Dependency Type Selection */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Dependency Type
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {[
              { value: 'blocks', label: '➡️ This task blocks' },
              { value: 'blocked_by', label: '⬅️ This task is blocked by' },
              { value: 'related_to', label: '🔄 Related to' }
            ].map(option => (
              <button
                key={option.value}
                onClick={() => setDependencyType(option.value)}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  borderRadius: 4,
                  border: 'none',
                  background: dependencyType === option.value ? 'var(--blue)' : 'var(--gray-200)',
                  color: dependencyType === option.value ? 'white' : 'var(--text-muted)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search tasks..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '0.75rem',
            borderRadius: 4,
            border: '1px solid var(--border)',
            fontSize: '0.95rem',
            fontFamily: 'inherit',
            boxSizing: 'border-box',
            marginBottom: '1rem'
          }}
        />

        {/* Task Selection */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          marginBottom: '1rem',
          border: '1px solid var(--border)',
          borderRadius: 4
        }}>
          {filteredTasks.length === 0 ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No tasks available
            </div>
          ) : (
            filteredTasks.map(task => (
              <div
                key={task.id}
                onClick={() => toggleDependency(task.id)}
                style={{
                  padding: '0.75rem',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  background: selectedDependencies.has(task.id) ? 'var(--blue)' : 'white',
                  color: selectedDependencies.has(task.id) ? 'white' : 'inherit',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedDependencies.has(task.id)}
                  onChange={() => {}}
                  style={{ cursor: 'pointer' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    #{task.id} {task.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                    {task.status} · {task.priority}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={saveDependencies}
            disabled={saving || selectedDependencies.size === 0}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'var(--green)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: (saving || selectedDependencies.size === 0) ? 'not-allowed' : 'pointer',
              opacity: (saving || selectedDependencies.size === 0) ? 0.6 : 1
            }}
          >
            {saving ? 'Saving...' : `✅ Link ${selectedDependencies.size} Dependencies`}
          </button>
          <button
            onClick={onClose}
            disabled={saving}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'var(--gray-200)',
              color: 'var(--text-muted)',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.6 : 1
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
