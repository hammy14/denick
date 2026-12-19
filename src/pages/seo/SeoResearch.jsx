/**
 * SEO Research — Tasks 1887-1896
 * Full CRUD for Keywords, Competitors, and Content Gaps
 * Site-aware data isolation, advanced filtering/sorting
 * Analytics dashboard, recommendations engine, CSV import/export
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { authFetch } from '../../context/AuthContext'
import { useSite } from '../../context/SiteContext'
import { API_BASE } from '../../config/api'
import SeoAnalytics from './SeoAnalytics'
import SeoRecommendations from './SeoRecommendations'
import SeoCsvImport from './SeoCsvImport'

const API = `${API_BASE}/api/seo`

const VOL_COLORS = { High: 'var(--green)', Medium: 'var(--orange)', Low: 'var(--text-muted)' }
const DIFF_COLORS = { High: 'var(--red)', Medium: 'var(--orange)', Low: 'var(--green)' }
const STATUS_STYLES = {
  Covered: { bg: 'rgba(3,194,82,0.1)', color: 'var(--green)' },
  Partial: { bg: 'rgba(245,158,11,0.1)', color: 'var(--orange)' },
  Missing: { bg: 'rgba(229,62,62,0.1)', color: 'var(--red)' },
}
const PRIO_COLORS = { High: 'var(--red)', Medium: 'var(--orange)', Low: 'var(--text-muted)' }

// ── Inline Modal (Task 1897: Accessibility) ───────────────────────────────────

function Modal({ open, onClose, title, children }) {
  const modalRef = useRef(null)

  useEffect(() => {
    if (!open) return
    // Focus trap: focus first input when modal opens
    const timer = setTimeout(() => {
      const firstInput = modalRef.current?.querySelector('input, select, textarea')
      firstInput?.focus()
    }, 50)
    // Escape key to close
    function handleKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => { clearTimeout(timer); document.removeEventListener('keydown', handleKey) }
  }, [open, onClose])

  if (!open) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={title} style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={onClose}>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)' }} aria-hidden="true" />
      <div ref={modalRef} onClick={e => e.stopPropagation()} style={{ position: 'relative', background: 'var(--card)', borderRadius: '8px', padding: '1.5rem', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.2)', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>{title}</h3>
          <button onClick={onClose} aria-label="Close dialog" style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--text-muted)' }}>x</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem', color: 'var(--text-muted)' }}>{label}</label>
      {children}
    </div>
  )
}

const inputStyle = { width: '100%', padding: '0.5rem 0.75rem', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)' }
const selectStyle = { ...inputStyle, cursor: 'pointer' }
const btnPrimary = { padding: '0.5rem 1rem', background: 'var(--brand)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }
const btnSecondary = { padding: '0.5rem 1rem', background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }
const btnDanger = { padding: '0.3rem 0.6rem', background: 'rgba(229,62,62,0.1)', color: 'var(--red)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }
const btnSmall = { padding: '0.3rem 0.6rem', background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }

// ── Main Component ────────────────────────────────────────────────────────────

export default function SeoResearch() {
  const { activeSite } = useSite()
  const [tab, setTab] = useState('keywords')
  const [keywords, setKeywords] = useState([])
  const [competitors, setCompetitors] = useState([])
  const [gaps, setGaps] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Filters (Task 1891)
  const [kwSearch, setKwSearch] = useState('')
  const [kwVolume, setKwVolume] = useState('')
  const [kwDifficulty, setKwDifficulty] = useState('')
  const [kwSort, setKwSort] = useState('created_at')
  const [kwOrder, setKwOrder] = useState('desc')
  const debounceRef = useRef(null)

  // CRUD modals
  const [kwModal, setKwModal] = useState(null) // null | 'add' | keyword obj (edit)
  const [compModal, setCompModal] = useState(null)
  const [gapModal, setGapModal] = useState(null)
  const [saving, setSaving] = useState(false)

  const siteId = activeSite?.id || 3

  // ── Keyboard Shortcuts (Task 1897) ────────────────────────────────────────

  useEffect(() => {
    function handleKey(e) {
      // Only when no modal is open and not typing in an input
      if (kwModal || compModal || gapModal) return
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        if (tab === 'keywords') setKwModal('add')
        else if (tab === 'competitors') setCompModal('add')
        else if (tab === 'gaps') setGapModal('add')
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [tab, kwModal, compModal, gapModal])

  // ── Data Loading (Task 1898: error handling) ──────────────────────────────

  const loadKeywords = useCallback(async (search = kwSearch) => {
    try {
      let url = `${API}/keywords?site_id=${siteId}&sort=${kwSort}&order=${kwOrder}`
      if (search) url += `&search=${encodeURIComponent(search)}`
      if (kwVolume) url += `&volume=${kwVolume}`
      if (kwDifficulty) url += `&difficulty=${kwDifficulty}`
      const res = await authFetch(url)
      if (res.ok) {
        const data = await res.json()
        setKeywords(data.keywords || data)
        setError(null)
      } else { setError('Failed to load keywords') }
    } catch (err) { setError('Network error loading keywords. Check your connection.') }
  }, [siteId, kwSort, kwOrder, kwVolume, kwDifficulty, kwSearch])

  const loadCompetitors = useCallback(async () => {
    try {
      const res = await authFetch(`${API}/competitors?site_id=${siteId}`)
      if (res.ok) { setCompetitors(await res.json()); setError(null) }
      else { setError('Failed to load competitors') }
    } catch (err) { setError('Network error loading competitors.') }
  }, [siteId])

  const loadGaps = useCallback(async () => {
    try {
      const res = await authFetch(`${API}/gaps?site_id=${siteId}`)
      if (res.ok) { setGaps(await res.json()); setError(null) }
      else { setError('Failed to load content gaps') }
    } catch (err) { setError('Network error loading gaps.') }
  }, [siteId])

  // Load all on site change (Task 1890)
  useEffect(() => {
    setLoading(true)
    Promise.all([loadKeywords(''), loadCompetitors(), loadGaps()]).finally(() => setLoading(false))
    // Reset filters on site switch
    setKwSearch('')
    setKwVolume('')
    setKwDifficulty('')
  }, [siteId])

  // Reload keywords on filter/sort changes (Task 1891)
  useEffect(() => { loadKeywords() }, [kwSort, kwOrder, kwVolume, kwDifficulty])

  // Debounced search (Task 1891)
  function handleKwSearch(val) {
    setKwSearch(val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => loadKeywords(val), 300)
  }

  // ── Keyword CRUD (Task 1887) ──────────────────────────────────────────────

  async function saveKeyword(form) {
    setSaving(true)
    try {
      const isEdit = form.id
      const url = isEdit ? `${API}/keywords/${form.id}` : `${API}/keywords`
      const method = isEdit ? 'PUT' : 'POST'
      const body = { ...form, site_id: siteId }
      const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (res.ok) { setKwModal(null); loadKeywords() }
    } catch (err) { console.error('Save keyword error:', err) }
    finally { setSaving(false) }
  }

  async function deleteKeyword(id) {
    if (!confirm('Delete this keyword?')) return
    await authFetch(`${API}/keywords/${id}`, { method: 'DELETE' })
    loadKeywords()
  }

  // ── Competitor CRUD (Task 1888) ───────────────────────────────────────────

  async function saveCompetitor(form) {
    setSaving(true)
    try {
      const isEdit = form.id
      const url = isEdit ? `${API}/competitors/${form.id}` : `${API}/competitors`
      const method = isEdit ? 'PUT' : 'POST'
      const body = { ...form, site_id: siteId }
      const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (res.ok) { setCompModal(null); loadCompetitors() }
    } catch (err) { console.error('Save competitor error:', err) }
    finally { setSaving(false) }
  }

  async function deleteCompetitor(id) {
    if (!confirm('Delete this competitor?')) return
    await authFetch(`${API}/competitors/${id}`, { method: 'DELETE' })
    loadCompetitors()
  }

  // ── Gap CRUD (Task 1889) ──────────────────────────────────────────────────

  async function saveGap(form) {
    setSaving(true)
    try {
      const isEdit = form.id
      const url = isEdit ? `${API}/gaps/${form.id}` : `${API}/gaps`
      const method = isEdit ? 'PUT' : 'POST'
      const body = { ...form, site_id: siteId }
      const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (res.ok) { setGapModal(null); loadGaps(); setTab('gaps') }
    } catch (err) { console.error('Save gap error:', err) }
    finally { setSaving(false) }
  }

  async function deleteGap(id) {
    if (!confirm('Delete this content gap?')) return
    await authFetch(`${API}/gaps/${id}`, { method: 'DELETE' })
    loadGaps()
  }

  async function cycleGapStatus(gap) {
    const next = gap.status === 'Missing' ? 'Partial' : gap.status === 'Partial' ? 'Covered' : 'Missing'
    await authFetch(`${API}/gaps/${gap.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...gap, status: next, site_id: siteId })
    })
    loadGaps()
  }

  // ── Active filter count (Task 1891) ───────────────────────────────────────

  const activeFilterCount = [kwSearch, kwVolume, kwDifficulty].filter(Boolean).length

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="opp-section">
      <div className="opp-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>SEO Research</h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Site: {activeSite?.name || 'Denick'}
        </span>
      </div>

      <nav className="sub-tabs" role="tablist" aria-label="SEO Research sections" style={{ marginBottom: 'var(--sp-4)' }}>
        <button role="tab" aria-selected={tab === 'keywords'} className={`sub-tab ${tab === 'keywords' ? 'sub-tab-active' : ''}`} onClick={() => setTab('keywords')}>Keywords ({keywords.length})</button>
        <button role="tab" aria-selected={tab === 'competitors'} className={`sub-tab ${tab === 'competitors' ? 'sub-tab-active' : ''}`} onClick={() => setTab('competitors')}>Competitors ({competitors.length})</button>
        <button role="tab" aria-selected={tab === 'gaps'} className={`sub-tab ${tab === 'gaps' ? 'sub-tab-active' : ''}`} onClick={() => setTab('gaps')}>Content Gaps ({gaps.length})</button>
        <button role="tab" aria-selected={tab === 'analytics'} className={`sub-tab ${tab === 'analytics' ? 'sub-tab-active' : ''}`} onClick={() => setTab('analytics')}>Analytics</button>
        <button role="tab" aria-selected={tab === 'recommendations'} className={`sub-tab ${tab === 'recommendations' ? 'sub-tab-active' : ''}`} onClick={() => setTab('recommendations')}>Recommendations</button>
      </nav>

      {loading && <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }} role="status" aria-live="polite">Loading...</div>}

      {/* Error state (Task 1898) */}
      {error && !loading && (
        <div style={{ padding: '1rem', margin: '0 0 1rem', background: 'rgba(229,62,62,0.05)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }} role="alert">
          <span style={{ fontSize: '0.85rem', color: 'var(--red)' }}>{error}</span>
          <button onClick={() => { setError(null); setLoading(true); Promise.all([loadKeywords(''), loadCompetitors(), loadGaps()]).finally(() => setLoading(false)) }} style={{ ...btnSmall, color: 'var(--brand)' }}>Retry</button>
        </div>
      )}

      {/* ═══ KEYWORDS TAB ═══ */}
      {tab === 'keywords' && (
        <>
          {/* Toolbar: search + filters + add button (Tasks 1887, 1891) */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: 'var(--sp-3)', alignItems: 'center' }}>
            <input className="opp-search" placeholder="Search keywords..." value={kwSearch} onChange={e => handleKwSearch(e.target.value)} style={{ flex: 1, minWidth: '160px' }} />
            <select value={kwVolume} onChange={e => setKwVolume(e.target.value)} style={{ ...selectStyle, width: 'auto', padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}>
              <option value="">Volume: All</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select value={kwDifficulty} onChange={e => setKwDifficulty(e.target.value)} style={{ ...selectStyle, width: 'auto', padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}>
              <option value="">Difficulty: All</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select value={`${kwSort}_${kwOrder}`} onChange={e => { const [s, o] = e.target.value.split('_'); setKwSort(s); setKwOrder(o) }} style={{ ...selectStyle, width: 'auto', padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}>
              <option value="created_at_desc">Newest</option>
              <option value="created_at_asc">Oldest</option>
              <option value="keyword_asc">A-Z</option>
              <option value="keyword_desc">Z-A</option>
            </select>
            {activeFilterCount > 0 && (
              <button onClick={() => { setKwSearch(''); setKwVolume(''); setKwDifficulty(''); setKwSort('created_at'); setKwOrder('desc'); loadKeywords('') }} style={{ ...btnSmall, color: 'var(--red)' }}>
                Clear ({activeFilterCount})
              </button>
            )}
            <button onClick={() => setKwModal('add')} style={btnPrimary}>+ Add Keyword</button>
          </div>

          <div className="opp-table-wrap">
            <table className="opp-table">
              <thead><tr><th>Keyword</th><th>Volume</th><th>Difficulty</th><th>Intent</th><th>Pos</th><th>Target Page</th><th style={{ width: '90px' }}>Actions</th></tr></thead>
              <tbody>
                {keywords.map(k => {
                  const posChange = (k.position != null && k.previous_position != null) ? k.previous_position - k.position : null
                  return (
                    <tr key={k.id}>
                      <td style={{ fontWeight: 500 }}>{k.keyword}</td>
                      <td><span style={{ color: VOL_COLORS[k.volume], fontWeight: 600, fontSize: '0.8rem' }}>{k.volume}</span></td>
                      <td><span style={{ color: DIFF_COLORS[k.difficulty], fontWeight: 600, fontSize: '0.8rem' }}>{k.difficulty}</span></td>
                      <td><span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.75rem' }}>{k.intent}</span></td>
                      <td style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>
                        {k.position != null ? (
                          <span>
                            {k.position}
                            {posChange != null && posChange !== 0 && (
                              <span style={{ marginLeft: '0.25rem', color: posChange > 0 ? 'var(--green)' : 'var(--red)', fontSize: '0.7rem' }}>
                                {posChange > 0 ? `+${posChange}` : posChange}
                              </span>
                            )}
                          </span>
                        ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{k.page}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button onClick={() => setKwModal(k)} style={btnSmall}>Edit</button>
                          {!k.page && <button onClick={() => setGapModal({ topic: k.keyword, status: 'Missing', priority: 'Medium', page: '', assigned_to: '', target_date: '', notes: `From keyword: ${k.keyword}`, keyword_id: k.id })} style={{ ...btnSmall, color: 'var(--orange)', borderColor: 'rgba(245,158,11,0.3)' }} title="Create content gap for this keyword">Gap</button>}
                          <button onClick={() => deleteKeyword(k.id)} style={btnDanger}>Del</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {!loading && keywords.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No keywords found. Add your first keyword above.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CSV Import/Export (Task 1896) */}
          <div style={{ marginTop: 'var(--sp-4)' }}>
            <SeoCsvImport siteId={siteId} onImported={() => loadKeywords()} />
          </div>
        </>
      )}

      {/* ═══ COMPETITORS TAB ═══ */}
      {tab === 'competitors' && (
        <>
          <div style={{ marginBottom: 'var(--sp-3)', textAlign: 'right' }}>
            <button onClick={() => setCompModal('add')} style={btnPrimary}>+ Add Competitor</button>
          </div>
          <div style={{ display: 'grid', gap: 'var(--sp-3)' }}>
            {competitors.map(c => (
              <div key={c.id} className="home-card" style={{ padding: 'var(--sp-4)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-2)' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{c.name}</h4>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{c.url}</span>
                    <button onClick={() => setCompModal(c)} style={btnSmall}>Edit</button>
                    <button onClick={() => deleteCompetitor(c.id)} style={btnDanger}>Del</button>
                  </div>
                </div>
                {c.domain_authority && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    DA: {c.domain_authority} | Traffic: {c.traffic_estimate || 'N/A'}
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--sp-3)', fontSize: '0.82rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--green)', marginBottom: 2 }}>Strengths</div>
                    <div style={{ color: 'var(--text-muted)' }}>{c.strengths}</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--red)', marginBottom: 2 }}>Weaknesses</div>
                    <div style={{ color: 'var(--text-muted)' }}>{c.weaknesses}</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--blue)', marginBottom: 2 }}>Our Opportunity</div>
                    <div style={{ color: 'var(--text-muted)' }}>{c.opportunity}</div>
                  </div>
                </div>
              </div>
            ))}
            {!loading && competitors.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No competitors tracked. Add your first competitor above.</div>
            )}
          </div>
        </>
      )}

      {/* ═══ CONTENT GAPS TAB ═══ */}
      {tab === 'gaps' && (
        <>
          <div style={{ marginBottom: 'var(--sp-3)', textAlign: 'right' }}>
            <button onClick={() => setGapModal('add')} style={btnPrimary}>+ Add Gap</button>
          </div>
          <div className="opp-table-wrap">
            <table className="opp-table">
              <thead><tr><th>Content Topic</th><th>Status</th><th>Page</th><th>Priority</th><th style={{ width: '130px' }}>Actions</th></tr></thead>
              <tbody>
                {gaps.map(g => (
                  <tr key={g.id}>
                    <td style={{ fontWeight: 500 }}>{g.topic}</td>
                    <td>
                      <span onClick={() => cycleGapStatus(g)} className="badge" style={{ background: STATUS_STYLES[g.status]?.bg, color: STATUS_STYLES[g.status]?.color, cursor: 'pointer' }} title="Click to cycle status">
                        {g.status}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{g.page}</td>
                    <td><span style={{ fontWeight: 600, color: PRIO_COLORS[g.priority], fontSize: '0.8rem' }}>{g.priority}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button onClick={() => setGapModal(g)} style={btnSmall}>Edit</button>
                        <button onClick={() => deleteGap(g.id)} style={btnDanger}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && gaps.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No content gaps identified. Add one above.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ═══ ANALYTICS TAB (Task 1892) ═══ */}
      {tab === 'analytics' && <SeoAnalytics siteId={siteId} />}

      {/* ═══ RECOMMENDATIONS TAB (Task 1895) ═══ */}
      {tab === 'recommendations' && <SeoRecommendations siteId={siteId} />}

      {/* ═══ KEYWORD MODAL ═══ */}
      <KeywordModal open={!!kwModal} item={kwModal === 'add' ? null : kwModal} onClose={() => setKwModal(null)} onSave={saveKeyword} saving={saving} />

      {/* ═══ COMPETITOR MODAL ═══ */}
      <CompetitorModal open={!!compModal} item={compModal === 'add' ? null : compModal} onClose={() => setCompModal(null)} onSave={saveCompetitor} saving={saving} />

      {/* ═══ GAP MODAL ═══ */}
      <GapModal open={!!gapModal} item={gapModal === 'add' ? null : gapModal} onClose={() => setGapModal(null)} onSave={saveGap} saving={saving} />
    </div>
  )
}

// ── Keyword Form Modal ────────────────────────────────────────────────────────

function KeywordModal({ open, item, onClose, onSave, saving }) {
  const [form, setForm] = useState({ keyword: '', volume: 'Medium', difficulty: 'Medium', intent: '', page: '', notes: '' })

  useEffect(() => {
    if (item) setForm({ keyword: item.keyword || '', volume: item.volume || 'Medium', difficulty: item.difficulty || 'Medium', intent: item.intent || '', page: item.page || '', notes: item.notes || '' })
    else setForm({ keyword: '', volume: 'Medium', difficulty: 'Medium', intent: '', page: '', notes: '' })
  }, [item, open])

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Edit Keyword' : 'Add Keyword'}>
      <Field label="Keyword *">
        <input style={inputStyle} value={form.keyword} onChange={e => setForm(f => ({ ...f, keyword: e.target.value }))} placeholder="e.g. serial killers in america" />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <Field label="Volume">
          <select style={selectStyle} value={form.volume} onChange={e => setForm(f => ({ ...f, volume: e.target.value }))}>
            <option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
          </select>
        </Field>
        <Field label="Difficulty">
          <select style={selectStyle} value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value }))}>
            <option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
          </select>
        </Field>
      </div>
      <Field label="Intent">
        <input style={inputStyle} value={form.intent} onChange={e => setForm(f => ({ ...f, intent: e.target.value }))} placeholder="Informational, Commercial, Navigational, Local" />
      </Field>
      <Field label="Target Page">
        <input style={inputStyle} value={form.page} onChange={e => setForm(f => ({ ...f, page: e.target.value }))} placeholder="/path/to/page" />
      </Field>
      <Field label="Notes">
        <textarea style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </Field>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        <button disabled={saving || !form.keyword.trim()} onClick={() => onSave({ ...form, id: item?.id })} style={{ ...btnPrimary, opacity: saving || !form.keyword.trim() ? 0.5 : 1 }}>
          {saving ? 'Saving...' : item ? 'Update' : 'Add Keyword'}
        </button>
        <button onClick={onClose} style={btnSecondary}>Cancel</button>
      </div>
    </Modal>
  )
}

// ── Competitor Form Modal ─────────────────────────────────────────────────────

function CompetitorModal({ open, item, onClose, onSave, saving }) {
  const [form, setForm] = useState({ name: '', url: '', strengths: '', weaknesses: '', opportunity: '', domain_authority: '', traffic_estimate: '' })

  useEffect(() => {
    if (item) setForm({ name: item.name || '', url: item.url || '', strengths: item.strengths || '', weaknesses: item.weaknesses || '', opportunity: item.opportunity || '', domain_authority: item.domain_authority || '', traffic_estimate: item.traffic_estimate || '' })
    else setForm({ name: '', url: '', strengths: '', weaknesses: '', opportunity: '', domain_authority: '', traffic_estimate: '' })
  }, [item, open])

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Edit Competitor' : 'Add Competitor'}>
      <Field label="Name *">
        <input style={inputStyle} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Competitor name" />
      </Field>
      <Field label="URL">
        <input style={inputStyle} value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://..." />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <Field label="Domain Authority">
          <input style={inputStyle} type="number" min="0" max="100" value={form.domain_authority} onChange={e => setForm(f => ({ ...f, domain_authority: e.target.value }))} placeholder="0-100" />
        </Field>
        <Field label="Traffic Estimate">
          <input style={inputStyle} value={form.traffic_estimate} onChange={e => setForm(f => ({ ...f, traffic_estimate: e.target.value }))} placeholder="e.g. 500K/month" />
        </Field>
      </div>
      <Field label="Strengths">
        <textarea style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} rows={2} value={form.strengths} onChange={e => setForm(f => ({ ...f, strengths: e.target.value }))} />
      </Field>
      <Field label="Weaknesses">
        <textarea style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} rows={2} value={form.weaknesses} onChange={e => setForm(f => ({ ...f, weaknesses: e.target.value }))} />
      </Field>
      <Field label="Our Opportunity">
        <textarea style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} rows={2} value={form.opportunity} onChange={e => setForm(f => ({ ...f, opportunity: e.target.value }))} />
      </Field>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        <button disabled={saving || !form.name.trim()} onClick={() => onSave({ ...form, id: item?.id })} style={{ ...btnPrimary, opacity: saving || !form.name.trim() ? 0.5 : 1 }}>
          {saving ? 'Saving...' : item ? 'Update' : 'Add Competitor'}
        </button>
        <button onClick={onClose} style={btnSecondary}>Cancel</button>
      </div>
    </Modal>
  )
}

// ── Gap Form Modal ────────────────────────────────────────────────────────────

function GapModal({ open, item, onClose, onSave, saving }) {
  const [form, setForm] = useState({ topic: '', status: 'Missing', page: '', priority: 'Medium', assigned_to: '', target_date: '', notes: '' })

  useEffect(() => {
    if (item) setForm({ topic: item.topic || '', status: item.status || 'Missing', page: item.page || '', priority: item.priority || 'Medium', assigned_to: item.assigned_to || '', target_date: item.target_date ? item.target_date.split('T')[0] : '', notes: item.notes || '' })
    else setForm({ topic: '', status: 'Missing', page: '', priority: 'Medium', assigned_to: '', target_date: '', notes: '' })
  }, [item, open])

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Edit Content Gap' : 'Add Content Gap'}>
      <Field label="Topic *">
        <input style={inputStyle} value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} placeholder="Content topic missing or incomplete" />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <Field label="Status">
          <select style={selectStyle} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
            <option value="Missing">Missing</option><option value="Partial">Partial</option><option value="Covered">Covered</option>
          </select>
        </Field>
        <Field label="Priority">
          <select style={selectStyle} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
            <option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
          </select>
        </Field>
      </div>
      <Field label="Target Page">
        <input style={inputStyle} value={form.page} onChange={e => setForm(f => ({ ...f, page: e.target.value }))} placeholder="/path/to/page" />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <Field label="Assigned To">
          <input style={inputStyle} value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} placeholder="Name" />
        </Field>
        <Field label="Target Date">
          <input style={inputStyle} type="date" value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} />
        </Field>
      </div>
      <Field label="Notes">
        <textarea style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
      </Field>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        <button disabled={saving || !form.topic.trim()} onClick={() => onSave({ ...form, id: item?.id })} style={{ ...btnPrimary, opacity: saving || !form.topic.trim() ? 0.5 : 1 }}>
          {saving ? 'Saving...' : item ? 'Update' : 'Add Gap'}
        </button>
        <button onClick={onClose} style={btnSecondary}>Cancel</button>
      </div>
    </Modal>
  )
}
