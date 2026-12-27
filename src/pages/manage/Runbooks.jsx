import { useState, useEffect, useCallback } from 'react'
import { useSite } from '../../context/SiteContext'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'

// Operational runbooks — startup/troubleshooting/escalation/incident/maintenance/
// reference procedures. Relocated from the retired Terminal Operations group into
// QRG & Docs. Backed by /api/terminal/runbooks (kept). Rendered as an embedded
// section (no full-page wrapper), so it sits under the QRG "Runbooks" tab.
const CATEGORIES = ['startup', 'troubleshooting', 'escalation', 'incident', 'maintenance', 'reference']
const CATEGORY_ICONS = { startup: '🚀', troubleshooting: '🔧', escalation: '📞', incident: '🚨', maintenance: '🔩', reference: '📖' }

export default function Runbooks() {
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
    } catch (err) { console.error('Error fetching runbook:', err) }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) { fetchRunbooks(); return }
    try {
      const res = await authFetch(`${API_BASE}/api/terminal/runbooks/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await res.json()
      if (data.ok) setRunbooks(data.results)
    } catch (err) { console.error('Search error:', err) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newRunbook.title.trim()) return
    setCreating(true)
    try {
      const siteId = activeSite?.id || 3
      const res = await authFetch(`${API_BASE}/api/terminal/runbooks`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newRunbook, siteId }),
      })
      const data = await res.json()
      if (data.ok) {
        setShowCreate(false)
        setNewRunbook({ title: '', category: 'reference', content: '' })
        fetchRunbooks()
      }
    } catch (err) { console.error('Error creating runbook:', err) }
    finally { setCreating(false) }
  }

  const deleteRunbook = async (id) => {
    if (!confirm('Delete this runbook?')) return
    try {
      await authFetch(`${API_BASE}/api/terminal/runbooks/${id}`, { method: 'DELETE' })
      setSelectedRunbook(null)
      fetchRunbooks()
    } catch (err) { console.error('Error deleting runbook:', err) }
  }

  if (loading) return <div style={{ padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading runbooks…</div>

  // Detail view
  if (selectedRunbook) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: 'var(--sp-3)' }}>
          <div>
            <button onClick={() => setSelectedRunbook(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--blue)' }}>
              ← Back to list
            </button>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{CATEGORY_ICONS[selectedRunbook.category] || '📖'} {selectedRunbook.title}</h3>
            <p style={{ margin: '0.3rem 0 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Category: {selectedRunbook.category} · v{selectedRunbook.version} · updated {new Date(selectedRunbook.updated_at).toLocaleString()}
            </p>
          </div>
          <button className="row-hover-btn danger" onClick={() => deleteRunbook(selectedRunbook.id)}>🗑️ Delete</button>
        </div>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: '0.9rem' }}>
          {selectedRunbook.content || 'No content yet.'}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: 'var(--sp-3)' }}>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.82rem' }}>Operational procedures, troubleshooting guides, and incident playbooks.</p>
        <button className="btn-save" onClick={() => setShowCreate(!showCreate)}>+ New Runbook</button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', marginBottom: 'var(--sp-3)' }}>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem' }}>Create New Runbook</h4>
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            <input type="text" placeholder="Title" value={newRunbook.title}
              onChange={e => setNewRunbook(p => ({ ...p, title: e.target.value }))}
              style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.875rem' }} />
            <select value={newRunbook.category} onChange={e => setNewRunbook(p => ({ ...p, category: e.target.value }))}
              style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.875rem' }}>
              {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
            </select>
            <textarea placeholder="Content (markdown-style formatting)" value={newRunbook.content}
              onChange={e => setNewRunbook(p => ({ ...p, content: e.target.value }))} rows={10}
              style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.875rem', fontFamily: 'monospace', resize: 'vertical' }} />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" disabled={creating} className="btn-save">{creating ? 'Creating…' : 'Create Runbook'}</button>
              <button type="button" onClick={() => setShowCreate(false)} className="btn-cancel">Cancel</button>
            </div>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: 'var(--sp-3)', flexWrap: 'wrap' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', flex: 1 }}>
          <input type="text" placeholder="Search runbooks…" value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ flex: 1, padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.875rem' }} />
          <button type="submit" className="btn-save">Search</button>
        </form>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
          style={{ padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.875rem' }}>
          <option value="all">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
        </select>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: 'var(--sp-3)', flexWrap: 'wrap' }}>
        {CATEGORIES.map(c => {
          const count = runbooks.filter(r => r.category === c).length
          return (
            <button key={c} onClick={() => setCategoryFilter(c === categoryFilter ? 'all' : c)}
              style={{ padding: '0.35rem 0.75rem', border: `1px solid ${categoryFilter === c ? 'var(--blue)' : 'var(--border)'}`,
                background: categoryFilter === c ? 'rgba(59,130,246,0.1)' : 'var(--card)', borderRadius: 20, cursor: 'pointer', fontSize: '0.75rem' }}>
              {CATEGORY_ICONS[c]} {c} ({count})
            </button>
          )
        })}
      </div>

      <div style={{ display: 'grid', gap: '0.6rem' }}>
        {runbooks.length > 0 ? runbooks.map(rb => (
          <div key={rb.id} onClick={() => viewRunbook(rb.id)}
            style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.85rem 1rem', cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: '0 0 0.2rem', fontSize: '0.9rem' }}>{CATEGORY_ICONS[rb.category] || '📖'} {rb.title}</h4>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', gap: '1rem' }}>
                  <span style={{ textTransform: 'capitalize' }}>{rb.category}</span>
                  <span>v{rb.version}</span>
                  <span>Updated {new Date(rb.updated_at).toLocaleDateString()}</span>
                </div>
              </div>
              <span style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>→</span>
            </div>
          </div>
        )) : (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📖</div>
            <p>No runbooks found. Create one to get started.</p>
          </div>
        )}
      </div>
    </div>
  )
}
