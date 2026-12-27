import { useState, useEffect, useCallback, useRef } from 'react'
import Runbooks from './Runbooks'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useSite } from '../../context/SiteContext'
import { useToast } from '../../components/Toast'
import { MarkdownPreview } from '../../components/MarkdownPreview'

const API = `${API_BASE}/api/site-documents`

const CATS = [
  { key: 'qrg', label: 'QRGs', color: '#0d9488' },
  { key: 'admin_doc', label: 'Admin Documents', color: '#3b82f6' },
  { key: 'screenshot', label: 'Screenshots', color: '#8b5cf6' },
  { key: 'link', label: 'Links', color: '#f59e0b' },
  { key: 'other', label: 'Other', color: '#64748b' },
]
const CAT_LABEL = Object.fromEntries(CATS.map(c => [c.key, c.label]))
const CAT_COLOR = Object.fromEntries(CATS.map(c => [c.key, c.color]))
const CAT_ORDER = CATS.map(c => c.key)

function fileKindLabel(d) {
  if (d.kind === 'link') return 'URL'
  if (d.kind === 'markdown') return 'MD'
  if ((d.mime_type || '').includes('pdf')) return 'PDF'
  if ((d.mime_type || '').startsWith('image/')) return 'IMG'
  return 'FILE'
}
function badgeColor(label) {
  return { PDF: '#ef4444', MD: '#0d9488', IMG: '#8b5cf6', URL: '#f59e0b', FILE: '#64748b' }[label] || '#64748b'
}
function fmtSize(n) {
  if (!n) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}
function fmtDate(s) { try { return new Date(s).toLocaleDateString() } catch { return '' } }

