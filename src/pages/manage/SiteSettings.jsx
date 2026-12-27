import { useState, useEffect, useRef } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useSite } from '../../context/SiteContext'
import { useToast } from '../../components/Toast'
import ConfirmDialog from '../../components/ConfirmDialog'
import { SiteSettingsIcon } from '../../components/SiteIcon'
import AddSiteWizard from './AddSiteWizard'
import QRCode from 'qrcode'

const API = `${API_BASE}/api/sites`
const EMPTY = { id: null, name: '', domain: '', local_port: 5173, db_prefix: '', theme_color: '#6366f1', icon: '', icon_path: '', db_name: '', is_active: true, description: '', directory: '', backend_command: '', backend_port: '', frontend_command: '', frontend_port: '', frontend_dir: '', backend_dir: '' }

// Service info is now stored in the database (Auth.sites table)
// and returned as part of each site object from the API

// QR Code Modal for sharing local network URLs
function QRModal({ site, onClose }) {
  const canvasRef = useRef(null)
  const [lanIp, setLanIp] = useState(null)
  const frontendPort = site.frontend_port
  const backendPort = site.backend_port
  // Default to backend port since it serves the SPA in production mode
  const primaryPort = backendPort || frontendPort

  useEffect(() => {
    fetch(`${API_BASE}/api/network-info`)
      .then(r => r.ok ? r.json() : { ip: window.location.hostname })
      .then(d => setLanIp(d.ip))
      .catch(() => setLanIp(window.location.hostname))
  }, [])

  const frontendUrl = lanIp && frontendPort ? `http://${lanIp}:${frontendPort}` : null
  const backendUrl = lanIp && backendPort ? `http://${lanIp}:${backendPort}` : null
  const defaultUrl = backendUrl || frontendUrl || (lanIp ? `http://${lanIp}:${site.local_port || 5174}` : null)
  const [activeUrl, setActiveUrl] = useState(null)

  useEffect(() => {
    if (lanIp && !activeUrl) {
      setActiveUrl(backendUrl || frontendUrl || `http://${lanIp}:${site.local_port || 5174}`)
    }
  }, [lanIp])

  useEffect(() => {
    if (canvasRef.current && activeUrl) {
      QRCode.toCanvas(canvasRef.current, activeUrl, {
        width: 220,
        margin: 2,
        color: { dark: '#1e293b', light: '#ffffff' }
      })
    }
  }, [activeUrl])

  function copyUrl() {
    navigator.clipboard.writeText(activeUrl)
  }

  if (!lanIp) return (
    <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={onClose}>
      <div style={{ background: 'var(--card)', borderRadius: 'var(--radius)', padding: '2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading network info...</p>
      </div>
    </div>
  )

  return (
    <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: 'var(--card)', borderRadius: 'var(--radius)', padding: '1.5rem', width: 340, textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', margin: 0 }}>📱 Share {site.name}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: 'var(--text-muted)' }}>✕</button>
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Scan this QR code with your phone to access <strong>{site.name}</strong> on your local network
        </p>

        {/* URL selector if multiple ports */}
        {(frontendUrl && backendUrl) && (
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.75rem' }}>
            <button
              onClick={() => setActiveUrl(frontendUrl)}
              style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', borderRadius: 4, border: '1px solid var(--border)', background: activeUrl === frontendUrl ? 'var(--blue)' : 'var(--card)', color: activeUrl === frontendUrl ? 'white' : 'var(--text)', cursor: 'pointer', fontWeight: 600 }}
            >🖥️ Frontend</button>
            <button
              onClick={() => setActiveUrl(backendUrl)}
              style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem', borderRadius: 4, border: '1px solid var(--border)', background: activeUrl === backendUrl ? 'var(--blue)' : 'var(--card)', color: activeUrl === backendUrl ? 'white' : 'var(--text)', cursor: 'pointer', fontWeight: 600 }}
            >⚙️ Backend</button>
          </div>
        )}

        {/* QR Code */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
          <canvas ref={canvasRef} style={{ borderRadius: 8, border: '1px solid var(--border)' }} />
        </div>

        {/* URL display */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.75rem' }}>
          <code style={{ background: 'var(--gray-100)', padding: '0.4rem 0.75rem', borderRadius: 6, fontSize: '0.82rem', fontWeight: 600, color: 'var(--blue)' }}>
            {activeUrl}
          </code>
          <button onClick={copyUrl} title="Copy URL" style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 4, padding: '0.3rem 0.5rem', cursor: 'pointer', fontSize: '0.75rem' }}>
            📋
          </button>
        </div>

        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0 }}>
          Both devices must be on the same Wi-Fi network
        </p>
      </div>
    </div>
  )
}

