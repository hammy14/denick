import { Router } from 'express'
import { vStr, vInt, vEnum, requireAuth, requireEditor, sendError } from './_helpers.js'
import { logActivity } from './activity.js'
import { ensureFeedsTable, runNewsFetch } from './newsRss.js'
import { writeFile, mkdir } from 'fs/promises'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import crypto from 'crypto'

const UPLOAD_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'uploads', 'affiliates')
const IMAGE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

// Manufacturer news table (site-scoped). status: draft -> pending (RSS queue) ->
// published (shown on the site) / dismissed. Idempotent create.
async function ensureNewsTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS news (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL DEFAULT 1,
    title VARCHAR(500) NOT NULL,
    summary TEXT,
    url VARCHAR(1000),
    source VARCHAR(255),
    image_url VARCHAR(1000),
    published_at DATETIME,
    status ENUM('draft','pending','published','dismissed') NOT NULL DEFAULT 'published',
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_news_site_status (site_id, status),
    INDEX idx_news_url (url(191))
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  // RSS titles can contain emoji / non-Latin text, so ensure the table (which may
  // pre-exist with the DB default charset) accepts full Unicode. Idempotent.
  await pool.query('ALTER TABLE news CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci').catch(() => {})
}

// Site-scoped affiliate cards (Denick is the source of truth). Supports a real
// image (image_url) in addition to the legacy emoji icon. Idempotent create.
async function ensureAffiliateTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS affiliate_cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL DEFAULT 1,
    page VARCHAR(50) DEFAULT 'home',
    icon VARCHAR(20) DEFAULT '',
    image_url VARCHAR(1000) DEFAULT '',
    title VARCHAR(255) NOT NULL,
    description TEXT,
    cta VARCHAR(100) DEFAULT '',
    href TEXT NOT NULL,
    tag VARCHAR(50) DEFAULT '',
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_aff_site_active (site_id, is_active)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
}

// Per-site affiliate tracking IDs (Amazon tag / eBay campid / TCGplayer Impact
// URL, etc.). Denick is the single source of truth; sites read these via the
// public content endpoint and build their affiliate links from them. One row
// per (site_id, network). Idempotent create.
async function ensureAffiliateSettingsTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS affiliate_settings (
    site_id INT NOT NULL,
    network VARCHAR(30) NOT NULL,
    value VARCHAR(1000) DEFAULT '',
    updated_by VARCHAR(100),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (site_id, network)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
}

// Site-scoped blog/SEO articles (Denick is the source of truth; sites render
// them server-side for crawlable HTML). Body stored as Markdown. Idempotent.
async function ensureArticlesTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS articles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL DEFAULT 1,
    slug VARCHAR(200) NOT NULL,
    title VARCHAR(300) NOT NULL,
    excerpt VARCHAR(500) DEFAULT '',
    body_md MEDIUMTEXT,
    cover_image VARCHAR(1000) DEFAULT '',
    author VARCHAR(100) DEFAULT '',
    tags VARCHAR(300) DEFAULT '',
    status ENUM('draft','published') NOT NULL DEFAULT 'draft',
    published_at DATETIME NULL,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uniq_site_slug (site_id, slug),
    INDEX idx_articles_site_status (site_id, status)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
}

