import { useState, useEffect, useRef } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import { SiteIcon } from '../../components/SiteIcon'
import LearnMediaLibrary from './LearnMediaLibrary'

const API = `${API_BASE}/api`
const LEVELS = ['Beginner', 'Intermediate', 'Expert', 'All']
const STATUSES = ['draft', 'review', 'published', 'archived']
// Common interactive tools, inserted by key as {{widget: key}} rather than
// migrating React widgets. (Validity per site is enforced by pre-publish lint, #2646.)
const WIDGET_KEYS = ['price-calculator', 'grading-roi', 'trade-calculator', 'deck-value', 'set-checklist', 'population-report']

const slugify = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 200)
const field = { width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)', boxSizing: 'border-box', fontFamily: 'inherit' }
const label = { display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }

export default function LearnArticleEditor({ articleId, sites, onClose, onSaved }) {
  const showToast = useToast()
  const isNew = !articleId
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [slugEdited, setSlugEdited] = useState(!isNew)
  const [a, setA] = useState({ title: '', slug: '', level: 'All', excerpt: '', seo_title: '', seo_description: '', body: '', status: 'draft', publish_at: '' })
  const [siteState, setSiteState] = useState({}) // siteId -> { is_published, override, variant_title, variant_body }
  const [priorSites, setPriorSites] = useState(new Set())
  const [widget, setWidget] = useState(WIDGET_KEYS[0])
  const [showHistory, setShowHistory] = useState(false)
  const [versions, setVersions] = useState([])
  const [lint, setLint] = useState(null)
  const [showMedia, setShowMedia] = useState(false)
  const bodyRef = useRef(null)

  // Insert text at the cursor in the body textarea (used by widget + media insert).
  const insertAtCursor = (text) => {
    const el = bodyRef.current
    if (el && typeof el.selectionStart === 'number') {
      const { selectionStart: s, selectionEnd: e } = el
      set('body', a.body.slice(0, s) + text + a.body.slice(e))
    } else {
      set('body', a.body ? `${a.body}\n${text}` : text)
    }
  }

  const runLint = async () => {
    // Scope widget checks to a published site if any, else site 1.
    const siteId = sites.find(s => siteOf(s.id).is_published)?.id || (sites[0]?.id ?? null)
    try {
      const res = await authFetch(`${API}/learn/lint`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: a.body, seo_title: a.seo_title, seo_description: a.seo_description, siteId }) })
      setLint(await res.json())
    } catch { setLint({ ok: false }) }
  }

  const toggleHistory = () => {
    const next = !showHistory
    setShowHistory(next)
    if (next && !isNew) {
      authFetch(`${API}/learn/articles/${articleId}/versions`).then(r => r.ok ? r.json() : { versions: [] }).then(d => setVersions(d.versions || [])).catch(() => {})
    }
  }
  const restore = async (vid) => {
    if (!window.confirm('Restore this version? The current content is snapshotted first, so this is reversible.')) return
    const res = await authFetch(`${API}/learn/articles/${articleId}/versions/${vid}/restore`, { method: 'POST' })
    if (res.ok) { showToast('Version restored', 'success'); onSaved() }
    else showToast('Restore failed', 'error')
  }

  useEffect(() => {
    if (isNew) return
    let active = true
    authFetch(`${API}/learn/articles/${articleId}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!active || !d) return
        const art = d.article
        setA({
          title: art.title || '', slug: art.slug || '', level: art.level || 'All', excerpt: art.excerpt || '',
          seo_title: art.seo_title || '', seo_description: art.seo_description || '', body: art.body || '',
          status: art.status || 'draft', publish_at: art.publish_at ? art.publish_at.slice(0, 16) : '',
        })
        const st = {}; const prior = new Set()
        for (const s of (d.sites || [])) {
          prior.add(s.site_id)
          st[s.site_id] = { is_published: !!s.is_published, override: !!(s.variant_title || s.variant_body), variant_title: s.variant_title || '', variant_body: s.variant_body || '' }
        }
        setSiteState(st); setPriorSites(prior)
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [articleId, isNew])

  const set = (k, v) => setA(p => ({ ...p, [k]: v }))
  const onTitle = v => { set('title', v); if (!slugEdited) set('slug', slugify(v)) }
  const siteOf = id => siteState[id] || { is_published: false, override: false, variant_title: '', variant_body: '' }
  const setSite = (id, patch) => setSiteState(p => ({ ...p, [id]: { ...siteOf(id), ...patch } }))

  const insertWidget = () => insertAtCursor(`{{widget: ${widget}}}`)

  async function save() {
    if (!a.title.trim() || !a.slug.trim()) { showToast('Title and slug are required', 'error'); return }
    setSaving(true)
    try {
      const payload = { ...a, publish_at: a.publish_at || null }
      let id = articleId
      if (isNew) {
        const res = await authFetch(`${API}/learn/articles`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        const d = await res.json(); if (!res.ok) throw new Error(d.error || 'create failed'); id = d.id
      } else {
        const res = await authFetch(`${API}/learn/articles/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) throw new Error((await res.json()).error || 'update failed')
      }
      // Persist per-site flags/variants for every site that is on, overridden, or previously had a row.
      for (const s of sites) {
        const st = siteOf(s.id)
        if (!st.is_published && !st.override && !priorSites.has(s.id)) continue
        await authFetch(`${API}/learn/articles/${id}/sites/${s.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_published: st.is_published, variant_title: st.override ? st.variant_title : '', variant_body: st.override ? st.variant_body : '' }),
        })
      }
      showToast(isNew ? 'Article created' : 'Article saved', 'success')
      onSaved()
    } catch (e) { showToast(e.message || 'Save failed', 'error') }
    setSaving(false)
  }

  return (
    <div className="panel-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true" style={{ maxWidth: 820, width: '94vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        <div className="panel-header">
          <h3>{isNew ? '📚 New Learn Hub article' : '📚 Edit article'}</h3>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            {!isNew && <button className="row-hover-btn" onClick={toggleHistory} title="Version history">🕘 History</button>}
            <button className="panel-close" onClick={onClose}>✕</button>
          </div>
        </div>
        {loading ? (
          <div className="panel-body"><p style={{ color: 'var(--text-muted)' }}>Loading…</p></div>
        ) : (
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', overflowY: 'auto' }}>
          {lint && (
            <div style={{ border: `1px solid ${lint.clean ? 'var(--green)' : 'var(--orange)'}`, borderRadius: 'var(--radius)', padding: '0.6rem', fontSize: '0.82rem' }}>
              {lint.clean ? <span style={{ color: 'var(--green)', fontWeight: 600 }}>✓ Pre-publish check passed — no issues.</span> : (
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--orange)', marginBottom: '0.3rem' }}>⚠️ Pre-publish check found issues:</div>
                  {lint.issues?.unknownWidgets?.length > 0 && <div>Unknown/unavailable widgets: {lint.issues.unknownWidgets.join(', ')}</div>}
                  {lint.issues?.brokenLinks?.length > 0 && <div>Broken internal links: {lint.issues.brokenLinks.join(', ')}</div>}
                  {lint.issues?.missingSeo?.length > 0 && <div>Missing: {lint.issues.missingSeo.join(', ')}</div>}
                </div>
              )}
            </div>
          )}
          {showHistory && (
            <div style={{ border: '1px solid var(--blue)', borderRadius: 'var(--radius)', padding: '0.6rem' }}>
              <div style={{ ...label, marginBottom: '0.4rem', color: 'var(--blue)' }}>Version history ({versions.length})</div>
              {versions.length === 0 ? <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No versions yet.</div> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: 180, overflowY: 'auto' }}>
                  {versions.map(v => (
                    <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', padding: '0.25rem 0.4rem', background: 'var(--gray-50)', borderRadius: 4 }}>
                      <span style={{ color: 'var(--text-muted)' }}>{new Date(v.saved_at).toLocaleString()}</span>
                      <span className="badge" style={{ fontSize: '0.65rem' }}>{v.status}</span>
                      <span style={{ color: 'var(--text-muted)' }}>{v.note}{v.saved_by ? ` · ${v.saved_by}` : ''}</span>
                      <button className="row-hover-btn" style={{ marginLeft: 'auto' }} onClick={() => restore(v.id)}>Restore</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <div>
            <label style={label}>Title *</label>
            <input style={field} value={a.title} onChange={e => onTitle(e.target.value)} placeholder="e.g. Your First Card Grade" />
          </div>
          <div>
            <label style={label}>Slug *</label>
            <input style={field} value={a.slug} onChange={e => { setSlugEdited(true); set('slug', slugify(e.target.value)) }} />
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>The URL-safe id (auto from the title; edit if needed). Changing it on a live article should be paired with a redirect.</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div><label style={label}>Level</label><select style={field} value={a.level} onChange={e => set('level', e.target.value)}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></div>
            <div><label style={label}>Status</label><select style={field} value={a.status} onChange={e => set('status', e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
            <div><label style={label}>Scheduled publish</label><input type="datetime-local" style={field} value={a.publish_at} onChange={e => set('publish_at', e.target.value)} /></div>
          </div>
          <div>
            <label style={label}>Excerpt</label>
            <input style={field} value={a.excerpt} onChange={e => set('excerpt', e.target.value)} placeholder="One-line summary" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div><label style={label}>SEO title</label><input style={field} value={a.seo_title} onChange={e => set('seo_title', e.target.value)} /></div>
            <div><label style={label}>SEO description</label><input style={field} value={a.seo_description} onChange={e => set('seo_description', e.target.value)} /></div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <label style={{ ...label, marginBottom: 0 }}>Body (base)</label>
              <span style={{ marginLeft: 'auto', display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                <select value={widget} onChange={e => setWidget(e.target.value)} style={{ fontSize: '0.75rem', padding: '0.15rem 0.3rem' }}>{WIDGET_KEYS.map(w => <option key={w}>{w}</option>)}</select>
                <button className="row-hover-btn" onClick={insertWidget} title="Insert an interactive tool by key">+ Widget</button>
                <button className="row-hover-btn" onClick={() => setShowMedia(true)} title="Insert an image from the media library">🖼 Media</button>
              </span>
            </div>
            <textarea ref={bodyRef} rows={10} style={{ ...field, fontFamily: 'monospace', fontSize: '0.82rem', resize: 'vertical' }} value={a.body} onChange={e => set('body', e.target.value)} placeholder={'Prose… insert tools as {{widget: price-calculator}}'} />
          </div>

          {/* Per-site publish + variant switcher */}
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
            <div style={{ ...label, marginBottom: '0.5rem' }}>Publish on sites &amp; variant overrides</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {sites.map(s => {
                const st = siteOf(s.id)
                return (
                  <div key={s.id} style={{ border: '1px solid var(--border)', borderRadius: 6, padding: '0.5rem 0.6rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <SiteIcon siteId={s.id} size={16} />
                      <strong style={{ fontSize: '0.85rem' }}>{s.name}</strong>
                      <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                        <input type="checkbox" checked={st.is_published} onChange={e => setSite(s.id, { is_published: e.target.checked })} /> Published
                      </label>
                      <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', marginLeft: 'auto' }}>
                        <input type="checkbox" checked={st.override} onChange={e => setSite(s.id, { override: e.target.checked })} /> Override content for this site
                      </label>
                    </div>
                    {st.override && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
                        <input style={field} placeholder="Variant title (optional — defaults to base)" value={st.variant_title} onChange={e => setSite(s.id, { variant_title: e.target.value })} />
                        <textarea rows={5} style={{ ...field, fontFamily: 'monospace', fontSize: '0.8rem', resize: 'vertical' }} placeholder="Variant body for this site (sports vs TCG wording, etc.)" value={st.variant_body} onChange={e => setSite(s.id, { variant_body: e.target.value })} />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        )}
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-cancel" onClick={runLint} disabled={loading} title="Check for broken links, unknown widgets, missing SEO">🔍 Check</button>
          <button className="btn-save" onClick={save} disabled={saving || loading}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
      {showMedia && <LearnMediaLibrary onInsert={(md) => { insertAtCursor(md); setShowMedia(false) }} onClose={() => setShowMedia(false)} />}
    </div>
  )
}
