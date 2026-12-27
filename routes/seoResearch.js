/**
 * SEO Research Routes
 * 
 * Full CRUD for keywords, competitors, and content gaps.
 * Tasks 1882-1885: Database tables + CRUD endpoints
 * Task 1886: Seed data
 */

import { Router } from 'express'
import { vStr, vInt, vEnum, requireAuth, sendError } from './_helpers.js'
import { logActivity } from './activity.js'

// ── Database Migration ────────────────────────────────────────────────────────

async function ensureSeoTables(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS seo_keywords (
      id INT AUTO_INCREMENT PRIMARY KEY,
      site_id INT NOT NULL,
      keyword VARCHAR(255) NOT NULL,
      volume ENUM('High','Medium','Low') DEFAULT 'Medium',
      difficulty ENUM('High','Medium','Low') DEFAULT 'Medium',
      intent VARCHAR(100) DEFAULT '',
      page VARCHAR(500) DEFAULT '',
      position INT DEFAULT NULL,
      previous_position INT DEFAULT NULL,
      trend VARCHAR(50) DEFAULT '',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_site_id (site_id),
      INDEX idx_keyword (keyword),
      INDEX idx_volume (volume),
      INDEX idx_difficulty (difficulty)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `).catch(() => {})

  await pool.query(`
    CREATE TABLE IF NOT EXISTS seo_competitors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      site_id INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      url VARCHAR(500) DEFAULT '',
      strengths TEXT,
      weaknesses TEXT,
      opportunity TEXT,
      domain_authority INT DEFAULT NULL,
      traffic_estimate VARCHAR(100) DEFAULT '',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_site_id (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `).catch(() => {})

  await pool.query(`
    CREATE TABLE IF NOT EXISTS seo_gaps (
      id INT AUTO_INCREMENT PRIMARY KEY,
      site_id INT NOT NULL,
      keyword_id INT DEFAULT NULL,
      topic VARCHAR(255) NOT NULL,
      status ENUM('Missing','Partial','Covered') DEFAULT 'Missing',
      page VARCHAR(500) DEFAULT '',
      priority ENUM('High','Medium','Low') DEFAULT 'Medium',
      assigned_to VARCHAR(100) DEFAULT '',
      target_date DATE DEFAULT NULL,
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_site_id (site_id),
      INDEX idx_status (status),
      INDEX idx_priority (priority),
      INDEX idx_keyword_id (keyword_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `).catch(() => {})

  // Keyword position history (Task 1894)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS seo_keyword_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      keyword_id INT NOT NULL,
      position INT NOT NULL,
      checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_keyword_id (keyword_id),
      INDEX idx_checked_at (checked_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `).catch(() => {})

  // Add keyword_id column to gaps if not exists (Task 1893)
  await pool.query(`ALTER TABLE seo_gaps ADD COLUMN keyword_id INT DEFAULT NULL`).catch(() => {})
  await pool.query(`ALTER TABLE seo_gaps ADD INDEX idx_keyword_id (keyword_id)`).catch(() => {})

  // Per-site audit checklist state (replaces per-browser localStorage).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS seo_audit_state (
      id INT AUTO_INCREMENT PRIMARY KEY,
      site_id INT NOT NULL,
      item_key VARCHAR(191) NOT NULL,
      checked TINYINT(1) DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_site_item (site_id, item_key),
      INDEX idx_site_id (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `).catch(() => {})
}

// ── Route Factory ─────────────────────────────────────────────────────────────

// Simple in-memory cache with TTL (Task 1900)
const cache = new Map()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes
const CACHE_MAX = 200 // hard cap so a rotating set of query strings can't grow the cache unbounded

function getCached(key) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.ts > CACHE_TTL) { cache.delete(key); return null }
  return entry.data
}

function setCache(key, data) {
  // Map preserves insertion order; evict oldest entries once over the cap.
  while (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
  cache.set(key, { data, ts: Date.now() })
}

function invalidateCache(prefix) {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key)
  }
}

// Validate an optional target date. Returns null for empty, the YYYY-MM-DD
// string if valid, or undefined (the "invalid" marker) so callers can 400.
function parseDateOrNull(val) {
  if (val == null || val === '') return null
  const s = String(val).trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== m || dt.getUTCDate() !== d) return undefined
  return s
}

export default function seoResearchRoutes(pools) {
  const r = Router()
  const db = () => pools['tex7275_Auth']

  // Run migrations on startup
  ensureSeoTables(db()).catch(err => console.error('[seoResearch] Migration error:', err.message))

  // ══════════════════════════════════════════════════════════════════════════════
  // KEYWORDS
  // ══════════════════════════════════════════════════════════════════════════════

  // List keywords (with filters)
  r.get('/seo/keywords', requireAuth, async (req, res) => {
    try {
      const cacheKey = `kw_${JSON.stringify(req.query)}`
      const cached = getCached(cacheKey)
      if (cached) return res.json(cached)

      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const volume = vEnum(req.query.volume, ['High', 'Medium', 'Low'])
      const difficulty = vEnum(req.query.difficulty, ['High', 'Medium', 'Low'])
      const intent = req.query.intent ? vStr(req.query.intent, 100) : null
      const search = req.query.search ? vStr(req.query.search, 255) : null
      const sort = req.query.sort || 'created_at'
      const order = req.query.order === 'asc' ? 'ASC' : 'DESC'
      const limit = vInt(req.query.limit, 1, 500) || 100
      const offset = vInt(req.query.offset, 0) || 0

      const where = []
      const params = []

      if (site_id) { where.push('site_id = ?'); params.push(site_id) }
      if (volume) { where.push('volume = ?'); params.push(volume) }
      if (difficulty) { where.push('difficulty = ?'); params.push(difficulty) }
      if (intent) { where.push('intent = ?'); params.push(intent) }
      if (search) { where.push('(keyword LIKE ? OR page LIKE ?)'); params.push(`%${search}%`, `%${search}%`) }

      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
      const allowedSorts = ['keyword', 'volume', 'difficulty', 'intent', 'position', 'created_at', 'updated_at']
      const sortCol = allowedSorts.includes(sort) ? sort : 'created_at'

      const [rows] = await db().query(
        `SELECT * FROM seo_keywords ${whereSql} ORDER BY ${sortCol} ${order} LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      )

      const [countResult] = await db().query(
        `SELECT COUNT(*) as total FROM seo_keywords ${whereSql}`,
        params
      )

      res.json({ keywords: rows, total: countResult[0].total })
      setCache(cacheKey, { keywords: rows, total: countResult[0].total })
    } catch (err) { sendError(res, err) }
  })

  // Create keyword
  r.post('/seo/keywords', requireAuth, async (req, res) => {
    const site_id = vInt(req.body.site_id, 1)
    const keyword = vStr(req.body.keyword, 255, true)
    const volume = vEnum(req.body.volume, ['High', 'Medium', 'Low']) ?? 'Medium'
    const difficulty = vEnum(req.body.difficulty, ['High', 'Medium', 'Low']) ?? 'Medium'
    const intent = vStr(req.body.intent, 100)
    const page = vStr(req.body.page, 500)
    const position = req.body.position != null ? vInt(req.body.position, 0, 1000) : null
    const trend = vStr(req.body.trend, 50)
    const notes = vStr(req.body.notes, 2000)

    if (!site_id || !keyword) return res.status(400).json({ error: 'site_id and keyword required' })

    try {
      const [result] = await db().query(
        `INSERT INTO seo_keywords (site_id, keyword, volume, difficulty, intent, page, position, trend, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [site_id, keyword, volume, difficulty, intent, page, position, trend, notes]
      )
      logActivity(pools['tex7275_Auth'], { siteId: site_id, userId: req.user?.id, action: 'seo_keyword_created', entityType: 'seo_keyword', entityId: result.insertId, message: `Keyword "${keyword}" added` })
      invalidateCache('kw_')
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Update keyword
  r.put('/seo/keywords/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const keyword = vStr(req.body.keyword, 255, true)
    const volume = vEnum(req.body.volume, ['High', 'Medium', 'Low']) ?? 'Medium'
    const difficulty = vEnum(req.body.difficulty, ['High', 'Medium', 'Low']) ?? 'Medium'
    const intent = vStr(req.body.intent, 100)
    const page = vStr(req.body.page, 500)
    const position = req.body.position != null ? vInt(req.body.position, 0, 1000) : null
    const previous_position = req.body.previous_position != null ? vInt(req.body.previous_position, 0, 1000) : null
    const trend = vStr(req.body.trend, 50)
    const notes = vStr(req.body.notes, 2000)

    if (!keyword) return res.status(400).json({ error: 'keyword required' })

    try {
      await db().query(
        `UPDATE seo_keywords SET keyword=?, volume=?, difficulty=?, intent=?, page=?, position=?, previous_position=?, trend=?, notes=? WHERE id=?`,
        [keyword, volume, difficulty, intent, page, position, previous_position, trend, notes, id]
      )
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'seo_keyword_updated', entityType: 'seo_keyword', entityId: id, message: `Keyword "${keyword}" updated` })
      invalidateCache('kw_')
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Delete keyword
  r.delete('/seo/keywords/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      const [[row]] = await db().query('SELECT keyword, site_id FROM seo_keywords WHERE id=?', [id])
      await db().query('DELETE FROM seo_keywords WHERE id=?', [id])
      if (row) {
        logActivity(pools['tex7275_Auth'], { siteId: row.site_id, userId: req.user?.id, action: 'seo_keyword_deleted', entityType: 'seo_keyword', entityId: id, message: `Keyword "${row.keyword}" deleted` })
      }
      invalidateCache('kw_')
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ══════════════════════════════════════════════════════════════════════════════
  // COMPETITORS
  // ══════════════════════════════════════════════════════════════════════════════

  // List competitors
  r.get('/seo/competitors', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const search = req.query.search ? vStr(req.query.search, 255) : null

      const where = []
      const params = []

      if (site_id) { where.push('site_id = ?'); params.push(site_id) }
      if (search) { where.push('(name LIKE ? OR url LIKE ?)'); params.push(`%${search}%`, `%${search}%`) }

      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''

      const [rows] = await db().query(
        `SELECT * FROM seo_competitors ${whereSql} ORDER BY name ASC`,
        params
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Create competitor
  r.post('/seo/competitors', requireAuth, async (req, res) => {
    const site_id = vInt(req.body.site_id, 1)
    const name = vStr(req.body.name, 255, true)
    const url = vStr(req.body.url, 500)
    const strengths = vStr(req.body.strengths, 2000)
    const weaknesses = vStr(req.body.weaknesses, 2000)
    const opportunity = vStr(req.body.opportunity, 2000)
    const domain_authority = req.body.domain_authority != null ? vInt(req.body.domain_authority, 0, 100) : null
    const traffic_estimate = vStr(req.body.traffic_estimate, 100)
    const notes = vStr(req.body.notes, 2000)

    if (!site_id || !name) return res.status(400).json({ error: 'site_id and name required' })

    try {
      const [result] = await db().query(
        `INSERT INTO seo_competitors (site_id, name, url, strengths, weaknesses, opportunity, domain_authority, traffic_estimate, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [site_id, name, url, strengths, weaknesses, opportunity, domain_authority, traffic_estimate, notes]
      )
      logActivity(pools['tex7275_Auth'], { siteId: site_id, userId: req.user?.id, action: 'seo_competitor_created', entityType: 'seo_competitor', entityId: result.insertId, message: `Competitor "${name}" added` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Update competitor
  r.put('/seo/competitors/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const name = vStr(req.body.name, 255, true)
    const url = vStr(req.body.url, 500)
    const strengths = vStr(req.body.strengths, 2000)
    const weaknesses = vStr(req.body.weaknesses, 2000)
    const opportunity = vStr(req.body.opportunity, 2000)
    const domain_authority = req.body.domain_authority != null ? vInt(req.body.domain_authority, 0, 100) : null
    const traffic_estimate = vStr(req.body.traffic_estimate, 100)
    const notes = vStr(req.body.notes, 2000)

    if (!name) return res.status(400).json({ error: 'name required' })

    try {
      await db().query(
        `UPDATE seo_competitors SET name=?, url=?, strengths=?, weaknesses=?, opportunity=?, domain_authority=?, traffic_estimate=?, notes=? WHERE id=?`,
        [name, url, strengths, weaknesses, opportunity, domain_authority, traffic_estimate, notes, id]
      )
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'seo_competitor_updated', entityType: 'seo_competitor', entityId: id, message: `Competitor "${name}" updated` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Delete competitor
  r.delete('/seo/competitors/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      const [[row]] = await db().query('SELECT name, site_id FROM seo_competitors WHERE id=?', [id])
      await db().query('DELETE FROM seo_competitors WHERE id=?', [id])
      if (row) {
        logActivity(pools['tex7275_Auth'], { siteId: row.site_id, userId: req.user?.id, action: 'seo_competitor_deleted', entityType: 'seo_competitor', entityId: id, message: `Competitor "${row.name}" deleted` })
      }
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ══════════════════════════════════════════════════════════════════════════════
  // CONTENT GAPS
  // ══════════════════════════════════════════════════════════════════════════════

  // List gaps
  r.get('/seo/gaps', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const status = vEnum(req.query.status, ['Missing', 'Partial', 'Covered'])
      const priority = vEnum(req.query.priority, ['High', 'Medium', 'Low'])
      const search = req.query.search ? vStr(req.query.search, 255) : null

      const where = []
      const params = []

      if (site_id) { where.push('site_id = ?'); params.push(site_id) }
      if (status) { where.push('status = ?'); params.push(status) }
      if (priority) { where.push('priority = ?'); params.push(priority) }
      if (search) { where.push('(topic LIKE ? OR page LIKE ?)'); params.push(`%${search}%`, `%${search}%`) }

      const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''

      const [rows] = await db().query(
        `SELECT * FROM seo_gaps ${whereSql} ORDER BY FIELD(priority,'High','Medium','Low'), topic ASC`,
        params
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Create gap
  r.post('/seo/gaps', requireAuth, async (req, res) => {
    const site_id = vInt(req.body.site_id, 1)
    const topic = vStr(req.body.topic, 255, true)
    const status = vEnum(req.body.status, ['Missing', 'Partial', 'Covered']) ?? 'Missing'
    const page = vStr(req.body.page, 500)
    const priority = vEnum(req.body.priority, ['High', 'Medium', 'Low']) ?? 'Medium'
    const assigned_to = vStr(req.body.assigned_to, 100)
    const target_date = parseDateOrNull(req.body.target_date)
    const notes = vStr(req.body.notes, 2000)

    if (!site_id || !topic) return res.status(400).json({ error: 'site_id and topic required' })
    if (target_date === undefined) return res.status(400).json({ error: 'target_date must be a valid date (YYYY-MM-DD)' })

    try {
      const [result] = await db().query(
        `INSERT INTO seo_gaps (site_id, topic, status, page, priority, assigned_to, target_date, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [site_id, topic, status, page, priority, assigned_to, target_date, notes]
      )
      logActivity(pools['tex7275_Auth'], { siteId: site_id, userId: req.user?.id, action: 'seo_gap_created', entityType: 'seo_gap', entityId: result.insertId, message: `Content gap "${topic}" added (${status})` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Update gap
  r.put('/seo/gaps/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const topic = vStr(req.body.topic, 255, true)
    const status = vEnum(req.body.status, ['Missing', 'Partial', 'Covered']) ?? 'Missing'
    const page = vStr(req.body.page, 500)
    const priority = vEnum(req.body.priority, ['High', 'Medium', 'Low']) ?? 'Medium'
    const assigned_to = vStr(req.body.assigned_to, 100)
    const target_date = parseDateOrNull(req.body.target_date)
    const notes = vStr(req.body.notes, 2000)

    if (!topic) return res.status(400).json({ error: 'topic required' })
    if (target_date === undefined) return res.status(400).json({ error: 'target_date must be a valid date (YYYY-MM-DD)' })

    try {
      await db().query(
        `UPDATE seo_gaps SET topic=?, status=?, page=?, priority=?, assigned_to=?, target_date=?, notes=? WHERE id=?`,
        [topic, status, page, priority, assigned_to, target_date, notes, id]
      )
      logActivity(pools['tex7275_Auth'], { userId: req.user?.id, action: 'seo_gap_updated', entityType: 'seo_gap', entityId: id, message: `Content gap "${topic}" updated (${status})` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Delete gap
  r.delete('/seo/gaps/:id', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      const [[row]] = await db().query('SELECT topic, site_id FROM seo_gaps WHERE id=?', [id])
      await db().query('DELETE FROM seo_gaps WHERE id=?', [id])
      if (row) {
        logActivity(pools['tex7275_Auth'], { siteId: row.site_id, userId: req.user?.id, action: 'seo_gap_deleted', entityType: 'seo_gap', entityId: id, message: `Content gap "${row.topic}" deleted` })
      }
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ══════════════════════════════════════════════════════════════════════════════
  // ANALYTICS (Task 1892)
  // ══════════════════════════════════════════════════════════════════════════════

  r.get('/seo/analytics', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const siteWhere = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []

      // Keyword stats
      const [kwByVolume] = await db().query(`SELECT volume, COUNT(*) as cnt FROM seo_keywords ${siteWhere} GROUP BY volume`, params)
      const [kwByDifficulty] = await db().query(`SELECT difficulty, COUNT(*) as cnt FROM seo_keywords ${siteWhere} GROUP BY difficulty`, params)
      const [kwByIntent] = await db().query(`SELECT COALESCE(NULLIF(intent, ''), 'Unspecified') AS intent, COUNT(*) as cnt FROM seo_keywords ${siteWhere} GROUP BY COALESCE(NULLIF(intent, ''), 'Unspecified') ORDER BY cnt DESC`, params)
      const [kwTotal] = await db().query(`SELECT COUNT(*) as total FROM seo_keywords ${siteWhere}`, params)
      const [kwUnmapped] = await db().query(`SELECT COUNT(*) as cnt FROM seo_keywords ${siteWhere ? siteWhere + " AND (page = '' OR page IS NULL)" : "WHERE (page = '' OR page IS NULL)"}`, params)

      // Gap stats
      const [gapsByStatus] = await db().query(`SELECT status, COUNT(*) as cnt FROM seo_gaps ${siteWhere} GROUP BY status`, params)
      const [gapsTotal] = await db().query(`SELECT COUNT(*) as total FROM seo_gaps ${siteWhere}`, params)

      // Competitor count
      const [compTotal] = await db().query(`SELECT COUNT(*) as total FROM seo_competitors ${siteWhere}`, params)

      // Actionable insights
      const [quickWins] = await db().query(
        `SELECT COUNT(*) as cnt FROM seo_keywords ${siteWhere ? siteWhere + " AND volume IN ('High','Medium') AND difficulty = 'Low' AND (page = '' OR page IS NULL)" : "WHERE volume IN ('High','Medium') AND difficulty = 'Low' AND (page = '' OR page IS NULL)"}`,
        params
      )
      const [staleGaps] = await db().query(
        `SELECT COUNT(*) as cnt FROM seo_gaps ${siteWhere ? siteWhere + " AND status = 'Missing' AND created_at < DATE_SUB(NOW(), INTERVAL 14 DAY)" : "WHERE status = 'Missing' AND created_at < DATE_SUB(NOW(), INTERVAL 14 DAY)"}`,
        params
      )

      const gapStatusMap = {}
      gapsByStatus.forEach(r => { gapStatusMap[r.status] = r.cnt })
      const gapCovered = gapStatusMap['Covered'] || 0
      const gapTotalCount = gapsTotal[0]?.total || 0
      const gapCompletionPct = gapTotalCount > 0 ? Math.round((gapCovered / gapTotalCount) * 100) : 0

      res.json({
        keywords: {
          total: kwTotal[0]?.total || 0,
          unmapped: kwUnmapped[0]?.cnt || 0,
          byVolume: kwByVolume,
          byDifficulty: kwByDifficulty,
          byIntent: kwByIntent,
        },
        gaps: {
          total: gapTotalCount,
          byStatus: gapsByStatus,
          completionPct: gapCompletionPct,
        },
        competitors: {
          total: compTotal[0]?.total || 0,
        },
        insights: {
          quickWins: quickWins[0]?.cnt || 0,
          staleGaps: staleGaps[0]?.cnt || 0,
        }
      })
    } catch (err) { sendError(res, err) }
  })

  // ══════════════════════════════════════════════════════════════════════════════
  // KEYWORD POSITION HISTORY (Task 1894)
  // ══════════════════════════════════════════════════════════════════════════════

  // Get position history for a keyword
  r.get('/seo/keywords/:id/history', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    try {
      const [rows] = await db().query(
        'SELECT * FROM seo_keyword_history WHERE keyword_id = ? ORDER BY checked_at DESC LIMIT 30',
        [id]
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Record a position check for a keyword
  r.post('/seo/keywords/:id/position', requireAuth, async (req, res) => {
    const id = vInt(req.params.id, 1)
    const position = vInt(req.body.position, 0, 1000)

    try {
      // Get current position to set as previous
      const [[kw]] = await db().query('SELECT position FROM seo_keywords WHERE id=?', [id])
      const prevPos = kw?.position || null

      // Update keyword position
      await db().query(
        'UPDATE seo_keywords SET previous_position = position, position = ? WHERE id = ?',
        [position, id]
      )

      // Record in history
      await db().query(
        'INSERT INTO seo_keyword_history (keyword_id, position) VALUES (?, ?)',
        [id, position]
      )

      invalidateCache('kw_')
      res.json({ ok: true, previous: prevPos, current: position })
    } catch (err) { sendError(res, err) }
  })

  // Bulk update positions for multiple keywords
  r.post('/seo/keywords/bulk-positions', requireAuth, async (req, res) => {
    const updates = req.body.updates // [{id, position}]
    if (!Array.isArray(updates) || !updates.length) return res.status(400).json({ error: 'updates array required' })

    let conn
    try {
      let updated = 0
      conn = await db().getConnection()
      await conn.beginTransaction()
      try {
        for (const u of updates) {
          const id = vInt(u.id, 1)
          const position = vInt(u.position, 0, 1000)
          await conn.query('UPDATE seo_keywords SET previous_position = position, position = ? WHERE id = ?', [position, id])
          await conn.query('INSERT INTO seo_keyword_history (keyword_id, position) VALUES (?, ?)', [id, position])
          updated++
        }
        await conn.commit()
      } catch (loopErr) {
        await conn.rollback()
        throw loopErr
      }
      invalidateCache('kw_')
      res.json({ ok: true, updated })
    } catch (err) {
      sendError(res, err)
    } finally {
      if (conn) conn.release()
    }
  })

  // ══════════════════════════════════════════════════════════════════════════════
  // RECOMMENDATIONS ENGINE (Task 1895)
  // ══════════════════════════════════════════════════════════════════════════════

  r.get('/seo/recommendations', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      if (!site_id) return res.status(400).json({ error: 'site_id required' })

      const recommendations = []

      // Rule 1: Quick Wins — High/Medium volume + Low difficulty + no target page
      const [quickWins] = await db().query(
        `SELECT id, keyword, volume FROM seo_keywords WHERE site_id = ? AND volume IN ('High','Medium') AND difficulty = 'Low' AND (page = '' OR page IS NULL) LIMIT 10`,
        [site_id]
      )
      if (quickWins.length > 0) {
        recommendations.push({
          type: 'quick_win',
          priority: 'high',
          title: `${quickWins.length} Quick Win keyword${quickWins.length > 1 ? 's' : ''} with no target page`,
          description: `These keywords have ${quickWins.length > 1 ? 'High/Medium volume and Low difficulty' : 'good potential'} but no assigned page. Create content to rank easily.`,
          items: quickWins.map(k => k.keyword),
          action: 'Create content gaps for these keywords'
        })
      }

      // Rule 2: Stale Gaps — Missing status older than 14 days
      const [staleGaps] = await db().query(
        `SELECT id, topic, created_at FROM seo_gaps WHERE site_id = ? AND status = 'Missing' AND created_at < DATE_SUB(NOW(), INTERVAL 14 DAY) LIMIT 10`,
        [site_id]
      )
      if (staleGaps.length > 0) {
        recommendations.push({
          type: 'stale_gap',
          priority: 'medium',
          title: `${staleGaps.length} content gap${staleGaps.length > 1 ? 's' : ''} stale for 14+ days`,
          description: 'These content gaps have been in "Missing" status for over 2 weeks. Consider prioritizing or removing them.',
          items: staleGaps.map(g => g.topic),
          action: 'Start creating content or mark as low priority'
        })
      }

      // Rule 3: Coverage Gaps — Keywords with no matching content gap
      const [unmappedKw] = await db().query(
        `SELECT COUNT(*) as cnt FROM seo_keywords WHERE site_id = ? AND (page = '' OR page IS NULL)`,
        [site_id]
      )
      const totalUnmapped = unmappedKw[0]?.cnt || 0
      if (totalUnmapped > 3) {
        recommendations.push({
          type: 'coverage_gap',
          priority: 'medium',
          title: `${totalUnmapped} keywords have no target page assigned`,
          description: 'Keywords without target pages cannot drive traffic. Map them to existing pages or plan new content.',
          items: [],
          action: 'Assign target pages to unmapped keywords'
        })
      }

      // Rule 4: High difficulty keywords without content
      const [hardKw] = await db().query(
        `SELECT id, keyword FROM seo_keywords WHERE site_id = ? AND difficulty = 'High' AND volume = 'High' AND (page = '' OR page IS NULL) LIMIT 5`,
        [site_id]
      )
      if (hardKw.length > 0) {
        recommendations.push({
          type: 'competitive_intel',
          priority: 'low',
          title: `${hardKw.length} high-value competitive keyword${hardKw.length > 1 ? 's' : ''} identified`,
          description: 'These are high-volume, high-difficulty keywords. Consider long-form authority content or link building to compete.',
          items: hardKw.map(k => k.keyword),
          action: 'Plan authority content strategy'
        })
      }

      // Rule 5: Gap completion progress
      const [gapStats] = await db().query(
        `SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'Covered' THEN 1 ELSE 0 END) as covered
        FROM seo_gaps WHERE site_id = ?`,
        [site_id]
      )
      const total = gapStats[0]?.total || 0
      const covered = gapStats[0]?.covered || 0
      if (total > 0 && covered < total) {
        const pct = Math.round((covered / total) * 100)
        recommendations.push({
          type: 'progress',
          priority: pct < 30 ? 'high' : pct < 70 ? 'medium' : 'low',
          title: `Content gap coverage: ${pct}% (${covered}/${total})`,
          description: pct < 30 ? 'Coverage is low. Focus on high-priority gaps first.' : pct < 70 ? 'Making progress. Keep filling gaps to improve SEO coverage.' : 'Almost there! A few more gaps to close.',
          items: [],
          action: 'Continue addressing content gaps'
        })
      }

      res.json(recommendations)
    } catch (err) { sendError(res, err) }
  })

  // ══════════════════════════════════════════════════════════════════════════════
  // BULK IMPORT (Task 1896)
  // ══════════════════════════════════════════════════════════════════════════════

  // Bulk import keywords from parsed CSV data
  r.post('/seo/keywords/import', requireAuth, async (req, res) => {
    const site_id = vInt(req.body.site_id, 1)
    const rows = req.body.rows // [{keyword, volume, difficulty, intent, page}]

    if (!site_id || !Array.isArray(rows) || !rows.length) {
      return res.status(400).json({ error: 'site_id and rows array required' })
    }

    let conn
    try {
      // Existing keywords for this site, lowercased, so re-imports don't duplicate.
      const [existingRows] = await db().query('SELECT keyword FROM seo_keywords WHERE site_id = ?', [site_id])
      const seen = new Set(existingRows.map(x => x.keyword.trim().toLowerCase()))

      let created = 0
      let skipped = 0
      const errors = []

      conn = await db().getConnection()
      await conn.beginTransaction()
      try {
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i]
          const keyword = vStr(row.keyword, 255, true)
          if (!keyword) { errors.push({ row: i + 1, error: 'Missing keyword' }); continue }

          // Skip duplicates of an existing keyword or an earlier row in this batch.
          const dedupeKey = keyword.trim().toLowerCase()
          if (seen.has(dedupeKey)) { skipped++; continue }
          seen.add(dedupeKey)

          const volume = vEnum(row.volume, ['High', 'Medium', 'Low']) ?? 'Medium'
          const difficulty = vEnum(row.difficulty, ['High', 'Medium', 'Low']) ?? 'Medium'
          const intent = vStr(row.intent, 100) || ''
          const page = vStr(row.page, 500) || ''

          await conn.query(
            'INSERT INTO seo_keywords (site_id, keyword, volume, difficulty, intent, page) VALUES (?,?,?,?,?,?)',
            [site_id, keyword, volume, difficulty, intent, page]
          )
          created++
        }
        await conn.commit()
      } catch (loopErr) {
        await conn.rollback() // all-or-nothing: a mid-import failure leaves no partial write
        throw loopErr
      }

      invalidateCache('kw_')
      res.json({ ok: true, created, skipped, errors, total: rows.length })
    } catch (err) {
      sendError(res, err)
    } finally {
      if (conn) conn.release()
    }
  })

  // Export keywords as JSON (frontend converts to CSV)
  r.get('/seo/keywords/export', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const where = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT keyword, volume, difficulty, intent, page, position FROM seo_keywords ${where} ORDER BY keyword ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Export gaps as JSON (frontend converts to CSV)
  r.get('/seo/gaps/export', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id ? vInt(req.query.site_id, 1) : null
      const where = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []
      const [rows] = await db().query(`SELECT topic, status, page, priority, assigned_to, target_date FROM seo_gaps ${where} ORDER BY topic ASC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // ── Audit checklist state (per-site, server-persisted) ──────────────────────
  // Returns a { item_key: true } map of checked items for the site.
  r.get('/seo/audit', requireAuth, async (req, res) => {
    try {
      const site_id = vInt(req.query.site_id, 1)
      if (!site_id) return res.json({})
      const [rows] = await db().query('SELECT item_key, checked FROM seo_audit_state WHERE site_id = ?', [site_id])
      const map = {}
      rows.forEach(r2 => { if (r2.checked) map[r2.item_key] = true })
      res.json(map)
    } catch (err) { sendError(res, err) }
  })

  // Upsert one item's checked state.
  r.put('/seo/audit', requireAuth, async (req, res) => {
    try {
      const site_id = vInt(req.body.site_id, 1)
      const item_key = vStr(req.body.item_key, 191, true)
      const checked = req.body.checked ? 1 : 0
      if (!site_id || !item_key) return res.status(400).json({ error: 'site_id and item_key required' })
      await db().query(
        'INSERT INTO seo_audit_state (site_id, item_key, checked) VALUES (?,?,?) ON DUPLICATE KEY UPDATE checked = VALUES(checked)',
        [site_id, item_key, checked]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Reset (clear) a site's audit checklist.
  r.delete('/seo/audit', requireAuth, async (req, res) => {
    try {
      const site_id = vInt(req.query.site_id, 1)
      if (!site_id) return res.status(400).json({ error: 'site_id required' })
      await db().query('DELETE FROM seo_audit_state WHERE site_id = ?', [site_id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── Real on-page audit (crawler) ────────────────────────────────────────────
  // Fetches the site's robots.txt + sitemap.xml and a capped set of pages, then
  // checks on-page SEO basics. Live, free, no external accounts. (#2166)
  async function fetchWithTimeout(url, ms = 10000) {
    const ac = new AbortController()
    const t = setTimeout(() => ac.abort(), ms)
    try {
      const r = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'User-Agent': 'DenickSEOAudit/1.0' } })
      const text = await r.text()
      return { status: r.status, text, finalUrl: r.url }
    } catch (e) { return { status: 0, text: '', error: e.message } }
    finally { clearTimeout(t) }
  }

  r.get('/seo/audit/scan', requireAuth, async (req, res) => {
    try {
      const site_id = vInt(req.query.site_id, 1)
      if (!site_id) return res.status(400).json({ error: 'site_id required' })
      const [[site]] = await db().query('SELECT name, domain FROM sites WHERE id = ?', [site_id])
      if (!site?.domain) return res.status(400).json({ error: 'That site has no domain configured.' })
      const base = `https://${String(site.domain).replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
      const findings = []
      const add = (severity, area, url, issue) => findings.push({ severity, area, url, issue })

      const robots = await fetchWithTimeout(`${base}/robots.txt`)
      if (robots.status !== 200) add('high', 'robots.txt', `${base}/robots.txt`, `robots.txt not reachable (status ${robots.status})`)

      const sm = await fetchWithTimeout(`${base}/sitemap.xml`)
      let urls = [base]
      if (sm.status === 200) {
        const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim()).filter(u => /^https?:\/\//.test(u))
        urls = [base, ...locs]
      } else {
        add('high', 'sitemap.xml', `${base}/sitemap.xml`, `sitemap.xml not reachable (status ${sm.status})`)
      }
      urls = [...new Set(urls)].slice(0, 12)

      const { JSDOM } = await import('jsdom')
      const pages = []
      for (const u of urls) {
        const pg = await fetchWithTimeout(u)
        if (pg.status !== 200) { add('high', 'page', u, `Returned status ${pg.status || 'error'}`); pages.push({ url: u, status: pg.status }); continue }
        let doc
        try { doc = new JSDOM(pg.text).window.document } catch { add('low', 'page', u, 'Could not parse HTML'); continue }
        const title = doc.querySelector('title')?.textContent?.trim() || ''
        const metaDesc = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || ''
        const h1s = doc.querySelectorAll('h1').length
        const canonical = !!doc.querySelector('link[rel="canonical"]')
        const robotsMeta = doc.querySelector('meta[name="robots"]')?.getAttribute('content') || ''
        const og = !!doc.querySelector('meta[property="og:title"]') && !!doc.querySelector('meta[property="og:image"]')
        const imgsNoAlt = [...doc.querySelectorAll('img')].filter(i => !i.getAttribute('alt')).length
        if (!title) add('critical', 'title', u, 'Missing <title>')
        else if (title.length > 60) add('low', 'title', u, `Title ${title.length} chars (>60 may truncate in SERPs)`)
        else if (title.length < 15) add('low', 'title', u, `Title only ${title.length} chars`)
        if (!metaDesc) add('high', 'meta', u, 'Missing meta description')
        else if (metaDesc.length > 160) add('low', 'meta', u, `Meta description ${metaDesc.length} chars (>160)`)
        if (h1s === 0) add('high', 'h1', u, 'No <h1>')
        else if (h1s > 1) add('medium', 'h1', u, `${h1s} <h1> tags (should be exactly 1)`)
        if (!canonical) add('medium', 'canonical', u, 'No canonical tag')
        if (/noindex/i.test(robotsMeta)) add('critical', 'robots', u, 'Page is set to noindex')
        if (!og) add('low', 'social', u, 'Missing Open Graph title/image')
        if (imgsNoAlt > 0) add('low', 'images', u, `${imgsNoAlt} image(s) missing alt text`)
        pages.push({ url: u, status: 200, titleLen: title.length, metaDescLen: metaDesc.length, h1s, canonical, imgsNoAlt })
      }

      const sevRank = { critical: 0, high: 1, medium: 2, low: 3 }
      findings.sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
      res.json({ site: site.name, base, robotsOk: robots.status === 200, sitemapOk: sm.status === 200, pagesScanned: pages.length, findings, scannedAt: new Date().toISOString() })
    } catch (err) { sendError(res, err) }
  })

  // ── Google Search Console connection status (#2164) ─────────────────────────
  // Service-account model: set GSC_CLIENT_EMAIL + GSC_PRIVATE_KEY in the env and
  // add that service-account email as a user on each site's GSC property. Until
  // those exist, this reports "not configured" with the setup steps. The live
  // data pull (Search Analytics API) is wired once credentials are present.
  r.get('/seo/gsc/status', requireAuth, (req, res) => {
    const configured = !!(process.env.GSC_CLIENT_EMAIL && process.env.GSC_PRIVATE_KEY)
    res.json({
      provider: 'Google Search Console',
      configured,
      message: configured
        ? 'Service account credentials present. Ensure the service-account email is added to each site property in GSC.'
        : 'Not configured. Google Search Console is free but needs a one-time setup.',
      setup: [
        'Create a Google Cloud project (free) and enable the "Google Search Console API".',
        'Create a Service Account; download its JSON key.',
        'Set GSC_CLIENT_EMAIL and GSC_PRIVATE_KEY in the server .env from that key.',
        'In Search Console, verify each site property and add the service-account email as a Full/Restricted user.',
        'Then the live data pull (queries, clicks, impressions, position, indexing) activates.',
      ],
    })
  })

  return r
}