export default function contentManagementRoutes(pools) {
  const r = Router()
  const content = () => pools['tex7275_Content']

  ensureNewsTable(pools['tex7275_Content']).catch(() => {})
  ensureAffiliateTable(pools['tex7275_Content']).catch(() => {})
  ensureAffiliateSettingsTable(pools['tex7275_Content']).catch(() => {})
  ensureArticlesTable(pools['tex7275_Content']).catch(() => {})

  // ============================================================================
  // PUBLIC READ API (no auth) - consumed cross-origin by the sites (e.g. CardSparky)
  // ============================================================================
  // Returns only active, non-deleted, in-window content for one site.
  // Public-safe fields only (no created_by / updated_by / audit / soft-delete internals).
  // News & affiliate are added by their own tasks; this task covers announcements + tips.
  r.get('/content/public/:siteId', async (req, res) => {
    try {
      const siteId = parseInt(req.params.siteId, 10)
      if (!Number.isInteger(siteId) || siteId < 1) {
        return res.status(400).json({ error: 'Valid numeric siteId required' })
      }

      // Public, non-credentialed data: allow any origin and cache briefly.
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Cache-Control', 'public, max-age=60')

      // Announcements: not deleted, not archived, and within any scheduling window.
      const [announcements] = await content().query(
        `SELECT id, site_id, title, body, priority, is_pinned, pin_duration,
                target_audience, rich_text, start_date, end_date, created_at
           FROM announcements
          WHERE site_id = ?
            AND deleted_at IS NULL
            AND status <> 'archived'
            AND (start_date IS NULL OR start_date <= NOW())
            AND (end_date IS NULL OR end_date >= NOW())
          ORDER BY is_pinned DESC, created_at DESC`,
        [siteId]
      )

      // Tips: not deleted (no scheduling on tips). Featured first.
      const [tips] = await content().query(
        `SELECT id, site_id, title, body, category, difficulty, emoji, is_featured, related_url
           FROM tips
          WHERE site_id = ?
            AND deleted_at IS NULL
          ORDER BY is_featured DESC, created_at DESC`,
        [siteId]
      )

      // News: only published, non-deleted items, newest first (capped).
      const [news] = await content().query(
        `SELECT id, site_id, title, summary, url, source, image_url, published_at
           FROM news
          WHERE site_id = ?
            AND deleted_at IS NULL
            AND status = 'published'
          ORDER BY COALESCE(published_at, created_at) DESC
          LIMIT 30`,
        [siteId]
      )

      // Affiliate cards: active, non-deleted, by sort order.
      const [affiliates] = await content().query(
        `SELECT id, site_id, page, icon, image_url, title, description, cta, href, tag
           FROM affiliate_cards
          WHERE site_id = ?
            AND deleted_at IS NULL
            AND is_active = 1
          ORDER BY sort_order ASC, id ASC`,
        [siteId]
      )

      // Affiliate tracking IDs for this site, as a flat { network: value } map
      // (only non-empty values). Sites build their affiliate links from these.
      const [affSettingsRows] = await content().query(
        `SELECT network, value FROM affiliate_settings WHERE site_id = ? AND value <> ''`,
        [siteId]
      )
      const affiliate_settings = {}
      for (const row of affSettingsRows) affiliate_settings[row.network] = row.value

      res.json({ siteId, announcements, tips, news, affiliates, affiliate_settings })
    } catch (err) {
      sendError(res, err)
    }
  })

  // PUBLIC: list published articles for a site (newest first). No bodies.
  r.get('/content/public/:siteId/articles', async (req, res) => {
    try {
      const siteId = parseInt(req.params.siteId, 10)
      if (!Number.isInteger(siteId) || siteId < 1) return res.status(400).json({ error: 'Valid numeric siteId required' })
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Cache-Control', 'public, max-age=60')
      const [rows] = await content().query(
        `SELECT slug, title, excerpt, cover_image, author, tags, published_at
           FROM articles
          WHERE site_id = ? AND deleted_at IS NULL AND status = 'published'
          ORDER BY COALESCE(published_at, created_at) DESC
          LIMIT 200`,
        [siteId]
      )
      res.json({ siteId, articles: rows })
    } catch (err) {
      sendError(res, err)
    }
  })

  // PUBLIC: single published article (with Markdown body) by slug.
  r.get('/content/public/:siteId/articles/:slug', async (req, res) => {
    try {
      const siteId = parseInt(req.params.siteId, 10)
      if (!Number.isInteger(siteId) || siteId < 1) return res.status(400).json({ error: 'Valid numeric siteId required' })
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Cache-Control', 'public, max-age=60')
      const [rows] = await content().query(
        `SELECT slug, title, excerpt, body_md, cover_image, author, tags, published_at, updated_at
           FROM articles
          WHERE site_id = ? AND slug = ? AND deleted_at IS NULL AND status = 'published'
          LIMIT 1`,
        [siteId, req.params.slug]
      )
      if (!rows.length) return res.status(404).json({ error: 'Article not found' })
      res.json({ article: rows[0] })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ============================================================================
  // ANNOUNCEMENTS
  // ============================================================================

  // GET all announcements with filters
  r.get('/announcements', requireAuth, async (req, res) => {
    try {
      const { search, priority, audience, status, includeDeleted, siteId } = req.query
      const where = []
      const params = []

      if (!includeDeleted) {
        where.push('deleted_at IS NULL')
      }
      if (siteId) {
        where.push('site_id = ?')
        params.push(siteId)
      }
      if (status) {
        where.push('status = ?')
        params.push(status)
      }
      if (priority) {
        where.push('priority = ?')
        params.push(priority)
      }
      if (audience) {
        where.push('target_audience = ?')
        params.push(audience)
      }
      if (search) {
        where.push('(title LIKE ? OR body LIKE ?)')
        params.push(`%${search}%`, `%${search}%`)
      }

      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const [rows] = await content().query(
        `SELECT * FROM announcements ${whereSql} ORDER BY created_at DESC`,
        params
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  // GET single announcement
  r.get('/announcements/:id', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT * FROM announcements WHERE id = ?', [req.params.id])
      if (!rows.length) return res.status(404).json({ error: 'Announcement not found' })
      res.json(rows[0])
    } catch (err) {
      sendError(res, err)
    }
  })

  // CREATE announcement
  r.post('/announcements', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      const title = vStr(req.body.title, 255, true)
      const body = vStr(req.body.body, 5000, true)
      const priority = vEnum(req.body.priority, ['Low', 'Normal', 'High', 'Critical']) ?? 'Normal'
      const isPinned = req.body.isPinned === true
      const pinDuration = vInt(req.body.pinDuration, 1, 720)
      const targetAudience = vStr(req.body.targetAudience, 100) ?? 'All'
      const richText = req.body.richText === true
      const startDate = req.body.startDate ? new Date(req.body.startDate) : null
      const endDate = req.body.endDate ? new Date(req.body.endDate) : null
      const createdBy = vStr(req.body.createdBy || req.user?.name, 100)

      if (!title || !body) {
        return res.status(400).json({ error: 'Title and body are required' })
      }

      const [result] = await content().query(
        `INSERT INTO announcements (site_id, title, body, priority, is_pinned, pin_duration, target_audience, rich_text, start_date, end_date, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [siteId, title, body, priority, isPinned, pinDuration, targetAudience, richText, startDate, endDate, createdBy]
      )

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'announcement_created', entityType: 'announcement', entityId: result.insertId, message: `Announcement "${title}" created` })

      res.json({ ok: true, id: result.insertId })
    } catch (err) {
      sendError(res, err)
    }
  })

  // UPDATE announcement
  r.put('/announcements/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const title = vStr(req.body.title, 255)
      const body = vStr(req.body.body, 5000)
      const priority = vEnum(req.body.priority, ['Low', 'Normal', 'High', 'Critical'])
      const isPinned = req.body.isPinned !== undefined ? req.body.isPinned === true : undefined
      const pinDuration = req.body.pinDuration !== undefined ? vInt(req.body.pinDuration, 1, 720) : undefined
      const targetAudience = vStr(req.body.targetAudience, 100)
      const richText = req.body.richText !== undefined ? req.body.richText === true : undefined
      const startDate = req.body.startDate ? new Date(req.body.startDate) : undefined
      const endDate = req.body.endDate ? new Date(req.body.endDate) : undefined
      const updatedBy = vStr(req.body.updatedBy || req.user?.name, 100)

      const updates = []
      const params = []

      if (title) { updates.push('title = ?'); params.push(title) }
      if (body) { updates.push('body = ?'); params.push(body) }
      if (priority) { updates.push('priority = ?'); params.push(priority) }
      if (isPinned !== undefined) { updates.push('is_pinned = ?'); params.push(isPinned) }
      if (pinDuration !== undefined) { updates.push('pin_duration = ?'); params.push(pinDuration) }
      if (targetAudience) { updates.push('target_audience = ?'); params.push(targetAudience) }
      if (richText !== undefined) { updates.push('rich_text = ?'); params.push(richText) }
      if (startDate !== undefined) { updates.push('start_date = ?'); params.push(startDate) }
      if (endDate !== undefined) { updates.push('end_date = ?'); params.push(endDate) }

      updates.push('updated_by = ?')
      params.push(updatedBy)
      params.push(id)

      const [result] = await content().query(
        `UPDATE announcements SET ${updates.join(', ')} WHERE id = ?`,
        params
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Announcement not found' })
      }

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'announcement_updated', entityType: 'announcement', entityId: id, message: `Announcement #${id} updated` })

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // DELETE announcement (soft delete)
  r.delete('/announcements/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query(
        'UPDATE announcements SET deleted_at = NOW() WHERE id = ?',
        [id]
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Announcement not found' })
      }

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'announcement_deleted', entityType: 'announcement', entityId: id, message: `Announcement #${id} deleted` })

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // RESTORE announcement
  r.post('/announcements/:id/restore', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query(
        'UPDATE announcements SET deleted_at = NULL WHERE id = ?',
        [id]
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Announcement not found' })
      }

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'announcement_restored', entityType: 'announcement', entityId: id, message: `Announcement #${id} restored` })

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ============================================================================
  // TIPS
  // ============================================================================

  // GET all tips with filters
  r.get('/tips', requireAuth, async (req, res) => {
    try {
      const { search, category, difficulty, featured, includeDeleted, siteId } = req.query
      const where = []
      const params = []

      if (!includeDeleted) {
        where.push('deleted_at IS NULL')
      }
      if (siteId) {
        where.push('site_id = ?')
        params.push(siteId)
      }
      if (category) {
        where.push('category = ?')
        params.push(category)
      }
      if (difficulty) {
        where.push('difficulty = ?')
        params.push(difficulty)
      }
      if (featured === 'true') {
        where.push('is_featured = TRUE')
      }
      if (search) {
        where.push('(title LIKE ? OR body LIKE ?)')
        params.push(`%${search}%`, `%${search}%`)
      }

      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const [rows] = await content().query(
        `SELECT * FROM tips ${whereSql} ORDER BY created_at DESC`,
        params
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  // GET single tip
  r.get('/tips/:id', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT * FROM tips WHERE id = ?', [req.params.id])
      if (!rows.length) return res.status(404).json({ error: 'Tip not found' })
      res.json(rows[0])
    } catch (err) {
      sendError(res, err)
    }
  })

  // CREATE tip
  r.post('/tips', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      const title = vStr(req.body.title, 255, true)
      const body = vStr(req.body.body, 5000, true)
      const category = vStr(req.body.category, 100) ?? 'General'
      const difficulty = vEnum(req.body.difficulty, ['Beginner', 'Intermediate', 'Advanced']) ?? 'Beginner'
      const emoji = vStr(req.body.emoji, 10) ?? '💡'
      const isFeatured = req.body.isFeatured === true
      const relatedUrl = vStr(req.body.relatedUrl, 500)
      const createdBy = vStr(req.body.createdBy || req.user?.name, 100)

      if (!title || !body) {
        return res.status(400).json({ error: 'Title and body are required' })
      }

      const [result] = await content().query(
        `INSERT INTO tips (site_id, title, body, category, difficulty, emoji, is_featured, related_url, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [siteId, title, body, category, difficulty, emoji, isFeatured, relatedUrl, createdBy]
      )

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'tip_created', entityType: 'tip', entityId: result.insertId, message: `Tip "${title}" created` })

      res.json({ ok: true, id: result.insertId })
    } catch (err) {
      sendError(res, err)
    }
  })

  // UPDATE tip
  r.put('/tips/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const title = vStr(req.body.title, 255)
      const body = vStr(req.body.body, 5000)
      const category = vStr(req.body.category, 100)
      const difficulty = vEnum(req.body.difficulty, ['Beginner', 'Intermediate', 'Advanced'])
      const emoji = vStr(req.body.emoji, 10)
      const isFeatured = req.body.isFeatured !== undefined ? req.body.isFeatured === true : undefined
      const relatedUrl = vStr(req.body.relatedUrl, 500)
      const updatedBy = vStr(req.body.updatedBy || req.user?.name, 100)

      const updates = []
      const params = []

      if (title) { updates.push('title = ?'); params.push(title) }
      if (body) { updates.push('body = ?'); params.push(body) }
      if (category) { updates.push('category = ?'); params.push(category) }
      if (difficulty) { updates.push('difficulty = ?'); params.push(difficulty) }
      if (emoji) { updates.push('emoji = ?'); params.push(emoji) }
      if (isFeatured !== undefined) { updates.push('is_featured = ?'); params.push(isFeatured) }
      if (relatedUrl) { updates.push('related_url = ?'); params.push(relatedUrl) }

      updates.push('updated_by = ?')
      params.push(updatedBy)
      params.push(id)

      const [result] = await content().query(
        `UPDATE tips SET ${updates.join(', ')} WHERE id = ?`,
        params
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Tip not found' })
      }

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'tip_updated', entityType: 'tip', entityId: id, message: `Tip #${id} updated` })

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // DELETE tip (soft delete)
  r.delete('/tips/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query(
        'UPDATE tips SET deleted_at = NOW() WHERE id = ?',
        [id]
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Tip not found' })
      }

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'tip_deleted', entityType: 'tip', entityId: id, message: `Tip #${id} deleted` })

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // RESTORE tip
  r.post('/tips/:id/restore', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query(
        'UPDATE tips SET deleted_at = NULL WHERE id = ?',
        [id]
      )

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Tip not found' })
      }

      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'tip_restored', entityType: 'tip', entityId: id, message: `Tip #${id} restored` })

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ============================================================================
  // MANUFACTURER NEWS
  // ============================================================================
  const NEWS_STATUSES = ['draft', 'pending', 'published', 'dismissed']

  // GET all news with filters
  r.get('/news', requireAuth, async (req, res) => {
    try {
      const { search, status, source, includeDeleted, siteId } = req.query
      const where = []
      const params = []
      if (!includeDeleted) where.push('deleted_at IS NULL')
      if (siteId) { where.push('site_id = ?'); params.push(siteId) }
      if (status) { where.push('status = ?'); params.push(status) }
      if (source) { where.push('source = ?'); params.push(source) }
      if (search) { where.push('(title LIKE ? OR summary LIKE ?)'); params.push(`%${search}%`, `%${search}%`) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const [rows] = await content().query(
        `SELECT * FROM news ${whereSql} ORDER BY COALESCE(published_at, created_at) DESC`,
        params
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  // ── Manufacturer RSS feeds (source config for the hybrid pipeline) ──────────
  // NOTE: these fixed paths MUST be declared before '/news/:id' so "feeds"/"fetch"
  // are not captured by the :id param.
  ensureFeedsTable(pools['tex7275_Content']).catch(() => {})

  // LIST feeds
  r.get('/news/feeds', requireAuth, async (req, res) => {
    try {
      const { siteId } = req.query
      const [rows] = await content().query(
        `SELECT * FROM manufacturer_feeds ${siteId ? 'WHERE site_id = ?' : ''} ORDER BY name ASC`,
        siteId ? [siteId] : []
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  // CREATE feed
  r.post('/news/feeds', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      const name = vStr(req.body.name, 255, true)
      const rssUrl = vStr(req.body.rss_url || req.body.rssUrl, 1000, true)
      const enabled = req.body.enabled === false ? 0 : 1
      if (!name || !rssUrl) return res.status(400).json({ error: 'name and rss_url are required' })
      const [result] = await content().query(
        'INSERT INTO manufacturer_feeds (site_id, name, rss_url, enabled) VALUES (?, ?, ?, ?)',
        [siteId, name, rssUrl, enabled]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) {
      sendError(res, err)
    }
  })

  // UPDATE feed (rename / change url / toggle enabled)
  r.put('/news/feeds/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const name = vStr(req.body.name, 255)
      const rssUrl = vStr(req.body.rss_url || req.body.rssUrl, 1000)
      const updates = []
      const params = []
      if (name) { updates.push('name = ?'); params.push(name) }
      if (rssUrl) { updates.push('rss_url = ?'); params.push(rssUrl) }
      if (req.body.enabled !== undefined) { updates.push('enabled = ?'); params.push(req.body.enabled ? 1 : 0) }
      if (!updates.length) return res.status(400).json({ error: 'No fields to update' })
      params.push(id)
      const [result] = await content().query(`UPDATE manufacturer_feeds SET ${updates.join(', ')} WHERE id = ?`, params)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Feed not found' })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // DELETE feed
  r.delete('/news/feeds/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query('DELETE FROM manufacturer_feeds WHERE id = ?', [id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Feed not found' })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // TRIGGER a fetch cycle: pull enabled feeds into the pending review queue.
  r.post('/news/fetch', requireEditor, async (req, res) => {
    try {
      const siteId = req.body.site_id ? vInt(req.body.site_id, 1) : null
      const summary = await runNewsFetch(pools, { siteId })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'news_fetch', entityType: 'news', entityId: 0, message: `News fetch: ${summary.inserted} new, ${summary.skipped} skipped` })
      res.json({ ok: true, ...summary })
    } catch (err) {
      sendError(res, err)
    }
  })

  // GET single news item
  r.get('/news/:id', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT * FROM news WHERE id = ?', [req.params.id])
      if (!rows.length) return res.status(404).json({ error: 'News item not found' })
      res.json(rows[0])
    } catch (err) {
      sendError(res, err)
    }
  })

  // CREATE news item
  r.post('/news', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      const title = vStr(req.body.title, 500, true)
      const summary = vStr(req.body.summary, 5000)
      const url = vStr(req.body.url, 1000)
      const source = vStr(req.body.source, 255)
      const imageUrl = vStr(req.body.image_url || req.body.imageUrl, 1000)
      const status = vEnum(req.body.status, NEWS_STATUSES) ?? 'published'
      const createdBy = vStr(req.body.createdBy || req.user?.name, 100)
      if (!title) return res.status(400).json({ error: 'Title is required' })
      // publish time defaults to now when published and not supplied
      const publishedAt = req.body.published_at || req.body.publishedAt ||
        (status === 'published' ? new Date() : null)
      const [result] = await content().query(
        `INSERT INTO news (site_id, title, summary, url, source, image_url, published_at, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [siteId, title, summary, url, source, imageUrl, publishedAt, status, createdBy]
      )
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'news_created', entityType: 'news', entityId: result.insertId, message: `News "${title}" created` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) {
      sendError(res, err)
    }
  })

  // UPDATE news item
  r.put('/news/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const title = vStr(req.body.title, 500)
      const summary = vStr(req.body.summary, 5000)
      const url = vStr(req.body.url, 1000)
      const source = vStr(req.body.source, 255)
      const imageUrl = vStr(req.body.image_url || req.body.imageUrl, 1000)
      const status = vEnum(req.body.status, NEWS_STATUSES)
      const updatedBy = vStr(req.body.updatedBy || req.user?.name, 100)
      const updates = []
      const params = []
      if (title) { updates.push('title = ?'); params.push(title) }
      if (summary !== undefined) { updates.push('summary = ?'); params.push(summary) }
      if (url !== undefined) { updates.push('url = ?'); params.push(url) }
      if (source !== undefined) { updates.push('source = ?'); params.push(source) }
      if (imageUrl !== undefined) { updates.push('image_url = ?'); params.push(imageUrl) }
      if (req.body.published_at !== undefined || req.body.publishedAt !== undefined) {
        updates.push('published_at = ?'); params.push(req.body.published_at || req.body.publishedAt || null)
      }
      if (status) {
        updates.push('status = ?'); params.push(status)
        // stamp publish time when moving to published without an explicit date
        if (status === 'published' && req.body.published_at === undefined && req.body.publishedAt === undefined) {
          updates.push('published_at = COALESCE(published_at, NOW())')
        }
      }
      if (!updates.length) return res.status(400).json({ error: 'No fields to update' })
      updates.push('updated_by = ?'); params.push(updatedBy)
      params.push(id)
      const [result] = await content().query(`UPDATE news SET ${updates.join(', ')} WHERE id = ?`, params)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'News item not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'news_updated', entityType: 'news', entityId: id, message: `News #${id} updated` })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // DELETE news item (soft delete)
  r.delete('/news/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query('UPDATE news SET deleted_at = NOW() WHERE id = ?', [id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'News item not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'news_deleted', entityType: 'news', entityId: id, message: `News #${id} deleted` })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // RESTORE news item
  r.post('/news/:id/restore', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query('UPDATE news SET deleted_at = NULL WHERE id = ?', [id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'News item not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'news_restored', entityType: 'news', entityId: id, message: `News #${id} restored` })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ============================================================================
  // AFFILIATE CARDS
  // ============================================================================

  // AFFILIATE SETTINGS (per-site tracking IDs)
  // LIST settings for a site -> { amazon, ebay, tcgplayer, ... }
  r.get('/affiliate-settings', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.site_id ?? req.query.siteId, 1)
      const [rows] = await content().query(
        'SELECT network, value, updated_at FROM affiliate_settings WHERE site_id = ? ORDER BY network',
        [siteId]
      )
      const settings = {}
      for (const row of rows) settings[row.network] = row.value
      res.json({ site_id: siteId, settings, rows })
    } catch (err) {
      sendError(res, err)
    }
  })
  // UPSERT settings for a site. Body: { site_id, settings: { network: value } }.
  r.put('/affiliate-settings', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id ?? req.body.siteId, 1)
      const settings = req.body.settings
      if (!siteId || !settings || typeof settings !== 'object') {
        return res.status(400).json({ error: 'site_id and settings object are required' })
      }
      const updatedBy = vStr(req.user?.name, 100) ?? null
      const entries = Object.entries(settings)
      for (const [network, raw] of entries) {
        const net = vStr(network, 30)
        if (!net) continue
        const value = vStr(String(raw ?? ''), 1000) ?? ''
        await content().query(
          `INSERT INTO affiliate_settings (site_id, network, value, updated_by)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE value = VALUES(value), updated_by = VALUES(updated_by)`,
          [siteId, net, value, updatedBy]
        )
      }
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'affiliate_settings_updated', entityType: 'affiliate_settings', entityId: siteId, message: `Affiliate settings for site ${siteId} updated (${entries.map(([k]) => k).join(', ')})` })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ARTICLES (blog / SEO) — admin CRUD
  const slugify = (s) => String(s || '').toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 200)
  // LIST (incl. drafts) for a site
  r.get('/articles', requireAuth, async (req, res) => {
    try {
      const sid = req.query.site_id || req.query.siteId
      const where = ['deleted_at IS NULL']
      const params = []
      if (sid) { where.push('site_id = ?'); params.push(sid) }
      const [rows] = await content().query(
        `SELECT id, site_id, slug, title, excerpt, cover_image, author, tags, status, published_at, updated_at
           FROM articles WHERE ${where.join(' AND ')} ORDER BY updated_at DESC`, params
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })
  // GET one (for the editor)
  r.get('/articles/:id', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT * FROM articles WHERE id = ? AND deleted_at IS NULL', [req.params.id])
      if (!rows.length) return res.status(404).json({ error: 'Article not found' })
      res.json(rows[0])
    } catch (err) { sendError(res, err) }
  })
  // CREATE
  r.post('/articles', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      const title = vStr(req.body.title, 300, true)
      if (!title) return res.status(400).json({ error: 'Title is required' })
      const slug = (vStr(req.body.slug, 200) || slugify(title))
      const status = vEnum(req.body.status, ['draft', 'published']) ?? 'draft'
      const publishedAt = status === 'published' ? (req.body.published_at || new Date()) : null
      const createdBy = vStr(req.body.createdBy || req.user?.name, 100)
      const [result] = await content().query(
        `INSERT INTO articles (site_id, slug, title, excerpt, body_md, cover_image, author, tags, status, published_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [siteId, slug, title, vStr(req.body.excerpt, 500) ?? '', req.body.body_md ?? '', vStr(req.body.cover_image, 1000) ?? '',
         vStr(req.body.author, 100) ?? '', vStr(req.body.tags, 300) ?? '', status, publishedAt, createdBy]
      )
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'article_created', entityType: 'article', entityId: result.insertId, message: `Article "${title}" created` })
      res.json({ ok: true, id: result.insertId, slug })
    } catch (err) {
      if (err?.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An article with that slug already exists for this site' })
      sendError(res, err)
    }
  })
  // UPDATE
  r.put('/articles/:id', requireEditor, async (req, res) => {
    try {
      const fields = []
      const params = []
      const set = (col, val) => { fields.push(`${col} = ?`); params.push(val) }
      if (req.body.title !== undefined) set('title', vStr(req.body.title, 300, true))
      if (req.body.slug !== undefined) set('slug', vStr(req.body.slug, 200) || slugify(req.body.title))
      if (req.body.excerpt !== undefined) set('excerpt', vStr(req.body.excerpt, 500) ?? '')
      if (req.body.body_md !== undefined) set('body_md', req.body.body_md ?? '')
      if (req.body.cover_image !== undefined) set('cover_image', vStr(req.body.cover_image, 1000) ?? '')
      if (req.body.author !== undefined) set('author', vStr(req.body.author, 100) ?? '')
      if (req.body.tags !== undefined) set('tags', vStr(req.body.tags, 300) ?? '')
      if (req.body.status !== undefined) {
        const status = vEnum(req.body.status, ['draft', 'published']) ?? 'draft'
        set('status', status)
        // Stamp published_at the first time it goes live.
        if (status === 'published') { fields.push('published_at = COALESCE(published_at, ?)'); params.push(new Date()) }
      }
      if (!fields.length) return res.status(400).json({ error: 'No fields to update' })
      params.push(req.params.id)
      const [result] = await content().query(`UPDATE articles SET ${fields.join(', ')} WHERE id = ? AND deleted_at IS NULL`, params)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Article not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'article_updated', entityType: 'article', entityId: req.params.id, message: `Article #${req.params.id} updated` })
      res.json({ ok: true })
    } catch (err) {
      if (err?.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An article with that slug already exists for this site' })
      sendError(res, err)
    }
  })
  // DELETE (soft)
  r.delete('/articles/:id', requireEditor, async (req, res) => {
    try {
      const [result] = await content().query('UPDATE articles SET deleted_at = NOW() WHERE id = ?', [req.params.id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Article not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'article_deleted', entityType: 'article', entityId: req.params.id, message: `Article #${req.params.id} deleted` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // LIST affiliate cards (filter by site and/or page)
  r.get('/affiliates', requireAuth, async (req, res) => {
    try {
      const { site_id, siteId, page, includeDeleted } = req.query
      const sid = site_id || siteId
      const where = []
      const params = []
      if (!includeDeleted) where.push('deleted_at IS NULL')
      if (sid) { where.push('site_id = ?'); params.push(sid) }
      if (page) { where.push('page = ?'); params.push(page) }
      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const [rows] = await content().query(
        `SELECT * FROM affiliate_cards ${whereSql} ORDER BY sort_order ASC, id ASC`,
        params
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  // CREATE affiliate card
  r.post('/affiliates', requireEditor, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      const page = vStr(req.body.page, 50) ?? 'home'
      const icon = vStr(req.body.icon, 20) ?? ''
      const imageUrl = vStr(req.body.image_url || req.body.imageUrl, 1000) ?? ''
      const title = vStr(req.body.title, 255, true)
      const description = vStr(req.body.description, 5000) ?? ''
      const cta = vStr(req.body.cta, 100) ?? ''
      const href = vStr(req.body.href, 1000, true)
      const tag = vStr(req.body.tag, 50) ?? ''
      const sortOrder = vInt(req.body.sort_order, 0, 100000) ?? 0
      const isActive = req.body.is_active === false ? 0 : 1
      const createdBy = vStr(req.body.createdBy || req.user?.name, 100)
      if (!title || !href) return res.status(400).json({ error: 'Title and href are required' })
      const [result] = await content().query(
        `INSERT INTO affiliate_cards (site_id, page, icon, image_url, title, description, cta, href, tag, sort_order, is_active, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [siteId, page, icon, imageUrl, title, description, cta, href, tag, sortOrder, isActive, createdBy]
      )
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'affiliate_created', entityType: 'affiliate', entityId: result.insertId, message: `Affiliate "${title}" created` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) {
      sendError(res, err)
    }
  })

  // UPLOAD an affiliate image (base64 JSON). Returns a public URL to store as
  // image_url. Declared before '/affiliates/:id' so "upload" isn't taken as :id.
  r.post('/affiliates/upload', requireEditor, async (req, res) => {
    try {
      let { dataUrl, data, type } = req.body || {}
      let b64, mime
      if (dataUrl && /^data:/.test(dataUrl)) {
        const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/s)
        if (!m) return res.status(400).json({ error: 'Invalid data URL' })
        mime = m[1].toLowerCase(); b64 = m[2]
      } else if (data) {
        b64 = data; mime = (type || 'image/png').toLowerCase()
      } else {
        return res.status(400).json({ error: 'No image data provided' })
      }
      const ext = IMAGE_EXT[mime]
      if (!ext) return res.status(400).json({ error: 'Unsupported image type (png, jpg, webp, gif only)' })
      const buf = Buffer.from(b64, 'base64')
      if (!buf.length) return res.status(400).json({ error: 'Empty image' })
      if (buf.length > MAX_IMAGE_BYTES) return res.status(400).json({ error: 'Image exceeds 5MB' })
      await mkdir(UPLOAD_DIR, { recursive: true })
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`
      await writeFile(join(UPLOAD_DIR, name), buf)
      const url = `${req.protocol}://${req.get('host')}/uploads/affiliates/${name}`
      res.json({ ok: true, url })
    } catch (err) {
      sendError(res, err)
    }
  })

  // UPDATE affiliate card
  r.put('/affiliates/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const b = req.body
      // image_url accepts a camelCase alias
      if (b.imageUrl !== undefined && b.image_url === undefined) b.image_url = b.imageUrl
      const strCols = [
        ['page', 50], ['icon', 20], ['image_url', 1000], ['title', 255],
        ['description', 5000], ['cta', 100], ['href', 1000], ['tag', 50],
      ]
      const updates = []
      const params = []
      for (const [col, max] of strCols) {
        if (b[col] !== undefined) { updates.push(`${col} = ?`); params.push(vStr(b[col], max) ?? '') }
      }
      if (b.sort_order !== undefined) { updates.push('sort_order = ?'); params.push(vInt(b.sort_order, 0, 100000) ?? 0) }
      if (b.is_active !== undefined) { updates.push('is_active = ?'); params.push(b.is_active ? 1 : 0) }
      if (!updates.length) return res.status(400).json({ error: 'No fields to update' })
      updates.push('updated_by = ?'); params.push(vStr(b.updatedBy || req.user?.name, 100))
      params.push(id)
      const [result] = await content().query(`UPDATE affiliate_cards SET ${updates.join(', ')} WHERE id = ?`, params)
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Affiliate card not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'affiliate_updated', entityType: 'affiliate', entityId: id, message: `Affiliate #${id} updated` })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // DELETE affiliate card (soft delete)
  r.delete('/affiliates/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [result] = await content().query('UPDATE affiliate_cards SET deleted_at = NOW() WHERE id = ?', [id])
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Affiliate card not found' })
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'affiliate_deleted', entityType: 'affiliate', entityId: id, message: `Affiliate #${id} deleted` })
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ============================================================================
  // TIP RELATIONSHIPS
  // ============================================================================

  // GET related tips
  r.get('/tips/:id/related', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1)
      const [rows] = await content().query(
        `SELECT t.* FROM tips t
         INNER JOIN tip_relationships tr ON t.id = tr.related_tip_id
         WHERE tr.tip_id = ? AND t.deleted_at IS NULL`,
        [id]
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  // ADD related tip
  r.post('/tips/:id/related/:relatedId', requireEditor, async (req, res) => {
    try {
      const tipId = vInt(req.params.id, 1)
      const relatedId = vInt(req.params.relatedId, 1)

      if (tipId === relatedId) {
        return res.status(400).json({ error: 'Cannot relate a tip to itself' })
      }

      await content().query(
        'INSERT IGNORE INTO tip_relationships (tip_id, related_tip_id) VALUES (?, ?)',
        [tipId, relatedId]
      )

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // REMOVE related tip
  r.delete('/tips/:id/related/:relatedId', requireEditor, async (req, res) => {
    try {
      const tipId = vInt(req.params.id, 1)
      const relatedId = vInt(req.params.relatedId, 1)

      await content().query(
        'DELETE FROM tip_relationships WHERE tip_id = ? AND related_tip_id = ?',
        [tipId, relatedId]
      )

      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // ============================================================================
  // AUDIT LOG
  // ============================================================================

  // GET audit log
  r.get('/audit-log', requireAuth, async (req, res) => {
    try {
      const { entityType, entityId, limit } = req.query
      const where = []
      const params = []

      if (entityType) {
        where.push('entity_type = ?')
        params.push(entityType)
      }
      if (entityId) {
        where.push('entity_id = ?')
        params.push(entityId)
      }

      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const limitSql = limit ? `LIMIT ${vInt(limit, 1, 1000)}` : 'LIMIT 100'

      const [rows] = await content().query(
        `SELECT * FROM content_audit_log ${whereSql} ORDER BY created_at DESC ${limitSql}`,
        params
      )
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  return r
}
