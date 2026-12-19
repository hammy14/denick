import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import ConfirmDialog from '../../components/ConfirmDialog'
import RichTextEditor from '../../components/RichTextEditor'

const API = `${API_BASE}/api/pp`
const EMPTY = { id: null, title: '', content: '', excerpt: '', league_id: '', featured_image: '', status: 'draft', published_at: '' }

export default function PPArticles() {
  const [articles, setArticles] = useState([])
  const [leagues, setLeagues] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const showToast = useToast()

  async function load() {
    const params = statusFilter !== 'all' ? `?status=${statusFilter}&limit=100` : '?limit=100'
    const [ar, lr] = await Promise.all([
      authFetch(`${API}/articles${params}`),
      authFetch(`${API}/leagues`)
    ])
    if (ar.ok) { const d = await ar.json(); setArticles(d.articles || d) }
    if (lr.ok) setLeagues(await lr.json())
  }

  useEffect(() => { load() }, [statusFilter])

  async function save() {
    if (!editing?.title || !editing?.content) return showToast('Title and content required', 'warning')
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `${API}/articles/${editing.id}` : `${API}/articles`
    const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    if (res.ok) { showToast(editing.id ? 'Article updated' : 'Article created', 'success'); setEditing(null); load() }
    else { const d = await res.json(); showToast(d.error || 'Failed to save', 'error') }
  }

  async function del(id) {
    await authFetch(`${API}/articles/${id}`, { method: 'DELETE' })
    showToast('Article deleted', 'info'); setConfirmDelete(null); load()
  }

  // Inline status change
  async function changeStatus(article, newStatus) {
    const body = { ...article, status: newStatus }
    if (newStatus === 'published' && !article.published_at) {
      body.published_at = new Date().toISOString()
    }
    const res = await authFetch(`${API}/articles/${article.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    })
    if (res.ok) { showToast(`Status → ${newStatus}`, 'success'); load() }
    else showToast('Failed to update', 'error')
  }

  // Inline league change
  async function changeLeague(article, newLeagueId) {
    const body = { ...article, league_id: newLeagueId || null }
    const res = await authFetch(`${API}/articles/${article.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    })
    if (res.ok) { showToast('League updated', 'success'); load() }
    else showToast('Failed to update', 'error')
  }

  const statusColor = s => ({ published: '#16a34a', draft: '#d97706', archived: '#888' }[s] || '#888')

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📰 Articles</h3>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select className="opp-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <button className="btn-save" onClick={() => setEditing({ ...EMPTY })}>+ New Article</button>
        </div>
      </div>

      {/* Inline Editor — above table */}
      {editing && (
        <div style={{ margin: '1rem 0 1.5rem', padding: '1.5rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius, 8px)', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{editing.id ? 'Edit Article' : 'New Article'}</h3>
            <button onClick={() => setEditing(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="form-group"><label>Title *</label><input className="opp-search" value={editing.title || ''} onChange={e => setEditing(p => ({ ...p, title: e.target.value }))} /></div>
            <div className="form-group"><label>Excerpt</label><textarea className="opp-search" rows={2} style={{ width: '100%', resize: 'vertical' }} value={editing.excerpt || ''} onChange={e => setEditing(p => ({ ...p, excerpt: e.target.value }))} /></div>
            <div className="form-group">
              <label>Content *</label>
              <RichTextEditor
                content={editing.content || ''}
                onChange={val => setEditing(p => ({ ...p, content: val }))}
                placeholder="Write your article content here..."
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
              <div className="form-group"><label>League</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.league_id || ''} onChange={e => setEditing(p => ({ ...p, league_id: e.target.value }))}>
                  <option value="">None</option>
                  {leagues.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Status</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.status} onChange={e => setEditing(p => ({ ...p, status: e.target.value }))}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="form-group"><label>Publish Date</label>
                <input type="datetime-local" className="opp-search" value={editing.published_at || ''} onChange={e => setEditing(p => ({ ...p, published_at: e.target.value }))} />
              </div>
            </div>
            <div className="form-group"><label>Featured Image URL</label><input className="opp-search" value={editing.featured_image || ''} onChange={e => setEditing(p => ({ ...p, featured_image: e.target.value }))} /></div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-save" onClick={save}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Articles Table */}
      <table className="opp-table">
        <thead><tr><th>Title</th><th>League</th><th>Status</th><th>Published</th><th></th></tr></thead>
        <tbody>
          {articles.map(a => (
            <tr key={a.id}>
              <td style={{ maxWidth: 280 }}><strong style={{ fontSize: '0.85rem' }}>{a.title}</strong></td>
              <td>
                <select
                  value={a.league_id || ''}
                  onChange={e => changeLeague(a, e.target.value)}
                  style={{ fontSize: '0.75rem', padding: '0.15rem 0.4rem', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--gray-50)', cursor: 'pointer' }}
                >
                  <option value="">—</option>
                  {leagues.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </td>
              <td>
                <select
                  value={a.status}
                  onChange={e => changeStatus(a, e.target.value)}
                  style={{
                    background: `${statusColor(a.status)}15`,
                    color: statusColor(a.status),
                    border: `1px solid ${statusColor(a.status)}40`,
                    borderRadius: 6,
                    padding: '0.2rem 0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </td>
              <td style={{ fontSize: '0.78rem' }}>{a.published_at ? new Date(a.published_at).toLocaleDateString() : '—'}</td>
              <td>
                <button className="row-hover-btn" onClick={() => setEditing({ ...a, published_at: a.published_at?.slice(0, 16) || '' })}>Edit</button>
                <button className="row-hover-btn" style={{ color: 'var(--red)' }} onClick={() => setConfirmDelete(a.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {confirmDelete && <ConfirmDialog message="Delete this article?" onConfirm={() => del(confirmDelete)} onCancel={() => setConfirmDelete(null)} />}
    </div>
  )
}
