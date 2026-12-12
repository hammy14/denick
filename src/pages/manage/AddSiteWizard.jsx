/**
 * Add New Site wizard (Denick-internal registration)
 *
 * A guided, multi-step flow that registers a new site entirely inside the admin
 * portal (no on-disk scaffolding). It reuses POST /api/sites, sends a capability
 * set so the site appears across every module, and refreshes SiteContext so the
 * new site is immediately selectable. The final step confirms where the site now
 * shows up.
 */
import { useState, useMemo } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useSite } from '../../context/SiteContext'
import { useToast } from '../../components/Toast'

const API = `${API_BASE}/api/sites`

// Must match the slug rule used by SiteIcon so a bundled SVG named after the
// slug resolves automatically.
const slugify = name => String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '')

const CAP_MODULES = [
  { key: 'content', label: 'Content', hint: 'Announcements, tips, news, affiliates' },
  { key: 'social', label: 'Social Media', hint: 'Accounts, posts, calendar, analytics' },
  { key: 'seo', label: 'SEO', hint: 'Research and audit tools' },
  { key: 'analytics', label: 'Analytics', hint: 'Content analytics' },
  { key: 'monitoring', label: 'Monitoring', hint: 'Rank tracking, Search Console, user behavior' },
  { key: 'soccer', label: 'Soccer Beacon', hint: 'League/team/player management (opt-in)' },
]

const ALWAYS_ON = ['Dashboard', 'Project Tracker', 'Terminal Operations', 'Site Management']

const STEPS = ['Basics', 'Branding', 'Services', 'Capabilities', 'Review']

const INITIAL = {
  name: '', domain: '', description: '',
  theme_color: '#6366f1', icon: '🌐', icon_path: '',
  directory: '', db_name: '', db_prefix: '', local_port: '',
  backend_command: 'node server.js', backend_port: '', backend_dir: '',
  frontend_command: 'npm run dev', frontend_port: '', frontend_dir: '',
  is_active: true,
  capabilities: { content: true, social: true, seo: true, analytics: true, monitoring: true, soccer: false },
}

