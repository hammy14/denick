import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'

const API = `${API_BASE}/api/auth/plan-requests`

const planStyle = { background: 'rgba(139,92,246,0.12)', color: '#7c3aed' }
const statusStyle = (s) => s === 'approved'
  ? { background: 'rgba(3,194,82,0.12)', color: 'var(--green)' }
  : s === 'rejected'
  ? { background: 'rgba(229,62,62,0.12)', color: 'var(--red)' }
  : { background: 'rgba(255,152,0,0.12)', color: 'var(--orange)' }

export default function PlanRequests() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(null)
  const showToast = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await authFetch(API)
      const data = await res.json()
      setRows(Array.isArray(data) ? data : [])
    } catch { setRows([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  async function act(id, action) {
    setBusy(id)
    try {
      const res = await authFetch(`${API}/${id}/${action}`, { method: 'POST' })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed')
      showToast(action === 'approve' ? '✓ Plan approved and applied' : 'Request rejected', action === 'approve' ? 'success' : 'info')
      await load()
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
    } finally {
      setBusy(null)
    }
  }

  const pending = rows.filter(r => r.status === 'pending').length

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>⬆️ Plan Requests</h3>
        <span className="record-count">{pending} pending</span>
      </div>

      {loading ? (
        <div className="opp-empty">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="opp-empty">No plan requests yet.</div>
      ) : (
        <div className="opp-table-wrap">
          <table className="opp-table">
            <thead>
              <tr>
                <th>Requested</th>
                <th>User</th>
                <th>Owner</th>
                <th>Current</th>
                <th>Wants</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleString()}</td>
                  <td style={{ fontSize: '0.85rem' }}>{r.email || '—'}</td>
                  <td style={{ fontSize: '0.85rem' }}>{r.owner || '—'}</td>
                  <td><span className="badge" style={planStyle}>{r.current_plan || 'explorer'}</span></td>
                  <td><span className="badge" style={planStyle}>{r.requested_plan}</span></td>
                  <td><span className="badge" style={statusStyle(r.status)}>{r.status}</span></td>
                  <td>
                    {r.status === 'pending' ? (
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn-save" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} disabled={busy === r.id} onClick={() => act(r.id, 'approve')}>Approve</button>
                        <button className="btn-cancel" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} disabled={busy === r.id} onClick={() => act(r.id, 'reject')}>Reject</button>
                      </div>
                    ) : <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
