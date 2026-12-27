import { useState, useEffect } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import { SiteIcon } from '../../components/SiteIcon'

const API = `${API_BASE}/api`
const LEVELS = ['Beginner', 'Intermediate', 'Expert', 'All']
const STATUSES = ['draft', 'review', 'published', 'archived']
const slugify = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 200)
const field = { width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)', boxSizing: 'border-box', fontFamily: 'inherit' }
const label = { display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }

// Learning-path ("class") editor: base fields, an ordered article sequencer
// (add / reorder / remove), and per-site publish flags.
export default function LearnPathEditor({ pathId, sites, onClose, onSaved }) {
  const showToast = useToast()
  const isNew = !pathId
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [slugEdited, setSlugEdited] = useState(!isNew)
  const [p, setP] = useState({ title: '', slug: '', description: '', level: 'All', status: 'draft' })
  const [items, setItems] = useState([]) // [{article_id, title, slug, level}]
  const [allArticles, setAllArticles] = useState([])
  const [siteFlags, setSiteFlags] = useState({}) // siteId -> bool
  const [priorSites, setPriorSites] = useState(new Set())
  const [addId, setAddId] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      authFetch(`${API}/learn/articles`).then(r => r.ok ? r.json() : { articles: [] }),
      isNew ? Promise.resolve(null) : authFetch(`${API}/learn/paths/${pathId}`).then(r => r.ok ? r.json() : null),
    ]).then(([arts, d]) => {
      if (!active) return
      setAllArticles(arts.articles || [])
      if (d) {
        setP({ title: d.path.title || '', slug: d.path.slug || '', description: d.path.description || '', level: d.path.level || 'All', status: d.path.status || 'draft' })
        setItems(d.items || [])
        const sf = {}; const prior = new Set()
        for (const s of (d.sites || [])) { sf[s.site_id] = !!s.is_published; prior.add(s.site_id) }
        setSiteFlags(sf); setPriorSites(prior)
      }
    }).catch(() => {}).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [pathId, isNew])

  const set = (k, v) => setP(x => ({ ...x, [k]: v }))
  const onTitle = v => { set('title', v); if (!slugEdited) set('slug', slugify(v)) }
  const move = (i, d) => setItems(arr => { const n = [...arr]; const j = i + d; if (j < 0 || j >= n.length) return n;[n[i], n[j]] = [n[j], n[i]]; return n })
  const removeItem = i => setItems(arr => arr.filter((_, idx) => idx !== i))
  const addArticle = () => {
    const id = Number(addId); if (!id) return
    if (items.some(it => it.article_id === id)) return
    const art = allArticles.find(x => x.id === id)
    if (art) setItems(arr => [...arr, { article_id: art.id, title: art.title, slug: art.slug, level: art.level }])
    setAddId('')
  }

  async function save() {
    if (!p.title.trim() || !p.slug.trim()) { showToast('Title and slug are required', 'error'); return }
    setSaving(true)
    try {
      let id = pathId
      const body = JSON.stringify(p)
      if (isNew) {
        const res = await authFetch(`${API}/learn/paths`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
        const d = await res.json(); if (!res.ok) throw new Error(d.error || 'create failed'); id = d.id
      } else {
        const res = await authFetch(`${API}/learn/paths/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
        if (!res.ok) throw new Error((await res.json()).error || 'update failed')
      }
      await authFetch(`${API}/learn/paths/${id}/items`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ articleIds: items.map(i => i.article_id) }) })
      for (const s of sites) {
        const on = !!siteFlags[s.id]
        if (!on && !priorSites.has(s.id)) continue
        await authFetch(`${API}/learn/paths/${id}/sites/${s.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_published: on }) })
      }
      showToast(isNew ? 'Path created' : 'Path saved', 'success')
      onSaved()
    } catch (e) { showToast(e.message || 'Save failed', 'error') }
    setSaving(false)
  }

  const available = allArticles.filter(a => !items.some(it => it.article_id === a.id))

  return (
    <div className="panel-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true" style={{ maxWidth: 720, width: '92vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        <div className="panel-header">
          <h3>{isNew ? '🧭 New learning path' : '🧭 Edit learning path'}</h3>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>
        {loading ? <div className="panel-body"><p style={{ color: 'var(--text-muted)' }}>Loading…</p></div> : (
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', overflowY: 'auto' }}>
            <div><label style={label}>Title *</label><input style={field} value={p.title} onChange={e => onTitle(e.target.value)} placeholder="e.g. Getting Started with Grading" /></div>
            <div><label style={label}>Slug *</label><input style={field} value={p.slug} onChange={e => { setSlugEdited(true); set('slug', slugify(e.target.value)) }} /></div>
            <div><label style={label}>Description</label><textarea rows={2} style={{ ...field, resize: 'vertical' }} value={p.description} onChange={e => set('description', e.target.value)} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><label style={label}>Level</label><select style={field} value={p.level} onChange={e => set('level', e.target.value)}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></div>
              <div><label style={label}>Status</label><select style={field} value={p.status} onChange={e => set('status', e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
            </div>

            {/* Ordered article sequencer */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
              <div style={{ ...label, marginBottom: '0.5rem' }}>Articles in this path ({items.length}) — in order</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginBottom: '0.5rem' }}>
                {items.length === 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No articles yet. Add from the dropdown below.</div>}
                {items.map((it, i) => (
                  <div key={it.article_id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.5rem', background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem' }}>
                    <span style={{ color: 'var(--text-muted)', width: 18 }}>{i + 1}.</span>
                    <span style={{ flex: 1 }}>{it.title} <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>({it.level})</span></span>
                    <button className="row-hover-btn" disabled={i === 0} onClick={() => move(i, -1)} title="Move up">↑</button>
                    <button className="row-hover-btn" disabled={i === items.length - 1} onClick={() => move(i, 1)} title="Move down">↓</button>
                    <button className="row-hover-btn danger" onClick={() => removeItem(i)} title="Remove">✕</button>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <select style={{ ...field, flex: 1 }} value={addId} onChange={e => setAddId(e.target.value)}>
                  <option value="">Add an article…</option>
                  {available.map(a => <option key={a.id} value={a.id}>{a.title} ({a.level})</option>)}
                </select>
                <button className="btn-cancel" onClick={addArticle} disabled={!addId}>Add</button>
              </div>
            </div>

            {/* Per-site publish */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
              <div style={{ ...label, marginBottom: '0.5rem' }}>Publish this path on sites</div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                {sites.map(s => (
                  <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', cursor: 'pointer', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.5rem' }}>
                    <input type="checkbox" checked={!!siteFlags[s.id]} onChange={e => setSiteFlags(f => ({ ...f, [s.id]: e.target.checked }))} />
                    <SiteIcon siteId={s.id} size={14} /> {s.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={save} disabled={saving || loading}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </div>
  )
}
