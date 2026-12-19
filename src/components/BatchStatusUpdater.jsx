import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

export default function BatchStatusUpdater({ onClose }) {
  const [tasks, setTasks] = useState([])
  const [selectedTasks, setSelectedTasks] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [newStatus, setNewStatus] = useState('Done')
  const [executing, setExecuting] = useState(false)
  const [message, setMessage] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    loadTasks()
  }, [])

  const loadTasks = async () => {
    try {
      const data = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])
      setTasks(data)
    } catch {}
    setLoading(false)
  }

  const toggleTaskSelection = (taskId) => {
    const updated = new Set(selectedTasks)
    if (updated.has(taskId)) {
      updated.delete(taskId)
    } else {
      updated.add(taskId)
    }
    setSelectedTasks(updated)
  }

  const toggleSelectAll = () => {
    if (selectedTasks.size === filteredTasks.length) {
      setSelectedTasks(new Set())
    } else {
      setSelectedTasks(new Set(filteredTasks.map(t => t.id)))
    }
  }

  const executeBatchUpdate = async () => {
    if (selectedTasks.size === 0) {
      setMessage('Please select at least one task')
      return
    }

    setExecuting(true)
    setMessage('')

    try {
      let successCount = 0
      let failCount = 0

      for (const taskId of selectedTasks) {
        const task = tasks.find(t => t.id === taskId)
        if (!task) continue

        try {
          const response = await authFetch(`${API}/pt/tasks/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...task,
              status: newStatus
            })
          })

          if (response.ok) {
            successCount++
          } else {
            failCount++
          }
        } catch {
          failCount++
        }
      }

      setMessage(`✅ Updated ${successCount} tasks to "${newStatus}"${failCount > 0 ? `, ${failCount} failed` : ''}`)
      setSelectedTasks(new Set())
      loadTasks()
    } catch (err) {
      setMessage(`❌ Error: ${err.message}`)
    } finally {
      setExecuting(false)
    }
  }

  const statusOptions = ['Backlog', 'In Progress', 'Blocked', 'Manual', 'In Review', 'Done', 'Cancelled']

  const filteredTasks = filterStatus === 'all' 
    ? tasks 
    : tasks.filter(t => t.status === filterStatus)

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
        maxWidth: 900,
        width: '90%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem' }}>
          📊 Batch Status Update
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

        {/* Status Update Controls */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '1rem',
          marginBottom: '1rem',
          padding: '1rem',
          background: 'var(--gray-50)',
          borderRadius: 4
        }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Filter by Current Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value)
                setSelectedTasks(new Set())
              }}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            >
              <option value="all">All Tasks</option>
              {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Update to Status
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            >
              {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              onClick={executeBatchUpdate}
              disabled={executing || selectedTasks.size === 0}
              style={{
                width: '100%',
                padding: '0.5rem',
                background: 'var(--green)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: (executing || selectedTasks.size === 0) ? 'not-allowed' : 'pointer',
                opacity: (executing || selectedTasks.size === 0) ? 0.6 : 1
              }}
            >
              {executing ? 'Updating...' : `Update ${selectedTasks.size} tasks`}
            </button>
          </div>
        </div>

        {/* Task Selection */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          marginBottom: '1rem',
          border: '1px solid var(--border)',
          borderRadius: 4
        }}>
          {/* Select All Header */}
          <div style={{
            padding: '0.75rem',
            background: 'var(--gray-50)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            position: 'sticky',
            top: 0
          }}>
            <input
              type="checkbox"
              checked={selectedTasks.size === filteredTasks.length && filteredTasks.length > 0}
              onChange={toggleSelectAll}
              style={{ cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
              Select All ({selectedTasks.size}/{filteredTasks.length})
            </span>
          </div>

          {/* Task List */}
          {filteredTasks.length === 0 ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No tasks available
            </div>
          ) : (
            filteredTasks.map(task => (
              <div
                key={task.id}
                style={{
                  padding: '0.75rem',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  background: selectedTasks.has(task.id) ? 'var(--green)' : 'white',
                  color: selectedTasks.has(task.id) ? 'white' : 'inherit'
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedTasks.has(task.id)}
                  onChange={() => toggleTaskSelection(task.id)}
                  style={{ cursor: 'pointer' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    #{task.id} {task.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                    Current: {task.status} · Priority: {task.priority}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'var(--gray-200)',
              color: 'var(--text-muted)',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
