/**
 * Site Monitoring API
 * Rank tracking, Google Search Console, and user behavior tracking.
 * Multi-site: every endpoint is scoped by site_id, so it works for all sites.
 *
 * Data lives in the shared tex7275_ProjectTracker database (resolved via the
 * app's pool map), not a private connection. Tables are created idempotently
 * on first use. Auth and CSRF are enforced by the global /api guards in
 * server.js, so these routes assume an authenticated request.
 */

import express from 'express'
import { getPool } from './_helpers.js'

// `rank` is a reserved word in MySQL 8, so the column is always backticked.
async function ensureMonitoringTables(pool) {
  if (!pool) return
  await pool.query(`CREATE TABLE IF NOT EXISTS rank_tracking (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    keyword VARCHAR(255) NOT NULL,
    \`rank\` INT,
    search_volume INT,
    difficulty INT,
    url VARCHAR(500),
    notes TEXT,
    tracked_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_site (site_id), INDEX idx_keyword (keyword)
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS competitor_rankings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    keyword VARCHAR(255) NOT NULL,
    competitor VARCHAR(255) NOT NULL,
    \`rank\` INT,
    url VARCHAR(500),
    notes TEXT,
    tracked_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_site (site_id), INDEX idx_keyword (keyword)
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS search_console_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    impressions INT,
    clicks INT,
    ctr DECIMAL(6,3),
    position DECIMAL(6,2),
    crawl_errors INT,
    indexed_pages INT,
    notes TEXT,
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_site (site_id), INDEX idx_date (date)
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS heatmap_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    page VARCHAR(500) NOT NULL,
    click_x INT,
    click_y INT,
    element_id VARCHAR(255),
    element_text VARCHAR(500),
    notes TEXT,
    tracked_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_site (site_id), INDEX idx_page (page)
  )`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS user_behavior (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    session_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    page VARCHAR(500),
    duration INT,
    notes TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_site (site_id), INDEX idx_session (session_id)
  )`).catch(() => {})
}

export default function siteMonitoringRoutes(pools) {
  const router = express.Router()
  const db = () => getPool(pools, 'ProjectTracker')

  // Create tables once at startup (idempotent, non-fatal).
  ensureMonitoringTables(db()).catch(() => {})

  /**
   * GET /api/monitoring/rank-tracking — keyword rankings for a site
   */
  router.get('/rank-tracking', async (req, res) => {
    try {
      const { siteId, keyword, limit = 50 } = req.query
      if (!siteId) return res.status(400).json({ error: 'siteId is required' })

      let query = 'SELECT * FROM rank_tracking WHERE site_id = ?'
      const params = [siteId]
      if (keyword) { query += ' AND keyword LIKE ?'; params.push(`%${keyword}%`) }
      query += ' ORDER BY tracked_date DESC LIMIT ?'
      params.push(parseInt(limit) || 50)

      const [rows] = await db().query(query, params)
      res.json(rows)
    } catch (error) {
      console.error('Error fetching rank tracking:', error)
      res.status(500).json({ error: 'Failed to fetch rank tracking' })
    }
  })

  /**
   * POST /api/monitoring/rank-tracking — add a keyword ranking entry
   */
  router.post('/rank-tracking', async (req, res) => {
    try {
      const { siteId, keyword, rank, searchVolume, difficulty, url, notes } = req.body
      if (!siteId || !keyword || rank === undefined) {
        return res.status(400).json({ error: 'Missing required fields' })
      }
      const [result] = await db().query(
        `INSERT INTO rank_tracking (site_id, keyword, \`rank\`, search_volume, difficulty, url, notes, tracked_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [siteId, keyword, rank, searchVolume ?? null, difficulty ?? null, url ?? null, notes ?? null]
      )
      res.status(201).json({ id: result.insertId, message: 'Ranking entry created successfully' })
    } catch (error) {
      console.error('Error creating rank tracking:', error)
      res.status(500).json({ error: 'Failed to create rank tracking' })
    }
  })

  /**
   * GET /api/monitoring/competitor-rankings — competitor rankings for comparison
   */
  router.get('/competitor-rankings', async (req, res) => {
    try {
      const { siteId, keyword } = req.query
      if (!siteId || !keyword) return res.status(400).json({ error: 'siteId and keyword are required' })
      const [rows] = await db().query(
        'SELECT * FROM competitor_rankings WHERE site_id = ? AND keyword = ? ORDER BY `rank` ASC',
        [siteId, keyword]
      )
      res.json(rows)
    } catch (error) {
      console.error('Error fetching competitor rankings:', error)
      res.status(500).json({ error: 'Failed to fetch competitor rankings' })
    }
  })

  /**
   * POST /api/monitoring/competitor-rankings — add competitor ranking entry
   */
  router.post('/competitor-rankings', async (req, res) => {
    try {
      const { siteId, keyword, competitor, rank, url, notes } = req.body
      if (!siteId || !keyword || !competitor || rank === undefined) {
        return res.status(400).json({ error: 'Missing required fields' })
      }
      const [result] = await db().query(
        `INSERT INTO competitor_rankings (site_id, keyword, competitor, \`rank\`, url, notes, tracked_date)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [siteId, keyword, competitor, rank, url ?? null, notes ?? null]
      )
      res.status(201).json({ id: result.insertId, message: 'Competitor ranking entry created successfully' })
    } catch (error) {
      console.error('Error creating competitor ranking:', error)
      res.status(500).json({ error: 'Failed to create competitor ranking' })
    }
  })

  /**
   * GET /api/monitoring/search-console — Google Search Console data
   */
  router.get('/search-console', async (req, res) => {
    try {
      const { siteId, days = 30 } = req.query
      if (!siteId) return res.status(400).json({ error: 'siteId is required' })
      const [rows] = await db().query(
        `SELECT * FROM search_console_data
         WHERE site_id = ? AND date >= DATE_SUB(NOW(), INTERVAL ? DAY)
         ORDER BY date DESC`,
        [siteId, parseInt(days) || 30]
      )
      res.json(rows)
    } catch (error) {
      console.error('Error fetching search console data:', error)
      res.status(500).json({ error: 'Failed to fetch search console data' })
    }
  })

  /**
   * POST /api/monitoring/search-console — add Search Console data
   */
  router.post('/search-console', async (req, res) => {
    try {
      const { siteId, impressions, clicks, ctr, position, crawlErrors, indexedPages, notes } = req.body
      if (!siteId) return res.status(400).json({ error: 'siteId is required' })
      const [result] = await db().query(
        `INSERT INTO search_console_data (site_id, impressions, clicks, ctr, position, crawl_errors, indexed_pages, notes, date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [siteId, impressions ?? null, clicks ?? null, ctr ?? null, position ?? null, crawlErrors ?? null, indexedPages ?? null, notes ?? null]
      )
      res.status(201).json({ id: result.insertId, message: 'Search console data created successfully' })
    } catch (error) {
      console.error('Error creating search console data:', error)
      res.status(500).json({ error: 'Failed to create search console data' })
    }
  })

  /**
   * GET /api/monitoring/heatmap — heatmap tracking data
   */
  router.get('/heatmap', async (req, res) => {
    try {
      const { siteId, page, limit = 100 } = req.query
      if (!siteId) return res.status(400).json({ error: 'siteId is required' })
      let query = 'SELECT * FROM heatmap_data WHERE site_id = ?'
      const params = [siteId]
      if (page) { query += ' AND page = ?'; params.push(page) }
      query += ' ORDER BY tracked_date DESC LIMIT ?'
      params.push(parseInt(limit) || 100)
      const [rows] = await db().query(query, params)
      res.json(rows)
    } catch (error) {
      console.error('Error fetching heatmap data:', error)
      res.status(500).json({ error: 'Failed to fetch heatmap data' })
    }
  })

  /**
   * POST /api/monitoring/heatmap — add heatmap tracking entry
   */
  router.post('/heatmap', async (req, res) => {
    try {
      const { siteId, page, clickX, clickY, elementId, elementText, notes } = req.body
      if (!siteId || !page) return res.status(400).json({ error: 'Missing required fields' })
      const [result] = await db().query(
        `INSERT INTO heatmap_data (site_id, page, click_x, click_y, element_id, element_text, notes, tracked_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [siteId, page, clickX ?? null, clickY ?? null, elementId ?? null, elementText ?? null, notes ?? null]
      )
      res.status(201).json({ id: result.insertId, message: 'Heatmap entry created successfully' })
    } catch (error) {
      console.error('Error creating heatmap entry:', error)
      res.status(500).json({ error: 'Failed to create heatmap entry' })
    }
  })

  /**
   * GET /api/monitoring/user-behavior — user behavior analytics
   */
  router.get('/user-behavior', async (req, res) => {
    try {
      const { siteId, sessionId, limit = 100 } = req.query
      if (!siteId) return res.status(400).json({ error: 'siteId is required' })
      let query = 'SELECT * FROM user_behavior WHERE site_id = ?'
      const params = [siteId]
      if (sessionId) { query += ' AND session_id = ?'; params.push(sessionId) }
      query += ' ORDER BY timestamp DESC LIMIT ?'
      params.push(parseInt(limit) || 100)
      const [rows] = await db().query(query, params)
      res.json(rows)
    } catch (error) {
      console.error('Error fetching user behavior:', error)
      res.status(500).json({ error: 'Failed to fetch user behavior' })
    }
  })

  /**
   * POST /api/monitoring/user-behavior — add user behavior entry
   */
  router.post('/user-behavior', async (req, res) => {
    try {
      const { siteId, sessionId, eventType, page, duration, notes } = req.body
      if (!siteId || !sessionId || !eventType) return res.status(400).json({ error: 'Missing required fields' })
      const [result] = await db().query(
        `INSERT INTO user_behavior (site_id, session_id, event_type, page, duration, notes, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [siteId, sessionId, eventType, page ?? null, duration ?? null, notes ?? null]
      )
      res.status(201).json({ id: result.insertId, message: 'User behavior entry created successfully' })
    } catch (error) {
      console.error('Error creating user behavior entry:', error)
      res.status(500).json({ error: 'Failed to create user behavior entry' })
    }
  })

  /**
   * GET /api/monitoring/stats/:siteId — aggregated monitoring stats for a site.
   * Always returns the full shape (zeroed when empty) so pages render cleanly.
   */
  router.get('/stats/:siteId', async (req, res) => {
    try {
      const { siteId } = req.params
      const pool = db()
      const [rankStats] = await pool.query(
        'SELECT COUNT(*) AS total_keywords, AVG(`rank`) AS avg_rank, MIN(`rank`) AS best_rank FROM rank_tracking WHERE site_id = ?',
        [siteId]
      )
      const [searchStats] = await pool.query(
        'SELECT AVG(impressions) AS avg_impressions, AVG(clicks) AS avg_clicks, AVG(ctr) AS avg_ctr FROM search_console_data WHERE site_id = ?',
        [siteId]
      )
      const [heatmapStats] = await pool.query(
        'SELECT COUNT(*) AS total_clicks, COUNT(DISTINCT page) AS pages_tracked FROM heatmap_data WHERE site_id = ?',
        [siteId]
      )
      const [behaviorStats] = await pool.query(
        'SELECT COUNT(DISTINCT session_id) AS total_sessions, COUNT(*) AS total_events FROM user_behavior WHERE site_id = ?',
        [siteId]
      )
      res.json({
        rankTracking: rankStats[0] || { total_keywords: 0, avg_rank: null, best_rank: null },
        searchConsole: searchStats[0] || { avg_impressions: null, avg_clicks: null, avg_ctr: null },
        heatmap: heatmapStats[0] || { total_clicks: 0, pages_tracked: 0 },
        userBehavior: behaviorStats[0] || { total_sessions: 0, total_events: 0 },
      })
    } catch (error) {
      console.error('Error fetching monitoring stats:', error)
      res.status(500).json({ error: 'Failed to fetch monitoring stats' })
    }
  })

  return router
}
