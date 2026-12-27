import { Router } from 'express'
import { requireAuth, requireAdmin, sendError, vStr, vInt, vEnum } from './_helpers.js'
import { logActivity } from './activity.js'

const POST_STATUSES = ['Draft', 'Scheduled', 'Published', 'Failed']

export default function socialRoutes(pools) {
  const r = Router()
  const db = () => pools['tex7275_Social']
  const auth = () => pools['tex7275_Auth']

  // Idempotent migration: manual per-post engagement metrics (likes/shares/etc.)
  // are stored as JSON text. Guarded so an absent local pool doesn't crash boot.
  ;(async () => {
    try {
      if (!db()) return
      await db().query(`ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS engagement_data TEXT DEFAULT NULL`)
      // Reusable post-template scaffolds (e.g. "New blog post: {title} — {url}").
      await db().query(`CREATE TABLE IF NOT EXISTS social_templates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        site_id INT DEFAULT NULL,
        name VARCHAR(255) NOT NULL,
        body TEXT,
        hashtags VARCHAR(500) DEFAULT NULL,
        category VARCHAR(100) DEFAULT NULL,
        created_by VARCHAR(100) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_site_id (site_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`)
    } catch (e) { console.error('[social] migration:', e?.message) }
  })()

  // ── Accounts ─────────────────────────────────────────────────────────────────

  r.get('/social/accounts', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const where = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT * FROM social_accounts ${where} ORDER BY display_order ASC, platform ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  r.post('/social/accounts', requireAdmin, async (req, res) => {
    const platform = vStr(req.body.platform, 50, true)
    const handle = vStr(req.body.handle, 100, true)
    const profile_url = vStr(req.body.profile_url, 500, true)
    const icon = vStr(req.body.icon, 100)
    const is_active = req.body.is_active !== false ? 1 : 0
    const display_order = vInt(req.body.display_order, 0) || 0
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    if (!platform || !handle || !profile_url) return res.status(400).json({ error: 'Platform, handle, and profile_url required' })
    try {
      const [result] = await db().query(
        'INSERT INTO social_accounts (platform, handle, profile_url, icon, is_active, display_order, site_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [platform, handle, profile_url, icon, is_active, display_order, site_id]
      )
      logActivity(auth(), { siteId: site_id, userId: req.user?.id, action: 'social_account_created', entityType: 'social_account', entityId: result.insertId, message: `Social account ${platform} @${handle} added` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/social/accounts/:id', requireAdmin, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const platform = vStr(req.body.platform, 50, true)
    const handle = vStr(req.body.handle, 100, true)
    const profile_url = vStr(req.body.profile_url, 500, true)
    const icon = vStr(req.body.icon, 100)
    const is_active = req.body.is_active ? 1 : 0
    const display_order = vInt(req.body.display_order, 0) || 0
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    // Required fields must not be nulled out by a partial update.
    if (!platform || !handle || !profile_url) return res.status(400).json({ error: 'Platform, handle, and profile_url required' })
    try {
      await db().query(
        'UPDATE social_accounts SET platform=?, handle=?, profile_url=?, icon=?, is_active=?, display_order=?, site_id=? WHERE id=?',
        [platform, handle, profile_url, icon, is_active, display_order, site_id, id]
      )
      logActivity(auth(), { siteId: site_id, userId: req.user?.id, action: 'social_account_updated', entityType: 'social_account', entityId: id, message: `Social account ${platform} @${handle} updated` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/social/accounts/:id', requireAdmin, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      await db().query('DELETE FROM social_accounts WHERE id=?', [id])
      logActivity(auth(), { userId: req.user?.id, action: 'social_account_deleted', entityType: 'social_account', entityId: id, message: `Social account #${id} deleted` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Public: footer links (active accounts for a site)
  r.get('/social/footer-links', async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const where = site_id ? 'WHERE is_active = 1 AND site_id = ?' : 'WHERE is_active = 1'
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT platform, handle, profile_url, icon FROM social_accounts ${where} ORDER BY display_order ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // ── Posts ────────────────────────────────────────────────────────────────────

  r.get('/social/posts', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const status = vEnum(req.query.status, POST_STATUSES)
      const account_id = req.query.account_id ? vInt(req.query.account_id, 1) : null
      // Clamp pagination so a single request can't pull the whole table.
      const page = Math.max(1, vInt(req.query.page, 1, 100000) || 1)
      const perpage = Math.min(200, Math.max(1, vInt(req.query.perpage, 1, 200) || 50))
      const where = []; const params = []
      if (site_id) { where.push('p.site_id = ?'); params.push(site_id) }
      if (status) { where.push('p.status = ?'); params.push(status) }
      if (account_id) { where.push('p.account_id = ?'); params.push(account_id) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const offset = (page - 1) * perpage

      const [rows] = await db().query(
        `SELECT p.*, a.platform, a.handle FROM social_posts p LEFT JOIN social_accounts a ON p.account_id = a.id ${whereSql} ORDER BY COALESCE(p.scheduled_at, p.created_at) DESC LIMIT ? OFFSET ?`,
        [...params, perpage, offset]
      )
      const [[{ total }]] = await db().query(`SELECT COUNT(*) as total FROM social_posts p ${whereSql}`, params)
      res.json({ rows, total, page, perpage })
    } catch (err) { sendError(res, err) }
  })

  r.post('/social/posts', requireAuth, async (req, res) => {
    const account_id = req.body.account_id ? vInt(req.body.account_id, 1) : null
    const title = vStr(req.body.title, 255)
    const body = vStr(req.body.body, 5000, true)
    const hashtags = vStr(req.body.hashtags, 500)
    const status = vEnum(req.body.status, POST_STATUSES) ?? 'Draft'
    const scheduled_at = req.body.scheduled_at || null
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    const created_by = req.body.created_by ? vInt(req.body.created_by, 1) : null
    const media_urls = Array.isArray(req.body.media_urls) ? JSON.stringify(req.body.media_urls) : null
    if (!body) return res.status(400).json({ error: 'Post body required' })
    try {
      const [result] = await db().query(
        `INSERT INTO social_posts (account_id, title, body, media_urls, hashtags, status, scheduled_at, site_id, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [account_id, title || null, body, media_urls, hashtags || null, status, scheduled_at, site_id, created_by]
      )
      logActivity(auth(), { siteId: site_id, userId: req.user?.id, action: 'social_post_created', entityType: 'social_post', entityId: result.insertId, message: `Social post created (${status})` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/social/posts/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      const updates = []
      const params = []
      if (req.body.account_id !== undefined) { updates.push('account_id=?'); params.push(req.body.account_id ? vInt(req.body.account_id, 1) : null) }
      if (req.body.title !== undefined) { updates.push('title=?'); params.push(vStr(req.body.title, 255) || null) }
      if (req.body.body !== undefined) { updates.push('body=?'); params.push(vStr(req.body.body, 5000)) }
      if (req.body.media_urls !== undefined) { updates.push('media_urls=?'); params.push(Array.isArray(req.body.media_urls) ? JSON.stringify(req.body.media_urls) : null) }
      if (req.body.hashtags !== undefined) { updates.push('hashtags=?'); params.push(vStr(req.body.hashtags, 500) || null) }
      let status
      if (req.body.status !== undefined) {
        status = vEnum(req.body.status, POST_STATUSES)
        if (!status) return res.status(400).json({ error: `status must be one of: ${POST_STATUSES.join(', ')}` })
        updates.push('status=?'); params.push(status)
      }
      if (req.body.scheduled_at !== undefined) { updates.push('scheduled_at=?'); params.push(req.body.scheduled_at || null) }
      if (status === 'Published') { updates.push('published_at=NOW()') }

      if (updates.length === 0) return res.status(400).json({ error: 'Nothing to update' })
      params.push(id)

      await db().query(`UPDATE social_posts SET ${updates.join(', ')} WHERE id=?`, params)
      logActivity(auth(), { userId: req.user?.id, action: 'social_post_updated', entityType: 'social_post', entityId: id, message: `Social post #${id} updated` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/social/posts/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      await db().query('DELETE FROM social_posts WHERE id=?', [id])
      logActivity(auth(), { userId: req.user?.id, action: 'social_post_deleted', entityType: 'social_post', entityId: id, message: `Social post #${id} deleted` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Mark a post published (the Posts list "Publish" button calls this).
  r.post('/social/posts/:id/publish', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      await db().query("UPDATE social_posts SET status = 'Published', published_at = NOW() WHERE id = ?", [id])
      logActivity(auth(), { userId: req.user?.id, action: 'social_post_published', entityType: 'social_post', entityId: id, message: `Social post #${id} published` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Manual engagement metrics for a post (likes/shares/comments/impressions).
  // These are hand-entered — the portal does not pull live metrics from the
  // platforms (that would need per-network API integrations).
  r.put('/social/posts/:id/engagement', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const eng = {
      likes: vInt(req.body.likes, 0),
      shares: vInt(req.body.shares, 0),
      comments: vInt(req.body.comments, 0),
      impressions: vInt(req.body.impressions, 0),
    }
    try {
      await db().query('UPDATE social_posts SET engagement_data = ? WHERE id = ?', [JSON.stringify(eng), id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── Templates (reusable post scaffolds) ───────────────────────────────────────

  r.get('/social/templates', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const where = site_id ? 'WHERE site_id = ? OR site_id IS NULL' : ''
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT * FROM social_templates ${where} ORDER BY category ASC, name ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  r.post('/social/templates', requireAuth, async (req, res) => {
    const name = vStr(req.body.name, 255, true)
    const body = vStr(req.body.body, 5000)
    const hashtags = vStr(req.body.hashtags, 500)
    const category = vStr(req.body.category, 100)
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    if (!name) return res.status(400).json({ error: 'Template name required' })
    try {
      const [result] = await db().query(
        'INSERT INTO social_templates (site_id, name, body, hashtags, category, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [site_id, name, body || null, hashtags || null, category || null, req.user?.name || null]
      )
      logActivity(auth(), { siteId: site_id, userId: req.user?.id, action: 'social_template_created', entityType: 'social_template', entityId: result.insertId, message: `Social template "${name}" created` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/social/templates/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const name = vStr(req.body.name, 255, true)
    const body = vStr(req.body.body, 5000)
    const hashtags = vStr(req.body.hashtags, 500)
    const category = vStr(req.body.category, 100)
    if (!name) return res.status(400).json({ error: 'Template name required' })
    try {
      await db().query(
        'UPDATE social_templates SET name = ?, body = ?, hashtags = ?, category = ? WHERE id = ?',
        [name, body || null, hashtags || null, category || null, id]
      )
      logActivity(auth(), { userId: req.user?.id, action: 'social_template_updated', entityType: 'social_template', entityId: id, message: `Social template "${name}" updated` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/social/templates/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      await db().query('DELETE FROM social_templates WHERE id = ?', [id])
      logActivity(auth(), { userId: req.user?.id, action: 'social_template_deleted', entityType: 'social_template', entityId: id, message: `Social template #${id} deleted` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── Analytics ────────────────────────────────────────────────────────────────

  r.get('/social/analytics', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const siteFilter = site_id ? 'AND site_id = ?' : ''
      const params = site_id ? [site_id] : []

      const pSiteFilter = siteFilter.replace('site_id', 'p.site_id')

      // Accounts (array — the UI counts active ones itself)
      const [accounts] = await db().query(`SELECT id, platform, handle, is_active, site_id FROM social_accounts WHERE 1=1 ${siteFilter}`, params)

      // Post stats by status
      const [postStats] = await db().query(
        `SELECT status, COUNT(*) as count FROM social_posts WHERE 1=1 ${siteFilter} GROUP BY status`, params
      )
      const posts = { draft: 0, scheduled: 0, published: 0, failed: 0, total: 0 }
      postStats.forEach(s => {
        const key = String(s.status || '').toLowerCase()
        if (key in posts) posts[key] = s.count
        posts.total += s.count
      })

      // Posts by platform (posts + published; null-account -> Unassigned)
      const [byPlatform] = await db().query(
        `SELECT COALESCE(a.platform, 'Unassigned') AS platform, COUNT(p.id) AS posts, SUM(p.status = 'Published') AS published
         FROM social_posts p LEFT JOIN social_accounts a ON p.account_id = a.id WHERE 1=1 ${pSiteFilter}
         GROUP BY COALESCE(a.platform, 'Unassigned')`, params
      )

      // Posts by month (last 6 months): total + published
      const [byMonth] = await db().query(
        `SELECT DATE_FORMAT(COALESCE(published_at, scheduled_at, created_at), '%Y-%m') AS month, COUNT(*) AS posts, SUM(status = 'Published') AS published
         FROM social_posts WHERE 1=1 ${siteFilter} GROUP BY month ORDER BY month DESC LIMIT 6`, params
      )

      // Top posts (most recent published) incl. account icon + engagement
      const [topPosts] = await db().query(
        `SELECT p.*, a.platform, a.handle, a.icon FROM social_posts p LEFT JOIN social_accounts a ON p.account_id = a.id WHERE p.status = 'Published' ${pSiteFilter} ORDER BY p.published_at DESC LIMIT 5`, params
      )

      res.json({
        accounts,
        posts,
        byPlatform: byPlatform.map(b => ({ platform: b.platform, posts: Number(b.posts), published: Number(b.published) })),
        byMonth: byMonth.map(m => ({ month: m.month, posts: Number(m.posts), published: Number(m.published) })),
        topPosts,
      })
    } catch (err) { sendError(res, err) }
  })

  return r
}
