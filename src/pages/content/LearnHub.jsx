import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useSite } from '../../context/SiteContext'
import { SiteIcon } from '../../components/SiteIcon'
import LearnArticleEditor from './LearnArticleEditor'
import LearnPathEditor from './LearnPathEditor'

const API = `${API_BASE}/api`
const LEVELS = ['Beginner', 'Intermediate', 'Expert', 'All']
const STATUSES = ['draft', 'review', 'published', 'archived']
const STATUS_COLOR = { draft: 'var(--text-muted)', review: 'var(--orange)', published: 'var(--green)', archived: 'var(--red)' }

// Learn Hub authoring home: articles (per-site publish state + filters) and
// learning paths. Editors are LearnArticleEditor / LearnPathEditor.
export default function LearnHub() {
  const { sites } = useSite()
  const [view, setView] = useState('articles') // articles | paths
  const [articles, setArticles] = useState([])
  const [paths, setPaths] = useState([])
  const [loading, setLoading] = useState(true)
  const [site, setSite] = useState('')
  const [level, setLevel] = useState('')
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)      // article id | 'new'
  const [editingPath, setEditingPath] = useState(null) // path id | 'new'
  const [drift, setDrift] = useState([])
  const [showDrift, setShowDrift] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (view === 'articles') {
        const params = new URLSearchParams()
        if (site) params.set('site', site)
        if (level) params.set('level', level)
        if (status) params.set('status', status)
        if (q.trim()) params.set('q', q.trim())
        const d = await authFetch(`${API}/learn/articles?${params}`).then(r => r.ok ? r.json() : { articles: [] })
        setArticles(d.articles || [])
      } else {
        const d = await authFetch(`${API}/learn/paths`).then(r => r.ok ? r.json() : { paths: [] })
        setPaths(d.paths || [])
      }
    } catch { /* keep prior */ }
    try { const d = await authFetch(`${API}/learn/drift?_=${Date.now()}`).then(r => r.ok ? r.json() : { drifted: [] }); setDrift(d.drifted || []) } catch { /* ignore */ }
    setLoading(false)
  }, [view, site, level, status, q])

  useEffect(() => { load() }, [load])

  const reconcile = async (articleId, siteId) => {
    await authFetch(`${API}/learn/articles/${articleId}/sites/${siteId}/reconcile`, { method: 'POST' })
    load()
  }

  const siteName = id => sites.find(s => s.id === id)?.name || `#${id}`
  // Inline per-row drift flag (#2779): group drifted variants by base article so
  // each affected row shows a badge, not just the collapsible summary panel above.
  const driftByArticle = drift.reduce((m, d) => { (m[d.article_id] = m[d.article_id] || []).push(d.site_id); return m }, {})
  const seg = on => ({ padding: '0.35rem 0.9rem', borderRadius: 6, cursor: 'pointer', fontSize: '0.82rem', border: `1px solid ${on ? 'var(--blue)' : 'var(--border)'}`, background: on ? 'var(--blue)' : 'var(--card)', color: on ? 'white' : 'var(--text)', fontWeight: on ? 700 : 500 })

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📚 Learn Hub <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>— authored once, published per site</span></h3>
        {view === 'articles'
          ? <button className="btn-save" onClick={() => setEditing('new')}>+ New Article</button>
          : <button className="btn-save" onClick={() => setEditingPath('new')}>+ New Path</button>}
      </div>

      {drift.length > 0 && (
        <div style={{ margin: '0.75rem 1.25rem 0', border: '1px solid var(--orange)', borderRadius: 'var(--radius)', background: 'rgba(245,158,11,0.08)', padding: '0.6rem 0.75rem' }}>
          <button onClick={() => setShowDrift(s => !s)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'var(--orange)', fontSize: '0.85rem' }}>
            {showDrift ? '▼' : '▶'} ⚠️ {drift.length} site variant{drift.length === 1 ? '' : 's'} may be out of sync with their base article
          </button>
          {showDrift && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.5rem' }}>
              {drift.map((d, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.5rem' }}>
                  <SiteIcon siteId={d.site_id} size={14} />
                  <span style={{ flex: 1 }}>{d.title} <span style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.72rem' }}>({d.slug})</span> — {siteName(d.site_id)}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>base edited {new Date(d.base_updated_at).toLocaleDateString()}</span>
                  <button className="row-hover-btn" onClick={() => setEditing(d.article_id)}>Edit variant</button>
                  <button className="row-hover-btn" onClick={() => reconcile(d.article_id, d.site_id)} title="Mark the variant as reviewed/up-to-date">Reconcile</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem 1.25rem 0' }}>
        <button onClick={() => setView('articles')} style={seg(view === 'articles')}>📄 Articles</button>
        <button onClick={() => setView('paths')} style={seg(view === 'paths')}>🧭 Paths</button>
      </div>

      {view === 'articles' && (
        <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem 1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input placeholder="Search title or slug…" value={q} onChange={e => setQ(e.target.value)}
            style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.85rem', minWidth: 200 }} />
          <select className="opp-filter" value={site} onChange={e => setSite(e.target.value)}><option value="">All sites</option>{sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select className="opp-filter" value={level} onChange={e => setLevel(e.target.value)}><option value="">All levels</option>{LEVELS.map(l => <option key={l} value={l}>{l}</option>)}</select>
          <select className="opp-filter" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</select>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>{articles.length} article{articles.length === 1 ? '' : 's'}</span>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        {view === 'articles' ? (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
                {['Title', 'Level', 'Status', 'Published on', 'Updated', ''].map((h, i) => (
                  <th key={i} style={{ padding: '0.6rem 0.75rem', textAlign: i > 2 && i < 5 ? 'center' : 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</td></tr>
                : articles.length === 0 ? <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>No articles. Click “New Article” to start.</td></tr>
                : articles.map(a => (
                  <tr key={a.id} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }} onClick={() => setEditing(a.id)}>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        {a.title}
                        {driftByArticle[a.id] && (
                          <span title={`Variant drift: ${driftByArticle[a.id].map(siteName).join(', ')} out of sync with base — click to reconcile`}
                            style={{ fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--orange)', background: 'rgba(245,158,11,0.14)', padding: '0.05rem 0.35rem', borderRadius: 999, whiteSpace: 'nowrap' }}>
                            ⚠️ drift ×{driftByArticle[a.id].length}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{a.slug}</div>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem' }}><span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.7rem' }}>{a.level}</span></td>
                    <td style={{ padding: '0.6rem 0.75rem' }}><span className="badge" style={{ background: `${STATUS_COLOR[a.status]}22`, color: STATUS_COLOR[a.status], fontWeight: 600 }}>{a.status}</span>{a.publish_at && a.status !== 'published' && <span title="Scheduled" style={{ marginLeft: 4 }}>⏰</span>}</td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {a.site_flags.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>}
                        {a.site_flags.map(f => (
                          <span key={f.site_id} title={`${siteName(f.site_id)} — ${f.is_published ? 'published' : 'flagged (unpublished)'}${f.has_variant ? ', variant' : ''}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 2, opacity: f.is_published ? 1 : 0.4, padding: '0.1rem 0.3rem', borderRadius: 4, border: `1px solid ${f.is_published ? 'var(--green)' : 'var(--border)'}` }}>
                            <SiteIcon siteId={f.site_id} size={14} />{f.has_variant && <span style={{ fontSize: '0.6rem' }}>✎</span>}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.updated_at ? new Date(a.updated_at).toLocaleDateString() : '—'}</td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right' }} onClick={e => e.stopPropagation()}><button className="row-hover-btn" onClick={() => setEditing(a.id)}>Edit</button></td>
                  </tr>
                ))}
            </tbody>
          </table>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
                {['Path', 'Level', 'Status', 'Articles', 'Published on', ''].map((h, i) => (
                  <th key={i} style={{ padding: '0.6rem 0.75rem', textAlign: i > 2 && i < 5 ? 'center' : 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</td></tr>
                : paths.length === 0 ? <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>No paths. Click “New Path” to start.</td></tr>
                : paths.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }} onClick={() => setEditingPath(p.id)}>
                    <td style={{ padding: '0.6rem 0.75rem' }}><div style={{ fontWeight: 600 }}>{p.title}</div><div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{p.slug}</div></td>
                    <td style={{ padding: '0.6rem 0.75rem' }}><span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.7rem' }}>{p.level}</span></td>
                    <td style={{ padding: '0.6rem 0.75rem' }}><span className="badge" style={{ background: `${STATUS_COLOR[p.status]}22`, color: STATUS_COLOR[p.status], fontWeight: 600 }}>{p.status}</span></td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>{p.item_count}</td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {p.site_flags.filter(f => f.is_published).length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>}
                        {p.site_flags.filter(f => f.is_published).map(f => <SiteIcon key={f.site_id} siteId={f.site_id} size={14} />)}
                      </div>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'right' }} onClick={e => e.stopPropagation()}><button className="row-hover-btn" onClick={() => setEditingPath(p.id)}>Edit</button></td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      {editing != null && <LearnArticleEditor articleId={editing === 'new' ? null : editing} sites={sites} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
      {editingPath != null && <LearnPathEditor pathId={editingPath === 'new' ? null : editingPath} sites={sites} onClose={() => setEditingPath(null)} onSaved={() => { setEditingPath(null); load() }} />}
    </div>
  )
}
