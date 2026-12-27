import { useState, useEffect } from 'react'
import { useSite } from '../../context/SiteContext'
import { scopedSiteId } from '../../config/socialScope'
import { redditApi, CARD_SUBREDDITS } from '../../services/redditApi'
import { useToast } from '../../components/Toast'
import ConfirmDialog from '../../components/ConfirmDialog'

const EMPTY_POST = { subreddit: '', title: '', body: '', url: '', post_type: 'self' }

function StatusBadge({ status }) {
  const colors = {
    Draft: '#6b7280',
    Submitted: 'var(--green)',
    Removed: 'var(--red)',
    Deleted: '#9ca3af'
  }
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 600, color: '#fff',
      background: colors[status] || '#6b7280'
    }}>{status}</span>
  )
}

function MetricsBadge({ label, value }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
      {label}: <strong style={{ color: 'var(--text)' }}>{value ?? '—'}</strong>
    </span>
  )
}

export default function RedditManager() {
  const { activeSite } = useSite()
  const siteId = scopedSiteId(activeSite)
  const [status, setStatus] = useState(null)
  const [posts, setPosts] = useState([])
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [tab, setTab] = useState('posts') // posts | compose | subreddits
  const [subredditInfo, setSubredditInfo] = useState(null)
  const [subredditQuery, setSubredditQuery] = useState('')
  const showToast = useToast()

  useEffect(() => { loadAll() }, [activeSite])

  async function loadAll() {
    setLoading(true)
    try {
      const [s, p] = await Promise.all([
        redditApi.getStatus(),
        redditApi.getPosts({ site_id: siteId })
      ])
      setStatus(s)
      setPosts(p)
    } catch (err) {
      showToast('Failed to load Reddit data', 'error')
    }
    setLoading(false)
  }

  async function handleSubmit(asDraft = false) {
    if (!editing?.subreddit || !editing?.title) {
      showToast('Subreddit and title are required', 'error')
      return
    }
    setSubmitting(true)
    try {
      if (editing.id && asDraft) {
        await redditApi.updateDraft(editing.id, editing)
        showToast('Draft updated', 'success')
      } else if (asDraft) {
        await redditApi.saveDraft({ ...editing, site_id: siteId })
        showToast('Draft saved', 'success')
      } else {
        await redditApi.submitPost({ ...editing, site_id: siteId })
        showToast('Posted to Reddit!', 'success')
      }
      setEditing(null)
      setTab('posts')
      await loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
    setSubmitting(false)
  }

  async function handleSubmitDraft(id) {
    setSubmitting(true)
    try {
      await redditApi.submitDraft(id)
      showToast('Draft submitted to Reddit!', 'success')
      await loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
    setSubmitting(false)
  }

  async function handleRefreshMetrics() {
    try {
      const result = await redditApi.refreshAllMetrics()
      showToast(`Refreshed metrics for ${result.updated} posts`, 'success')
      await loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function handleDelete(id, fromReddit = false) {
    try {
      await redditApi.deletePost(id, { deleteFromReddit: fromReddit })
      showToast('Post deleted', 'success')
      setConfirmDelete(null)
      await loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  async function lookupSubreddit() {
    if (!subredditQuery.trim()) return
    try {
      const info = await redditApi.getSubreddit(subredditQuery.trim().replace(/^r\//, ''))
      setSubredditInfo(info)
    } catch (err) {
      showToast(err.message, 'error')
      setSubredditInfo(null)
    }
  }

  if (loading) return <div style={{ padding: 24, color: 'var(--text-muted)' }}>Loading Reddit integration...</div>

  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24 }}>🔗</span> Reddit Integration
          </h2>
          {status?.connected && (
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Connected as <strong style={{ color: '#ff4500' }}>u/{status.username}</strong> · {status.karma} karma
            </p>
          )}
          {status && !status.connected && (
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--red)' }}>
              {status.configured ? `Connection error: ${status.error}` : 'Not configured — add Reddit credentials to .env'}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleRefreshMetrics} style={btnStyle('#374151')}>↻ Refresh Metrics</button>
          <button onClick={() => { setEditing({ ...EMPTY_POST }); setTab('compose') }} style={btnStyle('#ff4500')}>+ New Post</button>
        </div>
      </div>

      {/* Explainer */}
      <div style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 'var(--sp-3) var(--sp-4)', marginBottom: 16, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        <strong style={{ color: 'var(--text)' }}>What this is:</strong> the only platform here with a real posting API — you can draft, submit, and pull real metrics for Reddit posts from one configured Reddit account (set via <code>REDDIT_*</code> env vars). It is optional.
        <br />
        <strong style={{ color: 'var(--text)' }}>Use it well:</strong> Reddit rewards authentic participation and penalizes link-dropping/automation. Post genuinely useful content in relevant subreddits and read each subreddit's rules — don't use it as a broadcast channel.
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
        {['posts', 'compose', 'subreddits'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: '6px 14px', borderRadius: 4, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, background: tab === t ? '#ff4500' : 'transparent', color: tab === t ? '#fff' : 'var(--text-muted)' }}>
            {t === 'posts' ? '📋 Posts' : t === 'compose' ? '✏️ Compose' : '📡 Subreddits'}
          </button>
        ))}
      </div>

      {/* Posts Tab */}
      {tab === 'posts' && (
        <div>
          {posts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>No Reddit posts yet. Create your first one!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {posts.map(post => (
                <div key={post.id} style={{ background: 'var(--card)', borderRadius: 8, padding: 14, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 12, color: '#ff4500', fontWeight: 600 }}>r/{post.subreddit}</span>
                        <StatusBadge status={post.status} />
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{post.post_type}</span>
                      </div>
                      <h4 style={{ margin: '4px 0', color: 'var(--text)', fontSize: 14 }}>{post.title}</h4>
                      {post.body && <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)', maxWidth: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.body}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      {post.status === 'Draft' && (
                        <>
                          <button onClick={() => { setEditing(post); setTab('compose') }} style={btnSmall('#374151')}>Edit</button>
                          <button onClick={() => handleSubmitDraft(post.id)} disabled={submitting} style={btnSmall('#ff4500')}>Submit</button>
                        </>
                      )}
                      {post.reddit_url && (
                        <a href={post.reddit_url} target="_blank" rel="noopener noreferrer" style={{ ...btnSmall('#374151'), textDecoration: 'none' }}>View ↗</a>
                      )}
                      <button onClick={() => setConfirmDelete(post)} style={btnSmall('#7f1d1d')}>×</button>
                    </div>
                  </div>
                  {post.status === 'Submitted' && (
                    <div style={{ display: 'flex', gap: 16, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                      <MetricsBadge label="⬆ Score" value={post.score} />
                      <MetricsBadge label="💬 Comments" value={post.num_comments} />
                      <MetricsBadge label="⬆ Upvotes" value={post.upvotes} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Compose Tab */}
      {tab === 'compose' && (
        <div style={{ maxWidth: 600 }}>
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>Subreddit</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={editing?.subreddit || ''}
                onChange={e => setEditing(prev => ({ ...prev, subreddit: e.target.value.replace(/^r\//, '') }))}
                placeholder="e.g. sportscards"
                style={inputStyle}
              />
            </div>
            <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
              {CARD_SUBREDDITS.map(s => (
                <button key={s.name} onClick={() => setEditing(prev => ({ ...prev, subreddit: s.name }))}
                  style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)', background: editing?.subreddit === s.name ? '#ff4500' : 'var(--gray-100)', color: 'var(--text)', fontSize: 11, cursor: 'pointer' }}>
                  r/{s.name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>Post Type</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['self', 'link'].map(t => (
                <button key={t} onClick={() => setEditing(prev => ({ ...prev, post_type: t }))}
                  style={{ padding: '6px 14px', borderRadius: 4, border: '1px solid var(--border)', background: editing?.post_type === t ? '#ff4500' : 'var(--gray-100)', color: 'var(--text)', fontSize: 13, cursor: 'pointer' }}>
                  {t === 'self' ? '📝 Text Post' : '🔗 Link Post'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>Title (max 300 chars)</label>
            <input
              value={editing?.title || ''}
              onChange={e => setEditing(prev => ({ ...prev, title: e.target.value.slice(0, 300) }))}
              placeholder="Post title"
              style={inputStyle}
            />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{(editing?.title || '').length}/300</span>
          </div>

          {editing?.post_type === 'link' ? (
            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>URL</label>
              <input
                value={editing?.url || ''}
                onChange={e => setEditing(prev => ({ ...prev, url: e.target.value }))}
                placeholder="https://..."
                style={inputStyle}
              />
            </div>
          ) : (
            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>Body</label>
              <textarea
                value={editing?.body || ''}
                onChange={e => setEditing(prev => ({ ...prev, body: e.target.value }))}
                placeholder="Post content (supports markdown)"
                rows={6}
                style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace' }}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button onClick={() => handleSubmit(true)} disabled={submitting} style={btnStyle('#374151')}>
              💾 Save Draft
            </button>
            <button onClick={() => handleSubmit(false)} disabled={submitting || !status?.connected} style={btnStyle('#ff4500')}>
              🚀 Submit to Reddit
            </button>
            <button onClick={() => { setEditing(null); setTab('posts') }} style={btnStyle('var(--text-muted)')}>Cancel</button>
          </div>
          {!status?.connected && (
            <p style={{ fontSize: 12, color: 'var(--red)', marginTop: 8 }}>Reddit not connected — you can save drafts but cannot submit.</p>
          )}
        </div>
      )}

      {/* Subreddits Tab */}
      {tab === 'subreddits' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              value={subredditQuery}
              onChange={e => setSubredditQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && lookupSubreddit()}
              placeholder="Look up a subreddit..."
              style={{ ...inputStyle, maxWidth: 300 }}
            />
            <button onClick={lookupSubreddit} style={btnStyle('#374151')}>Search</button>
          </div>

          {subredditInfo && (
            <div style={{ background: 'var(--card)', borderRadius: 8, padding: 16, border: '1px solid var(--border)', marginBottom: 16 }}>
              <h3 style={{ margin: '0 0 8px', color: '#ff4500' }}>r/{subredditInfo.name}</h3>
              <p style={{ margin: '0 0 8px', color: 'var(--text)', fontSize: 13 }}>{subredditInfo.title}</p>
              <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: 12 }}>{subredditInfo.description}</p>
              <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                <MetricsBadge label="Subscribers" value={subredditInfo.subscribers?.toLocaleString()} />
                <MetricsBadge label="Active" value={subredditInfo.active_users?.toLocaleString()} />
                <MetricsBadge label="Self posts" value={subredditInfo.allow_self ? '✓' : '✗'} />
                <MetricsBadge label="Links" value={subredditInfo.allow_links ? '✓' : '✗'} />
              </div>
              {subredditInfo.over18 && <p style={{ color: 'var(--red)', fontSize: 12, marginTop: 8 }}>⚠️ NSFW subreddit</p>}
              <a href={subredditInfo.rules_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: 'var(--blue)', marginTop: 8, display: 'inline-block' }}>View subreddit rules ↗</a>
            </div>
          )}

          <h4 style={{ color: 'var(--text)', marginBottom: 8 }}>Target Subreddits</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 8 }}>
            {CARD_SUBREDDITS.map(s => (
              <div key={s.name} style={{ background: 'var(--card)', borderRadius: 8, padding: 12, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#ff4500', fontSize: 13 }}>r/{s.name}</strong>
                  <button onClick={() => { setSubredditQuery(s.name); lookupSubreddit() }} style={btnSmall('#374151')}>Info</button>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete Reddit Post"
          message={`Delete "${confirmDelete.title}"?${confirmDelete.reddit_post_id ? ' You can also delete it from Reddit.' : ''}`}
          onConfirm={() => handleDelete(confirmDelete.id, false)}
          onCancel={() => setConfirmDelete(null)}
          extraActions={confirmDelete.reddit_post_id ? [
            { label: 'Delete from Reddit too', onClick: () => handleDelete(confirmDelete.id, true), variant: 'danger' }
          ] : undefined}
        />
      )}
    </div>
  )
}

// ── Styles ──────────────────────────────────────────────────────────────────────

const inputStyle = {
  width: '100%', padding: '8px 12px', borderRadius: 6,
  border: '1px solid var(--border)', background: 'var(--card)',
  color: 'var(--text)', fontSize: 13, outline: 'none'
}

const labelStyle = {
  display: 'block', marginBottom: 4, fontSize: 12,
  fontWeight: 600, color: 'var(--text-muted)'
}

function btnStyle(bg) {
  return {
    padding: '8px 14px', borderRadius: 6, border: 'none',
    background: bg, color: '#fff', fontSize: 13,
    fontWeight: 500, cursor: 'pointer'
  }
}

function btnSmall(bg) {
  return {
    padding: '4px 10px', borderRadius: 4, border: 'none',
    background: bg, color: 'var(--text)', fontSize: 11,
    cursor: 'pointer', display: 'inline-block'
  }
}
