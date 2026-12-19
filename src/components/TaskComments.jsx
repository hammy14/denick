import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useAuth } from '../context/AuthContext'

const API = `${API_BASE}/api/pt`

export default function TaskComments({ taskId }) {
  const [comments, setComments] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const { currentUser } = useAuth()

  async function loadComments() {
    try {
      const res = await authFetch(`${API}/tasks/${taskId}/comments`)
      if (res.ok) setComments(await res.json())
    } catch {}
  }

  useEffect(() => { if (taskId) loadComments() }, [taskId])

  async function submit(e) {
    e.preventDefault()
    if (!message.trim()) return
    setLoading(true)
    await authFetch(`${API}/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: message.trim(), user_name: currentUser?.name || 'Anonymous' })
    })
    setMessage('')
    setLoading(false)
    loadComments()
  }

  async function del(id) {
    await authFetch(`${API}/comments/${id}`, { method: 'DELETE' })
    loadComments()
  }

  function timeAgo(dt) {
    const diff = Date.now() - new Date(dt).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  return (
    <div style={{ marginTop: '0.75rem' }}>
      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
        💬 Comments {comments.length > 0 && <span>({comments.length})</span>}
      </div>

      {comments.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.6rem', maxHeight: 200, overflowY: 'auto' }}>
          {comments.map(c => (
            <div key={c.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', padding: '0.4rem 0.6rem', background: 'var(--gray-50)', borderRadius: 6, fontSize: '0.82rem' }}>
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600, color: 'var(--blue)', marginRight: '0.4rem' }}>{c.user_name}</span>
                <span style={{ color: 'var(--text)' }}>{c.message}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{timeAgo(c.created_at)}</span>
                {currentUser?.role === 'admin' && (
                  <button onClick={() => del(c.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.7rem', color: 'var(--red)', padding: '0 0.2rem' }}>✕</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={submit} style={{ display: 'flex', gap: '0.4rem' }}>
        <input
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Add a comment..."
          style={{ flex: 1, padding: '0.35rem 0.6rem', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', background: 'var(--card)', color: 'var(--text)' }}
        />
        <button type="submit" disabled={loading || !message.trim()} style={{ padding: '0.35rem 0.7rem', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', opacity: message.trim() ? 1 : 0.5 }}>
          Send
        </button>
      </form>
    </div>
  )
}
