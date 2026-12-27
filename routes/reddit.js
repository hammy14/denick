import { Router } from 'express'
import { requireAuth, sendError, vStr, vEnum, vInt } from './_helpers.js'

// Validate + normalize a Reddit post payload (submit / draft / update share it).
function parsePostInput(body) {
  return {
    subreddit: vStr(body.subreddit, 100, true),
    title: vStr(body.title, 300, true),
    body: vStr(body.body, 40000),
    url: vStr(body.url, 2000),
    post_type: vEnum(body.post_type, ['self', 'link']) ?? 'self',
    site_id: body.site_id ? vInt(body.site_id, 1) : null,
  }
}

/**
 * Reddit API Integration
 * Uses OAuth2 "script" app type for server-side access.
 * Rate limit: 60 requests/minute (Reddit API rule).
 *
 * Required env vars:
 *   REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, REDDIT_PASSWORD
 *
 * Reddit app registration: https://www.reddit.com/prefs/apps
 *   - Choose "script" type
 *   - Redirect URI can be http://localhost (not used for script apps)
 */

const REDDIT_BASE = 'https://oauth.reddit.com'
const REDDIT_AUTH_URL = 'https://www.reddit.com/api/v1/access_token'
const USER_AGENT = 'DenickAdmin/1.0 (by /u/denick_admin)'

// Simple in-memory token cache
let tokenCache = { token: null, expiresAt: 0 }

// Rate limiter: track requests per minute
let requestLog = []
const RATE_LIMIT = 60
const RATE_WINDOW = 60_000 // 1 minute

function checkRateLimit() {
  const now = Date.now()
  requestLog = requestLog.filter(t => now - t < RATE_WINDOW)
  if (requestLog.length >= RATE_LIMIT) {
    throw new Error('Reddit API rate limit reached (60 req/min). Try again shortly.')
  }
  requestLog.push(now)
}

async function getAccessToken() {
  const now = Date.now()
  if (tokenCache.token && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.token
  }

  const clientId = process.env.REDDIT_CLIENT_ID
  const clientSecret = process.env.REDDIT_CLIENT_SECRET
  const username = process.env.REDDIT_USERNAME
  const password = process.env.REDDIT_PASSWORD

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error('Reddit API credentials not configured. Set REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, REDDIT_PASSWORD in .env')
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const body = new URLSearchParams({
    grant_type: 'password',
    username,
    password
  })

  const res = await fetch(REDDIT_AUTH_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': USER_AGENT
    },
    body
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Reddit auth failed (${res.status}): ${text}`)
  }

  const data = await res.json()
  tokenCache = {
    token: data.access_token,
    expiresAt: now + (data.expires_in * 1000)
  }
  return data.access_token
}

async function redditFetch(endpoint, options = {}) {
  checkRateLimit()
  const token = await getAccessToken()
  const url = endpoint.startsWith('http') ? endpoint : `${REDDIT_BASE}${endpoint}`

  const res = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': USER_AGENT,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(options.headers || {})
    }
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Reddit API error (${res.status}): ${text}`)
  }

  return res.json()
}