export default function QRGPage() {
  const { activeSite } = useSite()
  const showToast = useToast()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(false)
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [selId, setSelId] = useState(null)
  const [selDoc, setSelDoc] = useState(null)
  const [fileUrl, setFileUrl] = useState('')
  const [viewerLoading, setViewerLoading] = useState(false)
  const [modal, setModal] = useState(null) // 'upload' | 'markdown' | 'link'
  const [editing, setEditing] = useState(null)
  const [view, setView] = useState('docs') // docs | runbooks
  const objUrlRef = useRef('')
  const segStyle = on => ({ padding: '0.4rem 1rem', borderRadius: 6, cursor: 'pointer', fontSize: '0.85rem',
    border: `1px solid ${on ? 'var(--blue)' : 'var(--border)'}`, background: on ? 'var(--blue)' : 'var(--card)',
    color: on ? 'white' : 'var(--text)', fontWeight: on ? 700 : 500 })

  const load = useCallback(async () => {
    if (!activeSite) return
    setLoading(true)
    try {
      const res = await authFetch(`${API}?site_id=${activeSite.id}`)
      const data = res.ok ? await res.json() : []
      setDocs(Array.isArray(data) ? data : [])
    } catch { setDocs([]) }
    setLoading(false)
  }, [activeSite])

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  // Revoke any object URL when it changes or on unmount.
  useEffect(() => () => { if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current) }, [])

  async function select(doc) {
    setSelId(doc.id)
    if (objUrlRef.current) { URL.revokeObjectURL(objUrlRef.current); objUrlRef.current = '' }
    setFileUrl('')
    if (doc.kind === 'markdown') {
      setViewerLoading(true)
      try {
        const res = await authFetch(`${API}/${doc.id}`)
        setSelDoc(res.ok ? await res.json() : doc)
      } catch { setSelDoc(doc) }
      setViewerLoading(false)
    } else if (doc.kind === 'file') {
      setSelDoc(doc)
      setViewerLoading(true)
      try {
        const res = await authFetch(`${API}/${doc.id}/file`)
        if (res.ok) {
          const blob = await res.blob()
          const url = URL.createObjectURL(blob)
          objUrlRef.current = url
          setFileUrl(url)
        }
      } catch { /* show fallback */ }
      setViewerLoading(false)
    } else {
      setSelDoc(doc)
    }
  }

  async function downloadFile(doc) {
    try {
      const res = await authFetch(`${API}/${doc.id}/file?download=1`)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = doc.file_name || doc.title; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch { showToast('Download failed', 'error') }
  }

  async function remove(doc) {
    if (!window.confirm(`Delete "${doc.title}"?`)) return
    try {
      const res = await authFetch(`${API}/${doc.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      showToast('Deleted', 'info')
      if (selId === doc.id) { setSelId(null); setSelDoc(null) }
      load()
    } catch { showToast('Delete failed', 'error') }
  }

  if (!activeSite) {
    return <div className="opp-section"><div className="opp-empty">Select a site to view its documents.</div></div>
  }

  const filtered = docs.filter(d =>
    (cat === 'all' || d.category === cat) &&
    (!q || `${d.title} ${d.tags || ''} ${d.description || ''}`.toLowerCase().includes(q.toLowerCase()))
  )
  const groups = {}
  filtered.forEach(d => { (groups[d.category] = groups[d.category] || []).push(d) })

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap', marginBottom: 'var(--sp-4)' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>📖 QRG &amp; Documents</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Quick reference guides, admin runbooks, screenshots and links for <strong>{activeSite.name}</strong>.
          </p>
        </div>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>🔒 Admin only</span>
      </div>

      {/* Section toggle: site documents vs operational runbooks */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: 'var(--sp-3)' }}>
        <button onClick={() => setView('docs')} style={segStyle(view === 'docs')}>📄 Site Docs</button>
        <button onClick={() => setView('runbooks')} style={segStyle(view === 'runbooks')}>📓 Runbooks</button>
      </div>

      {view === 'runbooks' ? <Runbooks /> : (<>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: 'var(--sp-3)', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220, display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
          🔎 <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search titles, tags…" style={{ border: 'none', outline: 'none', flex: 1, fontSize: '0.88rem', fontFamily: 'inherit', background: 'transparent', color: 'var(--text)' }} />
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[{ key: 'all', label: 'All' }, ...CATS].map(c => {
            const n = c.key === 'all' ? docs.length : docs.filter(d => d.category === c.key).length
            return (
              <button key={c.key} onClick={() => setCat(c.key)} style={{
                padding: '0.4rem 0.75rem', borderRadius: 999, border: '1px solid var(--border)', cursor: 'pointer',
                fontSize: '0.78rem', fontWeight: 600,
                background: cat === c.key ? 'var(--blue)' : 'var(--card)', color: cat === c.key ? '#fff' : 'var(--text-muted)',
              }}>{c.label} <span style={{ opacity: 0.8, fontSize: '0.68rem' }}>{n}</span></button>
            )
          })}
        </div>
        <button className="btn-cancel" onClick={() => setModal('upload')}>⬆️ Upload</button>
        <button className="btn-cancel" onClick={() => { setEditing(null); setModal('link') }}>🔗 Link</button>
        <button className="btn-save" onClick={() => { setEditing(null); setModal('markdown') }}>＋ New doc</button>
      </div>

      {/* Two-pane */}
      <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 'var(--sp-4)', alignItems: 'start' }}>
        {/* List */}
        <div className="opp-section" style={{ padding: 0 }}>
          <div className="opp-header" style={{ padding: '0.7rem 1rem' }}><h3 style={{ fontSize: '0.8rem' }}>Documents</h3><span className="record-count">{filtered.length}</span></div>
          {loading ? (
            <div className="opp-empty">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="opp-empty" style={{ padding: 'var(--sp-5)', textAlign: 'center' }}>
              No documents yet. Use <strong>Upload</strong>, <strong>Link</strong>, or <strong>New doc</strong> to add one.
            </div>
          ) : (
            CAT_ORDER.filter(c => groups[c]).map(c => (
              <div key={c}>
                <div style={{ padding: '0.5rem 1rem 0.2rem', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ width: 3, height: 12, borderRadius: 2, background: CAT_COLOR[c] }} />{CAT_LABEL[c]}
                </div>
                {groups[c].map(d => {
                  const lbl = fileKindLabel(d)
                  return (
                    <div key={d.id} onClick={() => select(d)} style={{
                      display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.6rem 1rem', cursor: 'pointer',
                      borderLeft: `3px solid ${selId === d.id ? 'var(--blue)' : 'transparent'}`,
                      background: selId === d.id ? 'rgba(59,130,246,0.08)' : 'transparent',
                    }}>
                      <span style={{ width: 34, height: 34, borderRadius: 7, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.58rem', fontWeight: 800, color: '#fff', background: badgeColor(lbl) }}>{lbl}</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 600, lineHeight: 1.2 }}>
                          {d.title}
                          {d.site_id == null && <span style={{ marginLeft: '0.35rem', fontSize: '0.56rem', fontWeight: 800, textTransform: 'uppercase', color: '#0d9488', background: 'rgba(13,148,136,0.12)', padding: '0.05rem 0.3rem', borderRadius: 4 }}>shared</span>}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {d.size_bytes ? `${fmtSize(d.size_bytes)} · ` : ''}{fmtDate(d.created_at)}{d.uploaded_by ? ` · ${d.uploaded_by}` : ''}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Viewer */}
        <div className="opp-section" style={{ minHeight: 540 }}>
          {!selDoc ? (
            <div className="opp-empty" style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📄</div>
              Select a document to view it here.
            </div>
          ) : (
            <>
              <div className="opp-header" style={{ alignItems: 'flex-start' }}>
                <div>
                  <h3>{selDoc.title}</h3>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
                    <span>{CAT_LABEL[selDoc.category]}</span>
                    {selDoc.size_bytes ? <span>{fmtSize(selDoc.size_bytes)}</span> : null}
                    <span>Updated {fmtDate(selDoc.updated_at || selDoc.created_at)}</span>
                    {selDoc.uploaded_by && <span>by {selDoc.uploaded_by}</span>}
                    {selDoc.site_id == null && <span style={{ color: '#0d9488' }}>shared across sites</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                  {selDoc.kind === 'file' && <button className="row-hover-btn" onClick={() => downloadFile(selDoc)}>⬇ Download</button>}
                  {selDoc.kind === 'link' && <a className="row-hover-btn" href={selDoc.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--blue)' }}>↗ Open</a>}
                  {selDoc.kind === 'markdown' && <button className="row-hover-btn" onClick={() => { setEditing(selDoc); setModal('markdown') }}>✎ Edit</button>}
                  {selDoc.kind === 'link' && <button className="row-hover-btn" onClick={() => { setEditing(selDoc); setModal('link') }}>✎ Edit</button>}
                  <button className="row-hover-btn danger" onClick={() => remove(selDoc)}>🗑 Delete</button>
                </div>
              </div>
              <div style={{ padding: 'var(--sp-4)' }}>
                {viewerLoading ? (
                  <div className="opp-loading">Loading…</div>
                ) : selDoc.kind === 'markdown' ? (
                  selDoc.content ? <MarkdownPreview content={selDoc.content} /> : <div className="opp-empty">This document is empty. Use Edit to add content.</div>
                ) : selDoc.kind === 'link' ? (
                  <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'center', maxWidth: 520 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 10, background: '#f59e0b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>🔗</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{selDoc.title}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '0.25rem 0', wordBreak: 'break-all' }}>{selDoc.url}</div>
                      <a href={selDoc.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: 'var(--blue)', fontWeight: 600 }}>Open in new tab ↗</a>
                    </div>
                  </div>
                ) : !fileUrl ? (
                  <div className="opp-empty">Preview unavailable. <button className="row-hover-btn" onClick={() => downloadFile(selDoc)} style={{ color: 'var(--blue)' }}>Download instead</button></div>
                ) : (selDoc.mime_type || '').startsWith('image/') ? (
                  <div style={{ textAlign: 'center' }}><img src={fileUrl} alt={selDoc.title} style={{ maxWidth: '100%', maxHeight: 620, borderRadius: 8, border: '1px solid var(--border)' }} /></div>
                ) : (selDoc.mime_type || '').includes('pdf') ? (
                  <iframe title={selDoc.title} src={fileUrl} style={{ width: '100%', height: 640, border: '1px solid var(--border)', borderRadius: 8 }} />
                ) : (
                  <div className="opp-empty">No inline preview for this file type. <button className="row-hover-btn" onClick={() => downloadFile(selDoc)} style={{ color: 'var(--blue)' }}>Download</button></div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      </>)}

      {modal && (
        <DocModal
          mode={modal}
          editing={editing}
          siteId={activeSite.id}
          siteName={activeSite.name}
          onClose={() => { setModal(null); setEditing(null) }}
          onSaved={(id) => { setModal(null); setEditing(null); load().then(() => id && setSelId(id)) }}
          showToast={showToast}
        />
      )}
    </div>
  )
}

// Create/edit modal for upload (file), markdown doc, or link.
function DocModal({ mode, editing, siteId, siteName, onClose, onSaved, showToast }) {
  const isEdit = !!editing
  const [title, setTitle] = useState(editing?.title || '')
  const [category, setCategory] = useState(editing?.category || (mode === 'upload' ? 'admin_doc' : mode === 'link' ? 'link' : 'qrg'))
  const [tags, setTags] = useState(editing?.tags || '')
  const [content, setContent] = useState('')
  const [url, setUrl] = useState(editing?.url || '')
  const [shared, setShared] = useState(editing ? editing.site_id == null : false)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)

  // When editing a markdown doc, fetch its content.
  useEffect(() => {
    if (isEdit && editing.kind === 'markdown') {
      authFetch(`${API}/${editing.id}`).then(r => r.ok ? r.json() : null).then(d => { if (d) setContent(d.content || '') }).catch(() => {})
    }
  }, [isEdit, editing])

  async function save() {
    if (!title.trim() && mode !== 'upload') return showToast('Title required', 'error')
    setBusy(true)
    try {
      let res
      const scope = shared ? 'shared' : siteId
      if (isEdit) {
        res = await authFetch(`${API}/${editing.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, category, tags, content, url }),
        })
      } else if (mode === 'upload') {
        if (!file) { setBusy(false); return showToast('Choose a file', 'error') }
        const fd = new FormData()
        fd.append('file', file)
        fd.append('title', title || file.name)
        fd.append('category', category)
        fd.append('tags', tags)
        fd.append('site_id', scope)
        res = await authFetch(`${API}/upload`, { method: 'POST', body: fd })
      } else {
        res = await authFetch(API, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, category, tags, kind: mode === 'link' ? 'link' : 'markdown', content, url, site_id: scope }),
        })
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Save failed')
      showToast(isEdit ? 'Saved' : 'Added', 'success')
      onSaved(data.id)
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
      setBusy(false)
    }
  }

  const titleText = isEdit ? 'Edit document' : mode === 'upload' ? 'Upload file' : mode === 'link' ? 'Add link' : 'New document'
  const catOptions = CATS.filter(c => mode === 'link' ? true : c.key !== 'link')

  return (
    <div className="panel-overlay" onClick={e => e.target === e.currentTarget && onClose()} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
      <div style={{ background: 'var(--card)', borderRadius: 'var(--radius)', width: mode === 'markdown' ? 760 : 520, maxWidth: '100%', maxHeight: '90vh', overflow: 'auto', boxShadow: 'var(--shadow-lg)' }}>
        <div className="opp-header"><h3>{titleText}</h3><button className="panel-close" onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button></div>
        <div style={{ padding: 'var(--sp-4)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
          {mode === 'upload' && !isEdit && (
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>File (max 10MB)
              <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} style={{ display: 'block', marginTop: '0.3rem', fontSize: '0.82rem' }} />
            </label>
          )}
          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Title
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Document title" style={inp} />
          </label>
          <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, flex: 1 }}>Category
              <select value={category} onChange={e => setCategory(e.target.value)} style={inp}>
                {catOptions.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </label>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, flex: 1 }}>Tags
              <input value={tags} onChange={e => setTags(e.target.value)} placeholder="comma, separated" style={inp} />
            </label>
          </div>
          {mode === 'link' && (
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>URL
              <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://…" style={inp} />
            </label>
          )}
          {mode === 'markdown' && (
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Content (markdown)
              <textarea value={content} onChange={e => setContent(e.target.value)} rows={14} placeholder="# Heading&#10;&#10;Write the guide in markdown…" style={{ ...inp, fontFamily: 'monospace', fontSize: '0.82rem', resize: 'vertical' }} />
            </label>
          )}
          {!isEdit && (
            <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input type="checkbox" checked={shared} onChange={e => setShared(e.target.checked)} />
              Shared across all sites (otherwise filed under {siteName})
            </label>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: 'var(--sp-2)' }}>
            <button className="btn-cancel" onClick={onClose} disabled={busy}>Cancel</button>
            <button className="btn-save" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

const inp = { width: '100%', padding: '0.5rem 0.7rem', borderRadius: 6, border: '1px solid var(--border)', fontSize: '0.85rem', fontFamily: 'inherit', marginTop: '0.3rem', boxSizing: 'border-box', background: 'var(--card)', color: 'var(--text)' }
