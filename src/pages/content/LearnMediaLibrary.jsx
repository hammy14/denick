import { useState, useEffect, useRef } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'

const API = `${API_BASE}/api`

// Central Learn Hub media library: upload once, reuse anywhere, with alt text
// (accessibility + SEO). "Insert" drops a markdown image into the article body.
export default function LearnMediaLibrary({ onInsert, onClose }) {
  const showToast = useToast()
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const load = () => authFetch(`${API}/learn/media`).then(r => r.ok ? r.json() : { media: [] }).then(d => { setMedia(d.media || []); setLoading(false) }).catch(() => setLoading(false))
  useEffect(() => { load() }, [])

  const upload = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      setUploading(true)
      try {
        const res = await authFetch(`${API}/learn/media`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl: reader.result, alt_text: file.name.replace(/\.[^.]+$/, '') }) })
        const d = await res.json()
        if (!res.ok) throw new Error(d.error || 'upload failed')
        showToast('Uploaded', 'success'); load()
      } catch (e) { showToast(e.message || 'Upload failed', 'error') }
      setUploading(false)
    }
    reader.readAsDataURL(file)
  }

  const saveAlt = async (m, alt) => { await authFetch(`${API}/learn/media/${m.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alt_text: alt }) }) }
  const del = async (m) => { if (!window.confirm('Delete this image?')) return; await authFetch(`${API}/learn/media/${m.id}`, { method: 'DELETE' }); load() }

  return (
    <div className="panel-overlay" style={{ zIndex: 60 }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true" style={{ maxWidth: 720, width: '92vw', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}>
        <div className="panel-header">
          <h3>🖼 Media Library</h3>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>
        <div className="panel-body" style={{ overflowY: 'auto' }}>
          <div style={{ marginBottom: '0.75rem' }}>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" style={{ display: 'none' }} onChange={e => upload(e.target.files?.[0])} />
            <button className="btn-save" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? 'Uploading…' : '⬆️ Upload image'}</button>
          </div>
          {loading ? <p style={{ color: 'var(--text-muted)' }}>Loading…</p> : media.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No media yet. Upload an image to start.</p> : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
              {media.map(m => (
                <div key={m.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <img src={m.url} alt={m.alt_text} style={{ width: '100%', height: 110, objectFit: 'contain', background: 'var(--gray-50)', borderRadius: 4 }} />
                  <input defaultValue={m.alt_text} placeholder="Alt text" onBlur={e => saveAlt(m, e.target.value)}
                    style={{ width: '100%', padding: '0.3rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, fontSize: '0.78rem', boxSizing: 'border-box' }} />
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    <button className="btn-cancel" style={{ flex: 1, fontSize: '0.75rem' }} onClick={() => onInsert(`![${m.alt_text || ''}](${m.url})`)}>Insert</button>
                    <button className="row-hover-btn danger" onClick={() => del(m)} title="Delete">✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer"><button className="btn-cancel" onClick={onClose}>Close</button></div>
      </div>
    </div>
  )
}
