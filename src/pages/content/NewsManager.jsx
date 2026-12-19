import { useState } from 'react'
import { useSite } from '../../context/SiteContext'
import { useApi } from '../../hooks/useApi'
import AsyncBoundary from '../../components/AsyncBoundary'
import { SkeletonTable } from '../../components/Skeleton'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'

const TABS = [
  { key: 'pending', label: 'Pending review' },
  { key: 'published', label: 'Published' },
  { key: 'dismissed', label: 'Dismissed' },
  { key: '', label: 'All' },
]
const STATUS_BADGE = { pending: 'gold', published: 'green', dismissed: 'red', draft: 'blue' }

function fmtDate(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return '—' }
}

export default function NewsManager() {
  const { activeSite } = useSite()
  const toast = useToast()
  const siteId = activeSite?.id
  const [status, setStatus] = useState('pending')
  const [busyId, setBusyId] = useState(null)
  const [fetching, setFetching] = useState(false)

  const query = new URLSearchParams()
  if (siteId) query.set('siteId', siteId)
  if (status) query.set('status', status)
  const { data, loading, error, reload } = useApi(`/api/news?${query.toString()}`, { deps: [siteId, status] })
  const rows = Array.isArray(data) ? data : []

  async function mutate(id, run, okMsg) {
    setBusyId(id)
    try {
      const res = await run()
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || 'Action failed')
      toast(okMsg, 'success')
      reload()
    } catch (e) {
      toast(e.message || 'Action failed', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const setItemStatus = (id, s, label) => mutate(id,
    () => authFetch(`${API_BASE}/api/news/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) }),
    label)

  const remove = (id) => mutate(id,
    () => authFetch(`${API_BASE}/api/news/${id}`, { method: 'DELETE' }),
    'News item deleted')

  async function fetchLatest() {
    setFetching(true)
    try {
      const res = await authFetch(`${API_BASE}/api/news/fetch`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site_id: siteId }),
      })
      if (!res.ok) throw new Error('Fetch failed')
      const j = await res.json()
      toast(`Fetched ${j.inserted ?? 0} new item${j.inserted === 1 ? '' : 's'} (${j.skipped ?? 0} already seen)`, 'success')
      setStatus('pending')
      reload()
    } catch (e) {
      toast(e.message || 'Fetch failed', 'error')
    } finally {
      setFetching(false)
    }
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-header-title">📰 Hobby News</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            Review and publish manufacturer news for {activeSite?.name || 'this site'}. Published items appear in the site's Hobby News section.
          </p>
        </div>
        <button className="btn-save" onClick={fetchLatest} disabled={fetching}>
          {fetching ? 'Fetching…' : '↻ Fetch latest'}
        </button>
      </div>

      {/* Status tabs */}
      <div role="tablist" aria-label="News status" style={{ display: 'flex', gap: '0.5rem', margin: 'var(--sp-4) 0', borderBottom: '1px solid var(--border)', paddingBottom: 'var(--sp-2)' }}>
        {TABS.map(t => (
          <button
            key={t.key || 'all'}
            role="tab"
            aria-selected={status === t.key}
            onClick={() => setStatus(t.key)}
            style={{
              padding: '0.4rem 0.9rem', borderRadius: 6, border: 'none', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer',
              background: status === t.key ? 'var(--blue)' : 'transparent',
              color: status === t.key ? 'white' : 'var(--text-muted)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="opp-section">
        <AsyncBoundary
          loading={loading}
          error={error}
          isEmpty={rows.length === 0}
          onRetry={reload}
          skeleton={<SkeletonTable rows={8} cols={5} />}
          empty={<div style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--text-muted)' }}>
            {status === 'pending' ? 'No items awaiting review. Click “Fetch latest” to pull new articles.' : 'No items here.'}
          </div>}
        >
          <div className="opp-table-wrap">
            <table className="opp-table">
              <caption className="sr-only">News items for {activeSite?.name}</caption>
              <thead className="sticky-header">
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Source</th>
                  <th scope="col">Published</th>
                  <th scope="col">Status</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(n => (
                  <tr key={n.id} style={{ opacity: busyId === n.id ? 0.5 : 1 }}>
                    <td style={{ maxWidth: 420 }}>
                      <a href={n.url || '#'} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--blue)', textDecoration: 'none', fontWeight: 500 }}>
                        {n.title}
                      </a>
                      {n.summary && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.summary}</div>}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{n.source || '—'}</td>
                    <td style={{ fontSize: '0.8rem' }}>{fmtDate(n.published_at)}</td>
                    <td><span className={`badge badge-${STATUS_BADGE[n.status] || 'blue'}`}>{n.status}</span></td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {n.status !== 'published' && (
                        <button className="icon-btn" disabled={busyId === n.id} onClick={() => setItemStatus(n.id, 'published', 'Published')} title="Publish" aria-label={`Publish ${n.title}`} style={{ color: 'var(--green)' }}>✓ Publish</button>
                      )}
                      {n.status !== 'dismissed' && (
                        <button className="icon-btn" disabled={busyId === n.id} onClick={() => setItemStatus(n.id, 'dismissed', 'Dismissed')} title="Dismiss" aria-label={`Dismiss ${n.title}`} style={{ color: 'var(--text-muted)', marginLeft: 6 }}>✕ Dismiss</button>
                      )}
                      <button className="icon-btn" disabled={busyId === n.id} onClick={() => remove(n.id)} title="Delete" aria-label={`Delete ${n.title}`} style={{ color: 'var(--red)', marginLeft: 6 }}>🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AsyncBoundary>
      </div>
    </div>
  )
}
