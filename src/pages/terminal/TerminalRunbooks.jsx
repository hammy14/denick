import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import './Terminal.css'

const CATEGORIES = ['startup', 'troubleshooting', 'escalation', 'incident', 'maintenance', 'reference']

const CATEGORY_ICONS = {
  startup: '🚀',
  troubleshooting: '🔧',
  escalation: '📞',
  incident: '🚨',
  maintenance: '🔩',
  reference: '📖',
}

export default function TerminalRunbooks() {
  const { activeSite } = useSite()
  const [runbooks, setRunbooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRunbook, setSelectedRunbook] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newRunbook, setNewRunbook] = useState({ title: '', category: 'reference', content: '' })

  const fetchRunbooks = useCallback(async () => {
    try {
      setLoading(true)
      const siteId = activeSite?.id || 3
      const params = new URLSearchParams({ siteId })
      if (categoryFilter !== 'all') params.set('category', categoryFilter)

      const res = await authFetch(`${API_BASE}/api/terminal/runbooks?${params}`)
      const data = await res.json()
      if (data.ok) setRunbooks(data.runbooks)
    } catch (err) {
      console.error('Error fetching runbooks:', err)
    } finally {
      setLoading(false)
    }
  }, [activeSite, categoryFilter])

  useEffect(() => { fetchRunbooks() }, [fetchRunbooks])

  const viewRunbook = async (id) => {
    try {
      const res = await authFetch(`${API_BASE}/api/terminal/runbooks/${id}`)
      const data = await res.json()
      if (data.ok) setSelectedRunbook(data.runbook)
    } catch (err) {
      console.error('Error fetching runbook:', err)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) { fetchRunbooks(); return }
    try {
      const res = await authFetch(`${API_BASE}/api/terminal/runbooks/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await res.json()
      if (data.ok) setRunbooks(data.results)
    } catch (err) {
      console.error('Search error:', err)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newRunbook.title.trim()) return
    setCreating(true)
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/runbooks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newRunbook, siteId })
      })
      const data = await res.json()
      if (data.ok) {
        setShowCreate(false)
        setNewRunbook({ title: '', category: 'reference', content: '' })
        fetchRunbooks()
      }
    } catch (err) {
      console.error('Error creating runbook:', err)
    } finally {
      setCreating(false)
    }
  }

  const deleteRunbook = async (id) => {
    if (!confirm('Delete this runbook?')) return
    try {
      await authFetch(`${API_BASE}/api/terminal/runbooks/${id}`, { method: 'DELETE' })
      setSelectedRunbook(null)
      fetchRunbooks()
    } catch (err) {
      console.error('Error deleting runbook:', err)
    }
  }

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="terminal-header"><h1>📖 Documentation & Runbooks</h1></div>
        <div className="terminal-loading">Loading runbooks...</div>
      </div>
    )
  }

  // Detail view
  if (selectedRunbook) {
    return (
      <div className="terminal-container">
        <div className="terminal-header">
          <div>
            <button onClick={() => setSelectedRunbook(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--blue)' }}>
              &larr; Back to list
            </button>
            <h1>{CATEGORY_ICONS[selectedRunbook.category] || '📖'} {selectedRunbook.title}</h1>
            <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Category: {selectedRunbook.category} | Version {selectedRunbook.version} | Last updated: {new Date(selectedRunbook.updated_at).toLocaleString()}
            </p>
          </div>
          <div className="terminal-header-actions">
            <button onClick={() => deleteRunbook(selectedRunbook.id)}
              style={{ padding: '0.5rem 1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem' }}>
              🗑️ Delete
            </button>
          </div>
        </div>
        <div style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '2rem', whiteSpace: 'pre-wrap', fontFamily: 'system-ui', lineHeight: 1.7, fontSize: '0.9rem' }}>
          {selectedRunbook.content || 'No content yet.'}
        </div>
      </div>
    )
  }

  return (
    <div className="terminal-container">
      <div className="terminal-header">
        <div>
          <h1>📖 Documentation & Runbooks</h1>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Operational procedures, troubleshooting guides, and incident playbooks
          </p>
        </div>
        <div className="terminal-header-actions">
          <button onClick={() => setShowCreate(!showCreate)}
            style={{ padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
            + New Runbook
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showCreate && (
        <form onSubmit={handleCreate} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>Create New Runbook</h3>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <input type="text" placeholder="Title" value={newRunbook.title}
              onChange={e => setNewRunbook(prev => ({ ...prev, title: e.target.value }))}
              style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '0.875rem' }} />
            <select value={newRunbook.category}
              onChange={e => setNewRunbook(prev => ({ ...prev, category: e.target.value }))}
              style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '0.875rem' }}>
              {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
            </select>
            <textarea placeholder="Content (markdown-style formatting)" value={newRunbook.content}
              onChange={e => setNewRunbook(prev => ({ ...prev, content: e.target.value }))}
              rows={10}
              style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '0.875rem', fontFamily: 'monospace', resize: 'vertical' }} />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" disabled={creating}
                style={{ padding: '0.5rem 1rem', background: '#22c55e', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem' }}>
                {creating ? 'Creating...' : 'Create Runbook'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)}
                style={{ padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--border)', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem' }}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search and Filter */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', flex: 1 }}>
          <input type="text" placeholder="Search runbooks..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ flex: 1, padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '0.875rem' }} />
          <button type="submit" style={{ padding: '0.5rem 1rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem' }}>
            Search
          </button>
        </form>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
          style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '0.875rem' }}>
          <option value="all">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
        </select>
      </div>

      {/* Category Quick Filters */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {CATEGORIES.map(cat => {
          const count = runbooks.filter(r => r.category === cat).length
          return (
            <button key={cat} onClick={() => setCategoryFilter(cat === categoryFilter ? 'all' : cat)}
              style={{
                padding: '0.4rem 0.8rem', border: `1px solid ${categoryFilter === cat ? 'var(--blue)' : 'var(--border)'}`,
                background: categoryFilter === cat ? 'rgba(59,130,246,0.1)' : 'white',
                borderRadius: '20px', cursor: 'pointer', fontSize: '0.75rem',
              }}>
              {CATEGORY_ICONS[cat]} {cat} ({count})
            </button>
          )
        })}
      </div>

      {/* Runbook List */}
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {runbooks.length > 0 ? runbooks.map(rb => (
          <div key={rb.id} onClick={() => viewRunbook(rb.id)}
            style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', cursor: 'pointer', transition: 'border-color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem' }}>
                  {CATEGORY_ICONS[rb.category] || '📖'} {rb.title}
                </h3>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: '1rem' }}>
                  <span style={{ textTransform: 'capitalize' }}>{rb.category}</span>
                  <span>v{rb.version}</span>
                  <span>Updated: {new Date(rb.updated_at).toLocaleDateString()}</span>
                  {rb.last_used_at && <span>Last used: {new Date(rb.last_used_at).toLocaleDateString()}</span>}
                </div>
              </div>
              <span style={{ color: 'var(--text-muted)', fontSize: '1.2rem' }}>&rarr;</span>
            </div>
          </div>
        )) : (
          <div className="terminal-empty">
            <div className="terminal-empty-icon">📖</div>
            <p>No runbooks found. Create one to get started.</p>
          </div>
        )}
      </div>
    </div>
  )
}