export default function AddSiteWizard({ onClose }) {
  const { sites, setActiveSite, loadSites } = useSite()
  const showToast = useToast()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(INITIAL)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState(null) // set to the created site on success

  const slug = useMemo(() => slugify(form.name), [form.name])
  // Suggest an icon path from the slug unless the user typed one.
  const effectiveIconPath = form.icon_path || (slug ? `/site-icons/${slug}.svg` : '')

  const set = patch => setForm(p => ({ ...p, ...patch }))
  const setCap = (key, on) => setForm(p => ({ ...p, capabilities: { ...p.capabilities, [key]: on } }))

  // ── Validation ──────────────────────────────────────────────────────────────
  const existingNames = useMemo(() => new Set(sites.map(s => s.name.trim().toLowerCase())), [sites])
  const existingDomains = useMemo(() => new Set(sites.map(s => (s.domain || '').trim().toLowerCase()).filter(Boolean)), [sites])
  const existingSlugs = useMemo(() => new Set(sites.map(s => slugify(s.name))), [sites])

  const errors = useMemo(() => {
    const e = {}
    const name = form.name.trim()
    if (!name) e.name = 'Name is required'
    else if (existingNames.has(name.toLowerCase())) e.name = 'A site with this name already exists'
    else if (!slug) e.name = 'Name must contain letters or numbers'
    else if (existingSlugs.has(slug)) e.name = `Slug "${slug}" is already in use by another site`
    const domain = form.domain.trim().toLowerCase()
    if (domain && existingDomains.has(domain)) e.domain = 'This domain is already registered'
    for (const [field, val] of [['local_port', form.local_port], ['backend_port', form.backend_port], ['frontend_port', form.frontend_port]]) {
      if (val !== '' && (isNaN(+val) || +val < 1 || +val > 65535)) e[field] = 'Must be 1–65535'
    }
    return e
  }, [form, existingNames, existingDomains, existingSlugs, slug])

  const stepValid = useMemo(() => {
    if (step === 0) return !errors.name && !errors.domain
    if (step === 2) return !errors.local_port && !errors.backend_port && !errors.frontend_port
    return true
  }, [step, errors])

  async function submit() {
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        domain: form.domain.trim(),
        icon_path: effectiveIconPath,
        local_port: form.local_port === '' ? undefined : +form.local_port,
        backend_port: form.backend_port === '' ? undefined : +form.backend_port,
        frontend_port: form.frontend_port === '' ? undefined : +form.frontend_port,
      }
      const res = await authFetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!res.ok) {
        const msg = await res.json().catch(() => ({}))
        showToast(msg.error || 'Failed to create site', 'error')
        setSubmitting(false)
        return
      }
      const { id } = await res.json()
      await loadSites()
      setCreated({ id, name: payload.name, capabilities: form.capabilities })
      showToast('Site created', 'success')
    } catch {
      showToast('Failed to create site', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function finishAndSwitch() {
    // Select the newly created site, if it loaded into the list.
    const fresh = sites.find(s => s.id === created.id)
    if (fresh) setActiveSite(fresh)
    onClose()
  }

  // ── Completion screen ─────────────────────────────────────────────────────────
  if (created) {
    const enabledModules = CAP_MODULES.filter(m => created.capabilities[m.key]).map(m => m.label)
    return (
      <div className="panel-overlay" onClick={e => e.target === e.currentTarget && finishAndSwitch()}>
        <div className="panel" role="dialog" aria-modal="true" aria-label="Site created">
          <div className="panel-header"><h3>✅ {created.name} created</h3><button className="panel-close" onClick={finishAndSwitch}>✕</button></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
              <strong style={{ color: 'var(--text)' }}>{created.name}</strong> is registered (site #{created.id}) and now appears across the portal with no code changes:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem' }}>
              {['Site Switcher', ...ALWAYS_ON, ...enabledModules].map(m => (
                <div key={m} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--green)' }}>✓</span><span>{m}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
              Tip: drop an SVG at <code>/public/site-icons/{slug}.svg</code> to brand its icon, or set an Icon Path later from the site's Edit form.
            </p>
          </div>
          <div className="modal-footer">
            <button className="btn-save" onClick={finishAndSwitch}>Done — switch to {created.name}</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="panel-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" aria-modal="true" aria-label="Add new site wizard">
        <div className="panel-header">
          <h3>✨ Add New Site — {STEPS[step]}</h3>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>

        {/* Step indicator */}
        <div className="wizard-nav">
          {STEPS.map((s, i) => (
            <button
              key={s}
              className={`wizard-step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              type="button"
            >{i + 1}. {s}</button>
          ))}
        </div>

        <div className="panel-body wizard-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {step === 0 && (
            <>
              <div className="modal-field">
                <label>Site Name *</label>
                <input autoFocus value={form.name} onChange={e => set({ name: e.target.value })} placeholder="My New Site" />
                {errors.name && <span style={{ color: 'var(--red)', fontSize: '0.75rem' }}>{errors.name}</span>}
                {slug && !errors.name && <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Slug: <code>{slug}</code></span>}
              </div>
              <div className="modal-field">
                <label>Domain</label>
                <input value={form.domain} onChange={e => set({ domain: e.target.value })} placeholder="example.com" />
                {errors.domain && <span style={{ color: 'var(--red)', fontSize: '0.75rem' }}>{errors.domain}</span>}
              </div>
              <div className="modal-field">
                <label>Description</label>
                <input value={form.description} onChange={e => set({ description: e.target.value })} placeholder="What this site does" />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="modal-field">
                  <label>Theme Color</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="color" value={form.theme_color} onChange={e => set({ theme_color: e.target.value })} style={{ width: 40, height: 32, border: 'none', cursor: 'pointer' }} />
                    <input value={form.theme_color} onChange={e => set({ theme_color: e.target.value })} style={{ flex: 1, padding: '0.4rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.85rem' }} />
                  </div>
                </div>
                <div className="modal-field">
                  <label>Icon (emoji fallback)</label>
                  <input value={form.icon} onChange={e => set({ icon: e.target.value })} placeholder="🌐" style={{ maxWidth: 90 }} />
                </div>
              </div>
              <div className="modal-field">
                <label>Icon Path (SVG)</label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input value={form.icon_path} onChange={e => set({ icon_path: e.target.value })} placeholder={slug ? `/site-icons/${slug}.svg` : '/site-icons/mysite.svg'} style={{ flex: 1 }} />
                  {effectiveIconPath
                    ? <img src={effectiveIconPath} alt="preview" width={28} height={28} style={{ borderRadius: 4, border: '1px solid var(--border)' }} onError={e => { e.target.style.display = 'none' }} />
                    : <span style={{ fontSize: '1.3rem' }}>{form.icon || '🌐'}</span>}
                </div>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Defaults to <code>{slug ? `/site-icons/${slug}.svg` : '/site-icons/<slug>.svg'}</code>. Falls back to the emoji if the file is missing.</span>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="modal-field">
                <label>Repo Directory</label>
                <input value={form.directory} onChange={e => set({ directory: e.target.value })} placeholder="/Users/endimac/mysite" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div className="modal-field">
                  <label>DB Name</label>
                  <input value={form.db_name} onChange={e => set({ db_name: e.target.value })} placeholder="MyDatabase" />
                </div>
                <div className="modal-field">
                  <label>DB Prefix</label>
                  <input value={form.db_prefix} onChange={e => set({ db_prefix: e.target.value })} placeholder="sk_" />
                </div>
                <div className="modal-field">
                  <label>Local Port</label>
                  <input type="number" value={form.local_port} onChange={e => set({ local_port: e.target.value })} placeholder="5173" />
                  {errors.local_port && <span style={{ color: 'var(--red)', fontSize: '0.72rem' }}>{errors.local_port}</span>}
                </div>
              </div>
              <fieldset style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', margin: 0 }}>
                <legend style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', padding: '0 0.4rem' }}>⚙️ Backend</legend>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.5rem' }}>
                  <div className="modal-field"><label>Command</label><input value={form.backend_command} onChange={e => set({ backend_command: e.target.value })} placeholder="node server.js" /></div>
                  <div className="modal-field"><label>Port</label><input type="number" value={form.backend_port} onChange={e => set({ backend_port: e.target.value })} placeholder="3001" />{errors.backend_port && <span style={{ color: 'var(--red)', fontSize: '0.72rem' }}>{errors.backend_port}</span>}</div>
                  <div className="modal-field"><label>Subdir</label><input value={form.backend_dir} onChange={e => set({ backend_dir: e.target.value })} placeholder="backend" /></div>
                </div>
              </fieldset>
              <fieldset style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', margin: 0 }}>
                <legend style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', padding: '0 0.4rem' }}>🖥️ Frontend</legend>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.5rem' }}>
                  <div className="modal-field"><label>Command</label><input value={form.frontend_command} onChange={e => set({ frontend_command: e.target.value })} placeholder="npm run dev" /></div>
                  <div className="modal-field"><label>Port</label><input type="number" value={form.frontend_port} onChange={e => set({ frontend_port: e.target.value })} placeholder="5173" />{errors.frontend_port && <span style={{ color: 'var(--red)', fontSize: '0.72rem' }}>{errors.frontend_port}</span>}</div>
                  <div className="modal-field"><label>Subdir</label><input value={form.frontend_dir} onChange={e => set({ frontend_dir: e.target.value })} placeholder="frontend" /></div>
                </div>
              </fieldset>
            </>
          )}

          {step === 3 && (
            <>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>Choose which modules this site can manage. These drive its navigation and can be changed later.</p>
              {CAP_MODULES.map(m => (
                <label key={m.key} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', padding: '0.5rem 0.6rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={!!form.capabilities[m.key]} onChange={e => setCap(m.key, e.target.checked)} style={{ marginTop: 3 }} />
                  <span>
                    <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{m.label}</span>
                    <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)' }}>{m.hint}</span>
                  </span>
                </label>
              ))}
            </>
          )}

          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
              <Row label="Name" value={form.name.trim()} />
              <Row label="Slug" value={slug} mono />
              <Row label="Domain" value={form.domain.trim() || '—'} />
              <Row label="Theme" value={form.theme_color} mono swatch={form.theme_color} />
              <Row label="Icon" value={effectiveIconPath || `${form.icon} (emoji)`} mono />
              <Row label="Directory" value={form.directory || '—'} mono />
              <Row label="DB" value={form.db_name || '—'} mono />
              <Row label="Backend" value={form.backend_port ? `${form.backend_command} :${form.backend_port}` : '—'} mono />
              <Row label="Frontend" value={form.frontend_port ? `${form.frontend_command} :${form.frontend_port}` : '—'} mono />
              <Row label="Modules" value={CAP_MODULES.filter(m => form.capabilities[m.key]).map(m => m.label).join(', ') || 'None'} />
            </div>
          )}
        </div>

        <div className="wizard-footer">
          <button type="button" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? 'Cancel' : '← Back'}</button>
          {step < STEPS.length - 1
            ? <button type="button" className="btn-save" disabled={!stepValid} onClick={() => stepValid && setStep(step + 1)}>Next →</button>
            : <button type="button" className="btn-save" disabled={submitting || !!errors.name} onClick={submit}>{submitting ? 'Creating…' : 'Create Site'}</button>}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, mono, swatch }) {
  return (
    <div style={{ display: 'flex', gap: '0.75rem' }}>
      <span style={{ color: 'var(--text-muted)', width: 90, flexShrink: 0 }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: mono ? 'monospace' : 'inherit', fontSize: mono ? '0.8rem' : '0.85rem', wordBreak: 'break-word' }}>
        {swatch && <span style={{ width: 13, height: 13, borderRadius: 3, background: swatch, border: '1px solid var(--border)', display: 'inline-block' }} />}
        {value}
      </span>
    </div>
  )
}