export default function redditRoutes(pools) {
  const r = Router()
  const db = () => pools['tex7275_Social']

  // ── Setup: ensure reddit_posts table exists ──────────────────────────────────
  ;(async () => {
    try {
      if (!db()) {
        console.warn('Reddit: Database pool not available yet')
        return
      }
      await db().query(`
        CREATE TABLE IF NOT EXISTS reddit_posts (
          id INT AUTO_INCREMENT PRIMARY KEY,
          site_id INT,
          subreddit VARCHAR(100) NOT NULL,
          title VARCHAR(300) NOT NULL,
          body TEXT,
          url VARCHAR(2000),
          post_type ENUM('self','link') DEFAULT 'self',
          reddit_post_id VARCHAR(20),
          reddit_url VARCHAR(500),
          upvotes INT DEFAULT 0,
          downvotes INT DEFAULT 0,
          num_comments INT DEFAULT 0,
          score INT DEFAULT 0,
          status ENUM('Draft','Submitted','Removed','Deleted') DEFAULT 'Draft',
          submitted_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)
    } catch (err) {
      console.error('Reddit table migration error:', err.message)
    }
  })()

  // ── Status: check if Reddit credentials are configured ───────────────────────
  r.get('/reddit/status', requireAuth, async (req, res) => {
    const configured = !!(
      process.env.REDDIT_CLIENT_ID &&
      process.env.REDDIT_CLIENT_SECRET &&
      process.env.REDDIT_USERNAME &&
      process.env.REDDIT_PASSWORD
    )
    try {
      if (configured) {
        await getAccessToken() // verifies credentials work before probing /me
        const me = await redditFetch('/api/v1/me')
        res.json({ configured: true, connected: true, username: me.name, karma: me.link_karma + me.comment_karma })
      } else {
        res.json({ configured: false, connected: false })
      }
    } catch (err) {
      res.json({ configured, connected: false, error: err.message })
    }
  })

  // ── Subreddit Info ───────────────────────────────────────────────────────────
  r.get('/reddit/subreddit/:name', requireAuth, async (req, res) => {
    try {
      const data = await redditFetch(`/r/${req.params.name}/about`)
      const sub = data.data
      res.json({
        name: sub.display_name,
        title: sub.title,
        description: sub.public_description,
        subscribers: sub.subscribers,
        active_users: sub.accounts_active,
        allow_self: sub.submission_type === 'any' || sub.submission_type === 'self',
        allow_links: sub.submission_type === 'any' || sub.submission_type === 'link',
        over18: sub.over18,
        rules_url: `https://www.reddit.com/r/${sub.display_name}/about/rules`
      })
    } catch (err) { sendError(res, err) }
  })

  // ── Submit Post ──────────────────────────────────────────────────────────────
  r.post('/reddit/submit', requireAuth, async (req, res) => {
    const { subreddit, title, body, url, post_type, site_id } = parsePostInput(req.body)

    if (!subreddit || !title) {
      return res.status(400).json({ error: 'Subreddit and title are required' })
    }
    if (post_type === 'link' && !url) {
      return res.status(400).json({ error: 'URL is required for link posts' })
    }

    try {
      const params = new URLSearchParams({
        sr: subreddit,
        kind: post_type === 'link' ? 'link' : 'self',
        title,
        resubmit: 'true'
      })

      if (post_type === 'link') {
        params.set('url', url)
      } else {
        params.set('text', body || '')
      }

      const result = await redditFetch('/api/submit', {
        method: 'POST',
        body: params
      })

      const redditPostId = result?.json?.data?.id || null
      const redditUrl = result?.json?.data?.url || null

      // Save to our database
      const [dbResult] = await db().query(
        `INSERT INTO reddit_posts (site_id, subreddit, title, body, url, post_type, reddit_post_id, reddit_url, status, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', NOW())`,
        [site_id || null, subreddit, title, body || null, url || null, post_type || 'self', redditPostId, redditUrl]
      )

      res.json({
        ok: true,
        id: dbResult.insertId,
        reddit_post_id: redditPostId,
        reddit_url: redditUrl
      })
    } catch (err) { sendError(res, err) }
  })

  // ── Save Draft (don't submit to Reddit yet) ─────────────────────────────────
  r.post('/reddit/drafts', requireAuth, async (req, res) => {
    const { subreddit, title, body, url, post_type, site_id } = parsePostInput(req.body)
    if (!subreddit || !title) {
      return res.status(400).json({ error: 'Subreddit and title are required' })
    }
    try {
      const [result] = await db().query(
        `INSERT INTO reddit_posts (site_id, subreddit, title, body, url, post_type, status)
         VALUES (?, ?, ?, ?, ?, ?, 'Draft')`,
        [site_id || null, subreddit, title, body || null, url || null, post_type || 'self']
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // ── Submit a saved draft ────────────────────────────────────────────────────
  r.post('/reddit/drafts/:id/submit', requireAuth, async (req, res) => {
    try {
      const [[draft]] = await db().query('SELECT * FROM reddit_posts WHERE id = ? AND status = ?', [req.params.id, 'Draft'])
      if (!draft) return res.status(404).json({ error: 'Draft not found' })

      const params = new URLSearchParams({
        sr: draft.subreddit,
        kind: draft.post_type === 'link' ? 'link' : 'self',
        title: draft.title,
        resubmit: 'true'
      })

      if (draft.post_type === 'link') {
        params.set('url', draft.url)
      } else {
        params.set('text', draft.body || '')
      }

      const result = await redditFetch('/api/submit', { method: 'POST', body: params })
      const redditPostId = result?.json?.data?.id || null
      const redditUrl = result?.json?.data?.url || null

      await db().query(
        `UPDATE reddit_posts SET reddit_post_id=?, reddit_url=?, status='Submitted', submitted_at=NOW() WHERE id=?`,
        [redditPostId, redditUrl, req.params.id]
      )

      res.json({ ok: true, reddit_post_id: redditPostId, reddit_url: redditUrl })
    } catch (err) { sendError(res, err) }
  })

  // ── List Posts ───────────────────────────────────────────────────────────────
  r.get('/reddit/posts', requireAuth, async (req, res) => {
    try {
      const { site_id, status, subreddit } = req.query
      const where = []; const params = []
      if (site_id) { where.push('site_id = ?'); params.push(site_id) }
      if (status) { where.push('status = ?'); params.push(status) }
      if (subreddit) { where.push('subreddit = ?'); params.push(subreddit) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''

      const [rows] = await db().query(
        `SELECT * FROM reddit_posts ${whereSql} ORDER BY created_at DESC LIMIT 100`, params
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // ── Get Post Metrics (refresh from Reddit) ──────────────────────────────────
  r.get('/reddit/posts/:id/metrics', requireAuth, async (req, res) => {
    try {
      const [[post]] = await db().query('SELECT * FROM reddit_posts WHERE id = ?', [req.params.id])
      if (!post) return res.status(404).json({ error: 'Post not found' })
      if (!post.reddit_post_id) return res.status(400).json({ error: 'Post not yet submitted to Reddit' })

      const data = await redditFetch(`/api/info?id=t3_${post.reddit_post_id}`)
      const listing = data?.data?.children?.[0]?.data

      if (!listing) return res.status(404).json({ error: 'Post not found on Reddit' })

      const metrics = {
        upvotes: listing.ups,
        downvotes: listing.downs,
        score: listing.score,
        num_comments: listing.num_comments,
        upvote_ratio: listing.upvote_ratio,
        is_removed: listing.removed_by_category !== null
      }

      // Update our local record
      await db().query(
        `UPDATE reddit_posts SET upvotes=?, downvotes=?, score=?, num_comments=?, status=? WHERE id=?`,
        [metrics.upvotes, metrics.downvotes, metrics.score, metrics.num_comments, metrics.is_removed ? 'Removed' : 'Submitted', req.params.id]
      )

      res.json(metrics)
    } catch (err) { sendError(res, err) }
  })

  // ── Bulk Refresh Metrics ────────────────────────────────────────────────────
  r.post('/reddit/posts/refresh-metrics', requireAuth, async (req, res) => {
    try {
      const [posts] = await db().query(
        `SELECT id, reddit_post_id FROM reddit_posts WHERE status = 'Submitted' AND reddit_post_id IS NOT NULL ORDER BY submitted_at DESC LIMIT 25`
      )

      if (posts.length === 0) return res.json({ updated: 0 })

      // Reddit allows up to 100 IDs in a single info request
      const ids = posts.map(p => `t3_${p.reddit_post_id}`).join(',')
      const data = await redditFetch(`/api/info?id=${ids}`)
      const listings = data?.data?.children || []

      let updated = 0
      for (const item of listings) {
        const d = item.data
        const post = posts.find(p => p.reddit_post_id === d.id)
        if (post) {
          await db().query(
            `UPDATE reddit_posts SET upvotes=?, downvotes=?, score=?, num_comments=?, status=? WHERE id=?`,
            [d.ups, d.downs, d.score, d.num_comments, d.removed_by_category ? 'Removed' : 'Submitted', post.id]
          )
          updated++
        }
      }

      res.json({ updated })
    } catch (err) { sendError(res, err) }
  })

  // ── Delete Post (from our DB, optionally from Reddit) ───────────────────────
  r.delete('/reddit/posts/:id', requireAuth, async (req, res) => {
    try {
      const [[post]] = await db().query('SELECT * FROM reddit_posts WHERE id = ?', [req.params.id])
      if (!post) return res.status(404).json({ error: 'Post not found' })

      // If requested and post exists on Reddit, delete it there too
      if (req.query.reddit === 'true' && post.reddit_post_id) {
        try {
          await redditFetch('/api/del', {
            method: 'POST',
            body: new URLSearchParams({ id: `t3_${post.reddit_post_id}` })
          })
        } catch (err) {
          // Non-fatal: still delete from our DB
          console.error('Failed to delete from Reddit:', err.message)
        }
      }

      await db().query('DELETE FROM reddit_posts WHERE id = ?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── Update Draft ────────────────────────────────────────────────────────────
  r.put('/reddit/posts/:id', requireAuth, async (req, res) => {
    const { subreddit, title, body, url, post_type } = parsePostInput(req.body)
    if (!subreddit || !title) return res.status(400).json({ error: 'Subreddit and title are required' })
    try {
      const [[post]] = await db().query('SELECT status FROM reddit_posts WHERE id = ?', [req.params.id])
      if (!post) return res.status(404).json({ error: 'Post not found' })
      if (post.status !== 'Draft') return res.status(400).json({ error: 'Only drafts can be edited' })

      await db().query(
        `UPDATE reddit_posts SET subreddit=?, title=?, body=?, url=?, post_type=? WHERE id=?`,
        [subreddit, title, body || null, url || null, post_type, req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  return r
}
