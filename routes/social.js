import { Router } from 'express'
import { requireAuth, requireAdmin, sendError } from './_helpers.js'

export default function socialRoutes(pools) {
  const r = Router()
  const db = () => pools['tex7275_Social']

  // ── Accounts ─────────────────────────────────────────────────────────────────

  r.get('/social/accounts', requireAuth, async (req, res) => {
    try {
      const { site_id } = req.query
      const where = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT * FROM social_accounts ${where} ORDER BY display_order ASC, platform ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  r.post('/social/accounts', requireAdmin, async (req, res) => {
    const { platform, handle, profile_url, icon, is_active, display_order, site_id } = req.body
    if (!platform || !handle || !profile_url) return res.status(400).json({ error: 'Platform, handle, and profile_url required' })
    try {
      const [result] = await db().query(
        'INSERT INTO social_accounts (platform, handle, profile_url, icon, is_active, display_order, site_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [platform, handle, profile_url, icon || '', is_active !== false ? 1 : 0, display_order || 0, site_id || null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/social/accounts/:id', requireAdmin, async (req, res) => {
    const { platform, handle, profile_url, icon, is_active, display_order, site_id } = req.body
    try {
      await db().query(
        'UPDATE social_accounts SET platform=?, handle=?, profile_url=?, icon=?, is_active=?, display_order=?, site_id=? WHERE id=?',
        [platform, handle, profile_url, icon || '', is_active ? 1 : 0, display_order || 0, site_id || null, req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/social/accounts/:id', requireAdmin, async (req, res) => {
    try {
      await db().query('DELETE FROM social_accounts WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Public: footer links (active accounts for a site)
  r.get('/social/footer-links', async (req, res) => {
    try {
      const { site_id } = req.query
      const where = site_id ? 'WHERE is_active = 1 AND site_id = ?' : 'WHERE is_active = 1'
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT platform, handle, profile_url, icon FROM social_accounts ${where} ORDER BY display_order ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // ── Posts ────────────────────────────────────────────────────────────────────

  r.get('/social/posts', requireAuth, async (req, res) => {
    try {
      const { site_id, status, account_id, page = 1, perpage = 50 } = req.query
      const where = []; const params = []
      if (site_id) { where.push('p.site_id = ?'); params.push(site_id) }
      if (status) { where.push('p.status = ?'); params.push(status) }
      if (account_id) { where.push('p.account_id = ?'); params.push(account_id) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const offset = (page - 1) * perpage

      const [rows] = await db().query(
        `SELECT p.*, a.platform, a.handle FROM social_posts p LEFT JOIN social_accounts a ON p.account_id = a.id ${whereSql} ORDER BY COALESCE(p.scheduled_at, p.created_at) DESC LIMIT ? OFFSET ?`,
        [...params, parseInt(perpage), parseInt(offset)]
      )
      const [[{ total }]] = await db().query(`SELECT COUNT(*) as total FROM social_posts p ${whereSql}`, params)
      res.json({ rows, total, page: parseInt(page), perpage: parseInt(perpage) })
    } catch (err) { sendError(res, err) }
  })

  r.post('/social/posts', requireAuth, async (req, res) => {
    const { account_id, title, body, media_urls, hashtags, status, scheduled_at, site_id, created_by } = req.body
    if (!body) return res.status(400).json({ error: 'Post body required' })
    try {
      const [result] = await db().query(
        `INSERT INTO social_posts (account_id, title, body, media_urls, hashtags, status, scheduled_at, site_id, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [account_id || null, title || null, body, media_urls ? JSON.stringify(media_urls) : null, hashtags || null, status || 'Draft', scheduled_at || null, site_id || null, created_by || null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/social/posts/:id', requireAuth, async (req, res) => {
    const { account_id, title, body, media_urls, hashtags, status, scheduled_at } = req.body
    try {
      const updates = []
      const params = []
      if (account_id !== undefined) { updates.push('account_id=?'); params.push(account_id) }
      if (title !== undefined) { updates.push('title=?'); params.push(title) }
      if (body !== undefined) { updates.push('body=?'); params.push(body) }
      if (media_urls !== undefined) { updates.push('media_urls=?'); params.push(JSON.stringify(media_urls)) }
      if (hashtags !== undefined) { updates.push('hashtags=?'); params.push(hashtags) }
      if (status !== undefined) { updates.push('status=?'); params.push(status) }
      if (scheduled_at !== undefined) { updates.push('scheduled_at=?'); params.push(scheduled_at) }
      if (status === 'Published') { updates.push('published_at=NOW()') }

      if (updates.length === 0) return res.status(400).json({ error: 'Nothing to update' })
      params.push(req.params.id)

      await db().query(`UPDATE social_posts SET ${updates.join(', ')} WHERE id=?`, params)
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/social/posts/:id', requireAuth, async (req, res) => {
    try {
      await db().query('DELETE FROM social_posts WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── Analytics ────────────────────────────────────────────────────────────────

  r.get('/social/analytics', requireAuth, async (req, res) => {
    try {
      const { site_id } = req.query
      const siteFilter = site_id ? 'AND site_id = ?' : ''
      const params = site_id ? [site_id] : []

      // Account count
      const [[{ accountCount }]] = await db().query(`SELECT COUNT(*) as accountCount FROM social_accounts WHERE 1=1 ${siteFilter}`, params)

      // Post stats
      const [postStats] = await db().query(
        `SELECT status, COUNT(*) as count FROM social_posts WHERE 1=1 ${siteFilter} GROUP BY status`, params
      )
      const posts = { draft: 0, scheduled: 0, published: 0, failed: 0, total: 0 }
      postStats.forEach(s => { posts[s.status.toLowerCase()] = s.count; posts.total += s.count })

      // Posts by platform
      const [byPlatform] = await db().query(
        `SELECT a.platform, COUNT(p.id) as count FROM social_posts p JOIN social_accounts a ON p.account_id = a.id WHERE 1=1 ${siteFilter.replace('site_id', 'p.site_id')} GROUP BY a.platform`, params
      )

      // Posts by month (last 6 months)
      const [byMonth] = await db().query(
        `SELECT DATE_FORMAT(COALESCE(published_at, scheduled_at, created_at), '%Y-%m') as month, COUNT(*) as count FROM social_posts WHERE 1=1 ${siteFilter} GROUP BY month ORDER BY month DESC LIMIT 6`, params
      )

      // Top posts (most recent published)
      const [topPosts] = await db().query(
        `SELECT p.*, a.platform, a.handle FROM social_posts p LEFT JOIN social_accounts a ON p.account_id = a.id WHERE p.status = 'Published' ${siteFilter.replace('site_id', 'p.site_id')} ORDER BY p.published_at DESC LIMIT 5`, params
      )

      res.json({ accounts: accountCount, posts, byPlatform, byMonth, topPosts })
    } catch (err) { sendError(res, err) }
  })

  return r
}
