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

export default function SiteSettings() {
  const { sites, loadSites } = useSite()
  const [editing, setEditing] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [qrSite, setQrSite] = useState(null)
  const [showWizard, setShowWizard] = useState(false)
  const showToast = useToast()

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
    showToast('Site removed', 'info'); setConfirmDelete(null); loadSites()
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

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', width: 40 }}>#</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Site</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Domain</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Backend</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Frontend</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
              <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sites.map(s => {
              const isExpanded = expandedId === s.id
              return [
                <tr key={s.id}
                  style={{ borderBottom: isExpanded ? 'none' : '1px solid var(--border)', borderLeft: `4px solid ${s.theme_color || 'var(--border)'}`, background: isExpanded ? 'var(--gray-50)' : 'var(--card)', cursor: 'pointer', transition: 'background 0.2s' }}
                  onClick={() => setExpandedId(isExpanded ? null : s.id)}
                  onMouseEnter={e => { if (!isExpanded) e.currentTarget.style.background = 'var(--gray-50)' }}
                  onMouseLeave={e => { if (!isExpanded) e.currentTarget.style.background = 'var(--card)' }}
                >
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: 'var(--blue)', fontSize: '0.85rem' }}>#{s.id}</td>
                  <td style={{ padding: '0.6rem 0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <SiteSettingsIcon site={s} size={28} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{s.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.description || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem', color: s.domain ? 'var(--text)' : 'var(--text-muted)', fontSize: '0.85rem' }}>{s.domain || '—'}</td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                    {s.backend_port ? <span>:{s.backend_port}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                    {s.frontend_port ? <span>:{s.frontend_port}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                    <span className="badge" style={{ background: s.is_active ? 'rgba(16,185,129,0.1)' : 'var(--gray-100)', color: s.is_active ? 'var(--green)' : 'var(--text-muted)' }}>
                      {s.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                      <button className="row-hover-btn" onClick={() => setQrSite(s)} title="Share QR Code">📱</button>
                      <button className="row-hover-btn" onClick={() => setEditing({ ...s })}>Edit</button>
                      <button className="row-hover-btn danger" onClick={() => setConfirmDelete(s.id)}>Delete</button>
                    </div>
                  </td>
                </tr>,
                isExpanded && (
                  <tr key={`${s.id}-detail`}>
                    <td colSpan={7} style={{ padding: 0, background: 'var(--gray-50)', borderBottom: '1px solid var(--border)', borderLeft: `4px solid ${s.theme_color || 'var(--border)'}` }}>
                      <div style={{ padding: '0.75rem 1.25rem 1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        {/* Site Info */}
                        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>📋 Site Info</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem' }}>
                            {s.description && <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Purpose:</span> {s.description}</div>}
                            <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Domain:</span> <strong>{s.domain || '—'}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>DB Name:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.db_name || '—'}</code></div>
                            {s.db_prefix && <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>DB Prefix:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.db_prefix}</code></div>}
                            <div><span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Directory:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.directory || '—'}</code></div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Icon:</span>
                              {s.icon_path ? <img src={s.icon_path} alt="" width={20} height={20} style={{ borderRadius: 3 }} /> : <span>{s.icon || '🌐'}</span>}
                              <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.icon_path || 'emoji only'}</code>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ color: 'var(--text-muted)', width: 80, display: 'inline-block' }}>Theme:</span>
                              <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, background: s.theme_color, border: '1px solid var(--border)' }} />
                              <span style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{s.theme_color}</span>
                            </div>
                          </div>
                        </div>
                        {/* Config & Ports */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          {/* Backend Service */}
                          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>⚙️ Backend Service</div>
                            {s.backend_command ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem' }}>
                                <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Directory:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.directory}{s.backend_dir ? '/' + s.backend_dir : ''}</code></div>
                                <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Command:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.backend_command}</code></div>
                                <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Port:</span> <strong style={{ color: 'var(--blue)' }}>:{s.backend_port}</strong></div>
                              </div>
                            ) : (
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Not configured</div>
                            )}
                          </div>
                          {/* Frontend Service */}
                          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem' }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>🖥️ Frontend Service</div>
                            {s.frontend_command ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem' }}>
                                <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Directory:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.directory}{s.frontend_dir ? '/' + s.frontend_dir : ''}</code></div>
                                <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Command:</span> <code style={{ background: 'var(--gray-100)', padding: '0.15rem 0.4rem', borderRadius: 4, fontSize: '0.78rem' }}>{s.frontend_command}</code></div>
                                <div><span style={{ color: 'var(--text-muted)', width: 70, display: 'inline-block' }}>Port:</span> <strong style={{ color: 'var(--green)' }}>:{s.frontend_port}</strong></div>
                              </div>
                            ) : (
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Not configured</div>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ),
              ]
            })}
          </tbody>
        </table>
      </div>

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
