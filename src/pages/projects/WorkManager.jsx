import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api/pt`

export default function WorkManager({ projectId, onWorksChange }) {
  const [works, setWorks] = useState([])
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(false)
  const showToast = useToast()

  const EMPTY_WORK = { id: null, project_id: projectId, name: '', description: '', status: 'Backlog', priority: 'Medium', lead: '', shirt_size: 'M', sort_order: 0 }

  async function loadWorks() {
    try {
      const res = await authFetch(`${API}/works?project_id=${projectId}`)
      if (res.ok) {
        const data = await res.json()
        setWorks(data)
        onWorksChange?.(data)
      }
    } catch (err) {
      showToast('Failed to load works', 'error')
    }
  }

  useEffect(() => {
    loadWorks()
  }, [projectId])

  async function saveWork() {
    if (!editing?.name?.trim()) return showToast('Work name required', 'warning')

    setLoading(true)
    try {
      const method = editing.id ? 'PUT' : 'POST'
      const url = editing.id ? `${API}/works/${editing.id}` : `${API}/works`
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing)
      })
      if (res.ok) {
        showToast(editing.id ? 'Work updated' : 'Work created', 'success')
        setEditing(null)
        loadWorks()
      } else {
        showToast('Failed to save work', 'error')
      }
    } catch (err) {
      showToast('Error saving work', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function deleteWork(id) {
    if (!confirm('Delete this work item? Associated tasks will be orphaned.')) return
    try {
      const res = await authFetch(`${API}/works/${id}`, { method: 'DELETE' })
      if (res.ok) {
        showToast('Work deleted', 'info')
        loadWorks()
      } else {
        showToast('Failed to delete work', 'error')
      }
    } catch (err) {
      showToast('Error deleting work', 'error')
    }
  }

  const STATUS_COLORS = {
    Backlog: 'var(--gray-400)',
    'In Progress': 'var(--blue)',
    'In Review': 'var(--yellow)',
    Done: 'var(--green)',
    Cancelled: 'var(--red)'
  }

  const PRIORITY_COLORS = {
    Low: 'var(--green)',
    Medium: 'var(--blue)',
    High: 'var(--orange)',
    Critical: 'var(--red)'
  }

  const SHIRT_COLORS = {
    XS: 'var(--green)',
    S: 'var(--blue)',
    M: 'var(--yellow)',
    L: 'var(--orange)',
    XL: 'var(--red)'
  }

  return (
    <div style={{ marginBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h4 style={{ margin: 0 }}>Work Items ({works.length})</h4>
        <button className="btn-save" onClick={() => setEditing({ ...EMPTY_WORK })}>+ Add Work</button>
      </div>

      {works.length === 0 ? (
        <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: 6, textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
          No work items yet. Create one to organize your tasks.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {works.map(work => (
            <div key={work.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <strong style={{ fontSize: '0.9rem' }}>{work.name}</strong>
                  <span className="badge" style={{ background: `${STATUS_COLORS[work.status]}22`, color: STATUS_COLORS[work.status], fontSize: '0.7rem' }}>
                    {work.status}
                  </span>
                  <span className="badge" style={{ background: `${PRIORITY_COLORS[work.priority]}22`, color: PRIORITY_COLORS[work.priority], fontSize: '0.7rem' }}>
                    {work.priority}
                  </span>
                  <span className="badge" style={{ background: `${SHIRT_COLORS[work.shirt_size]}22`, color: SHIRT_COLORS[work.shirt_size], fontSize: '0.7rem' }}>
                    {work.shirt_size}
                  </span>
                </div>
                {work.description && (
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>{work.description}</p>
                )}
                {work.lead && (
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>Lead: {work.lead}</p>
                )}
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                  {work.task_count || 0} task{work.task_count !== 1 ? 's' : ''} • {work.done_count || 0} done
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="row-hover-btn" onClick={() => setEditing({ ...work })}>Edit</button>
                <button className="row-hover-btn" style={{ color: 'var(--red)' }} onClick={() => deleteWork(work.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="panel-overlay">
          <div className="panel">
            <div className="panel-header">
              <h3>{editing.id ? 'Edit Work' : 'Add Work Item'}</h3>
              <button onClick={() => setEditing(null)}>✕</button>
            </div>
            <div className="panel-body">
              <div className="form-group">
                <label>Name *</label>
                <input
                  type="text"
                  className="opp-search"
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g., Authentication System"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="opp-search"
                  value={editing.description}
                  onChange={e => setEditing({ ...editing, description: e.target.value })}
                  placeholder="What does this work involve?"
                  rows={3}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="opp-search"
                    value={editing.status}
                    onChange={e => setEditing({ ...editing, status: e.target.value })}
                  >
                    <option value="Backlog">Backlog</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Done">Done</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Priority</label>
                  <select
                    className="opp-search"
                    value={editing.priority}
                    onChange={e => setEditing({ ...editing, priority: e.target.value })}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div className="form-group">
                  <label>Lead</label>
                  <input
                    type="text"
                    className="opp-search"
                    value={editing.lead}
                    onChange={e => setEditing({ ...editing, lead: e.target.value })}
                    placeholder="Team lead name"
                  />
                </div>

                <div className="form-group">
                  <label>Complexity</label>
                  <select
                    className="opp-search"
                    value={editing.shirt_size}
                    onChange={e => setEditing({ ...editing, shirt_size: e.target.value })}
                  >
                    <option value="XS">XS - Trivial</option>
                    <option value="S">S - Small</option>
                    <option value="M">M - Medium</option>
                    <option value="L">L - Large</option>
                    <option value="XL">XL - Massive</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="panel-footer">
              <button className="btn-save" onClick={saveWork} disabled={loading}>
                {loading ? 'Saving...' : 'Save'}
              </button>
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