// One node of the per-site sitemap tree (from GET /api/sites/:id/sitemap-tree).
// Branches expand/collapse; leaves link to the live URL. First level is open.
function SiteMapNode({ node, depth = 0 }) {
  const hasKids = node.children && node.children.length > 0
  const [open, setOpen] = useState(depth < 1)
  return (
    <div style={{ marginLeft: depth ? 14 : 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.12rem 0', fontSize: '0.8rem' }}>
        {hasKids ? (
          <button onClick={() => setOpen(o => !o)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.6rem', width: 12, padding: 0 }}
            aria-label={open ? 'Collapse' : 'Expand'}>{open ? '▼' : '▶'}</button>
        ) : <span style={{ width: 12, display: 'inline-block' }} />}
        {node.url
          ? <a href={node.url} target="_blank" rel="noreferrer" style={{ color: 'var(--blue)', textDecoration: 'none', fontWeight: hasKids ? 600 : 400 }}>{node.segment}{hasKids ? '/' : ''}</a>
          : <span style={{ fontWeight: 600 }}>{node.segment}/</span>}
        {hasKids && <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>({node.children.length})</span>}
      </div>
      {open && hasKids && node.children.map((c, i) => <SiteMapNode key={c.segment + i} node={c} depth={depth + 1} />)}
    </div>
  )
}

export default function SiteSettings() {
  const { sites, loadSites, activeSite } = useSite()
  const [editing, setEditing] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [qrSite, setQrSite] = useState(null)
  const [showWizard, setShowWizard] = useState(false)
  const [treeCache, setTreeCache] = useState({}) // { [siteId]: { loading, data, error } }
  const showToast = useToast()

  // Scope which sites are shown: the Denick admin portal sees every site's map;
  // an individual active site sees only its own. (Public-site structure — the
  // portal Tab Matrix stays separate.)
  const isDenick = activeSite?.id === 3 || activeSite?.name === 'Denick'
  const visibleSites = isDenick ? sites : sites.filter(s => s.id === activeSite?.id)

  // Keep a valid selection as the visible set changes.
  useEffect(() => {
    if (!visibleSites.length) { setSelectedId(null); return }
    if (!visibleSites.some(s => s.id === selectedId)) setSelectedId(visibleSites[0].id)
  }, [activeSite?.id, sites]) // eslint-disable-line react-hooks/exhaustive-deps

  const selected = sites.find(s => s.id === selectedId) || null

  async function loadTree(siteId) {
    setTreeCache(c => ({ ...c, [siteId]: { loading: true } }))
    try {
      const res = await authFetch(`${API}/${siteId}/sitemap-tree`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`)
      setTreeCache(c => ({ ...c, [siteId]: { loading: false, data } }))
    } catch (e) {
      setTreeCache(c => ({ ...c, [siteId]: { loading: false, error: e.message } }))
    }
  }

  async function save() {
    if (!editing?.name) return
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `${API}/${editing.id}` : API
    const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    if (res.ok) { showToast(editing.id ? 'Site updated' : 'Site added', 'success'); setEditing(null); loadSites() }
    else showToast('Failed to save', 'error')
  }

  async function del(id) {
    await authFetch(`${API}/${id}`, { method: 'DELETE' })
    showToast('Site removed', 'info'); setConfirmDelete(null)
    if (selectedId === id) setSelectedId(null)
    loadSites()
  }

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>🌐 Site Management</h3>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn-cancel" onClick={() => setEditing({ ...EMPTY, local_port: 5173 + sites.length })}>+ Quick Add</button>
          <button className="btn-save" onClick={() => setShowWizard(true)}>✨ New Site Wizard</button>
        </div>
      </div>

      {/* LAN Access Info */}
      <div style={{ padding: '0.6rem 1.25rem', background: 'var(--gray-50)', borderBottom: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>📡</span>
        <span>LAN access enabled — share <strong style={{ color: 'var(--text)' }}>http://{window.location.hostname}:5174</strong> with devices on your network</span>
        <button
          onClick={() => setQrSite({ name: 'Denick Admin', frontend_port: window.location.port || 5174, backend_port: null, local_port: 5174 })}
          style={{ marginLeft: 'auto', padding: '0.25rem 0.6rem', fontSize: '0.72rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}
        >📱 QR Code</button>
      </div>

      {/* Site toggle row — pick a site to see its info + live site map below.
          Scope: Denick portal shows every site; an individual site shows only itself. */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
        {visibleSites.map(s => {
          const on = s.id === selectedId
          return (
            <button key={s.id} onClick={() => setSelectedId(s.id)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.75rem', borderRadius: 8, cursor: 'pointer',
                border: `1px solid ${on ? (s.theme_color || 'var(--blue)') : 'var(--border)'}`,
                background: on ? `${s.theme_color || 'var(--blue)'}15` : 'var(--card)',
                boxShadow: on ? `inset 0 0 0 1px ${s.theme_color || 'var(--blue)'}` : 'none',
                fontWeight: on ? 700 : 500, color: 'var(--text)', fontSize: '0.82rem' }}>
              <SiteSettingsIcon site={s} size={18} />
              <span>{s.name}</span>
              {!s.is_active && <span className="badge" style={{ background: 'var(--gray-100)', color: 'var(--text-muted)', fontSize: '0.6rem' }}>off</span>}
            </button>
          )
        })}
      </div>

      {!selected ? (
        <div style={{ padding: '1.5rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Select a site above.</div>
      ) : (
        <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderLeft: `4px solid ${selected.theme_color || 'var(--border)'}` }}>
          {/* Selected site header + actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <SiteSettingsIcon site={selected} size={30} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>{selected.name} <span style={{ fontFamily: 'monospace', color: 'var(--blue)', fontSize: '0.8rem' }}>#{selected.id}</span></div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{selected.description || ''}</div>
            </div>
            <span className="badge" style={{ background: selected.is_active ? 'rgba(16,185,129,0.1)' : 'var(--gray-100)', color: selected.is_active ? 'var(--green)' : 'var(--text-muted)' }}>{selected.is_active ? 'Active' : 'Inactive'}</span>
            <button className="row-hover-btn" onClick={() => setQrSite(selected)} title="Share QR Code">📱</button>
            <button className="row-hover-btn" onClick={() => setEditing({ ...selected })}>Edit</button>
            <button className="row-hover-btn danger" onClick={() => setConfirmDelete(selected.id)}>Delete</button>
          </div>

          {/* Info panel (same fields as before, now under the toggle) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>📋 Site Info</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem' }}>
                <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Domain:</span> <strong>{selected.domain || '—'}</strong></div>
                <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>DB Name:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{selected.db_name || '—'}</code></div>
                {selected.db_prefix && <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>DB Prefix:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{selected.db_prefix}</code></div>}
                <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Directory:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{selected.directory || '—'}</code></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Theme:</span>
                  <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, background: selected.theme_color, border: '1px solid var(--border)' }} />
                  <span style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{selected.theme_color}</span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>⚙️ Backend Service</div>
                {selected.backend_command ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem' }}>
                    <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Command:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{selected.backend_command}</code></div>
                    <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Port:</span> <strong style={{ color: 'var(--blue)' }}>:{selected.backend_port}</strong></div>
                  </div>
                ) : <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Not configured</div>}
              </div>
              <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>🖥️ Frontend Service</div>
                {selected.frontend_command ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem' }}>
                    <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Command:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{selected.frontend_command}</code></div>
                    <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Port:</span> <strong style={{ color: 'var(--green)' }}>:{selected.frontend_port}</strong></div>
                  </div>
                ) : <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Not configured</div>}
              </div>
            </div>
          </div>

          {/* Live site map (from the site's sitemap.xml) */}
          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
            {(() => {
              const t = treeCache[selected.id]
              return (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>🗺️ Site Map <span style={{ textTransform: 'none', fontWeight: 400 }}>— public pages from <code style={{ background: 'var(--gray-100)', padding: '0 0.3rem', borderRadius: 3 }}>sitemap.xml</code></span></div>
                    {t?.data?.ok && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t.data.urlCount} URLs{t.data.capped ? ' (capped)' : ''}</span>}
                    <button className="row-hover-btn" style={{ marginLeft: 'auto' }} disabled={t?.loading} onClick={() => loadTree(selected.id)}>
                      {t?.loading ? '⏳ Loading…' : t ? '↻ Refresh' : 'Load site map'}
                    </button>
                  </div>
                  {!t && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Click “Load site map” to fetch {selected.domain || 'this site'}’s live page structure.</div>}
                  {t?.loading && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Fetching sitemap…</div>}
                  {t?.error && <div style={{ fontSize: '0.8rem', color: 'var(--red)' }}>⚠️ {t.error}</div>}
                  {t?.data && !t.data.ok && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ℹ️ {t.data.message}</div>}
                  {t?.data?.ok && (
                    <div style={{ maxHeight: 360, overflowY: 'auto', paddingRight: '0.25rem' }}>
                      {t.data.tree.map((n, i) => <SiteMapNode key={n.segment + i} node={n} />)}
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        </div>
      )}

      {editing && (
        <div className="panel-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="panel" role="dialog" aria-modal="true">
            <div className="panel-header">
              <h3>{editing.id ? 'Edit Site' : 'Add Site'}</h3>
              <button className="panel-close" onClick={() => setEditing(null)}>✕</button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="modal-field">
                <label>Site Name *</label>
                <input value={editing.name} onChange={e => setEditing(p => ({ ...p, name: e.target.value }))} placeholder="My Site" />
              </div>
              <div className="modal-field">
                <label>Domain</label>
                <input value={editing.domain} onChange={e => setEditing(p => ({ ...p, domain: e.target.value }))} placeholder="example.com" />
              </div>
              <div className="modal-field">
                <label>Description</label>
                <input value={editing.description || ''} onChange={e => setEditing(p => ({ ...p, description: e.target.value }))} placeholder="What this site does" />
              </div>
              <div className="modal-field">
                <label>Directory</label>
                <input value={editing.directory || ''} onChange={e => setEditing(p => ({ ...p, directory: e.target.value }))} placeholder="/Users/endimac/mysite" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="modal-field">
                  <label>DB Name</label>
                  <input value={editing.db_name || ''} onChange={e => setEditing(p => ({ ...p, db_name: e.target.value }))} placeholder="MyDatabase" />
                </div>
                <div className="modal-field">
                  <label>Icon Path</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input value={editing.icon_path || ''} onChange={e => setEditing(p => ({ ...p, icon_path: e.target.value }))} placeholder="/site-icons/mysite.svg" style={{ flex: 1 }} />
                    {editing.icon_path && <img src={editing.icon_path} alt="preview" width={28} height={28} style={{ borderRadius: 4, border: '1px solid var(--border)' }} onError={e => e.target.style.display = 'none'} />}
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="modal-field">
                  <label>Local Port</label>
                  <input type="number" value={editing.local_port} onChange={e => setEditing(p => ({ ...p, local_port: parseInt(e.target.value) || 5173 }))} />
                </div>
                <div className="modal-field">
                  <label>DB Prefix</label>
                  <input value={editing.db_prefix} onChange={e => setEditing(p => ({ ...p, db_prefix: e.target.value }))} placeholder="sk_" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="modal-field">
                  <label>Theme Color</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="color" value={editing.theme_color} onChange={e => setEditing(p => ({ ...p, theme_color: e.target.value }))} style={{ width: 40, height: 32, border: 'none', cursor: 'pointer' }} />
                    <input value={editing.theme_color} onChange={e => setEditing(p => ({ ...p, theme_color: e.target.value }))} style={{ flex: 1, padding: '0.4rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.85rem' }} />
                  </div>
                </div>
                <div className="modal-field">
                  <label>Icon (emoji)</label>
                  <input value={editing.icon} onChange={e => setEditing(p => ({ ...p, icon: e.target.value }))} placeholder="⚡" style={{ maxWidth: 80 }} />
                </div>
              </div>
              <fieldset style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', margin: 0 }}>
                <legend style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', padding: '0 0.4rem' }}>⚙️ Backend</legend>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.5rem' }}>
                  <div className="modal-field">
                    <label>Command</label>
                    <input value={editing.backend_command || ''} onChange={e => setEditing(p => ({ ...p, backend_command: e.target.value }))} placeholder="node server.js" />
                  </div>
                  <div className="modal-field">
                    <label>Port</label>
                    <input type="number" value={editing.backend_port || ''} onChange={e => setEditing(p => ({ ...p, backend_port: e.target.value ? parseInt(e.target.value) : '' }))} placeholder="3001" />
                  </div>
                  <div className="modal-field">
                    <label>Subdirectory</label>
                    <input value={editing.backend_dir || ''} onChange={e => setEditing(p => ({ ...p, backend_dir: e.target.value }))} placeholder="backend" />
                  </div>
                </div>
              </fieldset>
              <fieldset style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', margin: 0 }}>
                <legend style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', padding: '0 0.4rem' }}>🖥️ Frontend</legend>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.5rem' }}>
                  <div className="modal-field">
                    <label>Command</label>
                    <input value={editing.frontend_command || ''} onChange={e => setEditing(p => ({ ...p, frontend_command: e.target.value }))} placeholder="npm run dev" />
                  </div>
                  <div className="modal-field">
                    <label>Port</label>
                    <input type="number" value={editing.frontend_port || ''} onChange={e => setEditing(p => ({ ...p, frontend_port: e.target.value ? parseInt(e.target.value) : '' }))} placeholder="5173" />
                  </div>
                  <div className="modal-field">
                    <label>Subdirectory</label>
                    <input value={editing.frontend_dir || ''} onChange={e => setEditing(p => ({ ...p, frontend_dir: e.target.value }))} placeholder="frontend" />
                  </div>
                </div>
              </fieldset>
              <div className="modal-field">
                <label>Active</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.is_active ? 'true' : 'false'} onChange={e => setEditing(p => ({ ...p, is_active: e.target.value === 'true' }))}>
                  <option value="true">✅ Active</option>
                  <option value="false">⬜ Inactive</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-save" onClick={save} disabled={!editing.name}>Save</button>
            </div>
          </div>
        </div>
      )}

      {showWizard && <AddSiteWizard onClose={() => setShowWizard(false)} />}

      {qrSite && <QRModal site={qrSite} onClose={() => setQrSite(null)} />}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Site?"
        message="This will remove the site from the admin portal. Data associated with this site will not be deleted."
        onConfirm={() => del(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
