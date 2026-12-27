import { Router } from 'express'
import { requireAuth, requireAdmin, vStr, vInt, vEnum, sendError } from './_helpers.js'
import os from 'os'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const logsDir = path.join(__dirname, '../logs')

/**
 * Terminal Operations Routes
 * Covers: Centralized Logging (739), Performance Monitoring (740),
 * Terminal Management (742), Backup & DR (743), Security Monitoring (744),
 * Database Monitoring (745), Documentation/Runbooks (746), Config Management (748)
 */
export function createTerminalOpsRoutes(pools) {
  const router = Router()
  const authPool = pools['tex7275_Auth']
  const ptPool = pools['tex7275_ProjectTracker']

  // ── Ensure tables ───────────────────────────────────────────────────────────
  async function ensureTables() {
    await authPool.query(`CREATE TABLE IF NOT EXISTS terminal_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      terminal_id INT DEFAULT NULL,
      terminal_name VARCHAR(100) DEFAULT NULL,
      level ENUM('error','warning','info','debug') DEFAULT 'info',
      message TEXT,
      source VARCHAR(100) DEFAULT NULL,
      site_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_level (level),
      INDEX idx_terminal (terminal_id),
      INDEX idx_created (created_at),
      INDEX idx_site (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS terminal_metrics (
      id INT AUTO_INCREMENT PRIMARY KEY,
      terminal_id INT DEFAULT NULL,
      terminal_name VARCHAR(100) DEFAULT NULL,
      cpu_percent FLOAT DEFAULT 0,
      memory_percent FLOAT DEFAULT 0,
      disk_percent FLOAT DEFAULT 0,
      response_time_ms INT DEFAULT 0,
      request_count INT DEFAULT 0,
      error_count INT DEFAULT 0,
      site_id INT DEFAULT NULL,
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_terminal (terminal_id),
      INDEX idx_recorded (recorded_at),
      INDEX idx_site (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS terminal_instances (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      command VARCHAR(500) DEFAULT NULL,
      folder VARCHAR(500) DEFAULT NULL,
      status ENUM('running','stopped','restarting','error') DEFAULT 'stopped',
      site_id INT DEFAULT NULL,
      last_restart TIMESTAMP NULL,
      last_health_check TIMESTAMP NULL,
      uptime_seconds INT DEFAULT 0,
      pid INT DEFAULT NULL,
      port INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_site (site_id),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS terminal_operations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      terminal_id INT DEFAULT NULL,
      action ENUM('start','stop','restart','rolling_restart','health_check') DEFAULT NULL,
      status ENUM('pending','in_progress','completed','failed') DEFAULT 'pending',
      initiated_by INT DEFAULT NULL,
      message TEXT,
      site_id INT DEFAULT NULL,
      started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP NULL,
      INDEX idx_terminal (terminal_id),
      INDEX idx_site (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS backup_records (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      type ENUM('full','incremental','differential') DEFAULT 'full',
      status ENUM('pending','running','completed','failed','verified') DEFAULT 'pending',
      size_bytes BIGINT DEFAULT 0,
      databases_included TEXT,
      storage_location VARCHAR(500) DEFAULT NULL,
      retention_days INT DEFAULT 30,
      encryption_enabled TINYINT(1) DEFAULT 1,
      verified_at TIMESTAMP NULL,
      site_id INT DEFAULT NULL,
      started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP NULL,
      INDEX idx_status (status),
      INDEX idx_site (site_id),
      INDEX idx_started (started_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS security_events (
      id INT AUTO_INCREMENT PRIMARY KEY,
      event_type ENUM('failed_login','brute_force','unusual_access','ssl_expiry','vulnerability','rate_limit','ddos_attempt') DEFAULT 'failed_login',
      severity ENUM('low','medium','high','critical') DEFAULT 'medium',
      source_ip VARCHAR(45) DEFAULT NULL,
      user_id INT DEFAULT NULL,
      message TEXT,
      details JSON DEFAULT NULL,
      resolved TINYINT(1) DEFAULT 0,
      resolved_by INT DEFAULT NULL,
      resolved_at TIMESTAMP NULL,
      site_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_type (event_type),
      INDEX idx_severity (severity),
      INDEX idx_site (site_id),
      INDEX idx_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS db_metrics (
      id INT AUTO_INCREMENT PRIMARY KEY,
      database_name VARCHAR(100) NOT NULL,
      connections_active INT DEFAULT 0,
      connections_idle INT DEFAULT 0,
      connections_queued INT DEFAULT 0,
      slow_queries INT DEFAULT 0,
      avg_query_time_ms FLOAT DEFAULT 0,
      total_queries INT DEFAULT 0,
      replication_lag_ms INT DEFAULT 0,
      table_count INT DEFAULT 0,
      total_size_mb FLOAT DEFAULT 0,
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_db (database_name),
      INDEX idx_recorded (recorded_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS runbooks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      category ENUM('startup','troubleshooting','escalation','incident','maintenance','reference') DEFAULT 'reference',
      content LONGTEXT,
      version INT DEFAULT 1,
      author_id INT DEFAULT NULL,
      site_id INT DEFAULT NULL,
      is_active TINYINT(1) DEFAULT 1,
      last_used_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_category (category),
      INDEX idx_site (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS terminal_config (
      id INT AUTO_INCREMENT PRIMARY KEY,
      config_key VARCHAR(100) NOT NULL,
      config_value TEXT,
      config_type ENUM('string','number','boolean','json') DEFAULT 'string',
      description VARCHAR(500) DEFAULT NULL,
      site_id INT DEFAULT NULL,
      version INT DEFAULT 1,
      updated_by INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uk_key_site (config_key, site_id),
      INDEX idx_site (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS config_audit (
      id INT AUTO_INCREMENT PRIMARY KEY,
      config_key VARCHAR(100) NOT NULL,
      old_value TEXT,
      new_value TEXT,
      changed_by INT DEFAULT NULL,
      site_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_key (config_key),
      INDEX idx_site (site_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})

    await authPool.query(`CREATE TABLE IF NOT EXISTS terminal_alerts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      type ENUM('critical','warning','info') DEFAULT 'info',
      title VARCHAR(255) NOT NULL,
      message TEXT,
      terminal_name VARCHAR(100) DEFAULT NULL,
      acknowledged TINYINT(1) DEFAULT 0,
      acknowledged_by INT DEFAULT NULL,
      site_id INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_type (type),
      INDEX idx_site (site_id),
      INDEX idx_ack (acknowledged)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch(() => {})
  }

  ensureTables()

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 745: Database Monitoring and Performance Optimization
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/database/metrics - Get database metrics
  router.get('/terminal/database/metrics', requireAuth, async (req, res) => {
    try {
      // Get real-time pool stats
      const DB_LIST = process.env.DB_NAMES ? process.env.DB_NAMES.split(',').map(s => s.trim()) : []
      const poolStats = DB_LIST.map(db => {
        const p = pools[db]?.pool || pools[db]
        return {
          database: db,
          active: p?._allConnections?.length ?? 0,
          idle: p?._freeConnections?.length ?? 0,
          queued: p?._connectionQueue?.length ?? 0,
          limit: parseInt(process.env.DB_CONN_LIMIT) || 2
        }
      })

      // Get recent metrics from DB
      const [recent] = await authPool.query(
        `SELECT * FROM db_metrics ORDER BY recorded_at DESC LIMIT 50`
      )

      res.json({ ok: true, poolStats, recent })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/database/metrics/record - Record DB metrics snapshot
  router.post('/terminal/database/metrics/record', requireAuth, async (req, res) => {
    try {
      const DB_LIST = process.env.DB_NAMES ? process.env.DB_NAMES.split(',').map(s => s.trim()) : []

      for (const db of DB_LIST) {
        const p = pools[db]?.pool || pools[db]
        const active = p?._allConnections?.length ?? 0
        const idle = p?._freeConnections?.length ?? 0
        const queued = p?._connectionQueue?.length ?? 0

        await authPool.query(
          `INSERT INTO db_metrics (database_name, connections_active, connections_idle, connections_queued)
           VALUES (?, ?, ?, ?)`,
          [db, active, idle, queued]
        )
      }

      res.json({ ok: true, recorded: DB_LIST.length })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/database/slow-queries - Get slow queries (simulated)
  router.get('/terminal/database/slow-queries', requireAuth, async (req, res) => {
    try {
      // Try to get slow query log from MySQL
      let slowQueries = []
      try {
        const [rows] = await authPool.query(
          `SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 20`
        )
        slowQueries = rows
      } catch {
        // Fall back to process list for active queries
        const [processes] = await authPool.query(`SHOW PROCESSLIST`)
        slowQueries = processes.filter(p => p.Time > 2).map(p => ({
          id: p.Id,
          user: p.User,
          host: p.Host,
          database: p.db,
          time: p.Time,
          state: p.State,
          query: p.Info
        }))
      }

      res.json({ ok: true, slowQueries })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/database/status - Global DB status
  router.get('/terminal/database/status', requireAuth, async (req, res) => {
    try {
      const [globalStatus] = await authPool.query(`SHOW GLOBAL STATUS WHERE Variable_name IN ('Threads_connected','Threads_running','Slow_queries','Questions','Uptime','Bytes_received','Bytes_sent')`)
      const [variables] = await authPool.query(`SHOW GLOBAL VARIABLES WHERE Variable_name IN ('max_connections','wait_timeout','long_query_time')`)

      const statusMap = {}
      for (const row of globalStatus) statusMap[row.Variable_name] = row.Value
      const varMap = {}
      for (const row of variables) varMap[row.Variable_name] = row.Value

      res.json({ ok: true, status: statusMap, variables: varMap })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/database/sizes - Database sizes
  router.get('/terminal/database/sizes', requireAuth, async (req, res) => {
    try {
      const [sizes] = await authPool.query(
        `SELECT table_schema as database_name,
                ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) as size_mb,
                COUNT(*) as table_count
         FROM information_schema.tables
         WHERE table_schema LIKE 'tex7275_%'
         GROUP BY table_schema ORDER BY size_mb DESC`
      )
      res.json({ ok: true, sizes })
    } catch (err) { sendError(res, err) }
  })

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 746: Documentation and Operational Runbooks
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/runbooks - List runbooks
  router.get('/terminal/runbooks', requireAuth, async (req, res) => {
    try {
      const siteId = req.query.siteId ? vInt(req.query.siteId, 1, 10) : null
      const category = vEnum(req.query.category, ['startup', 'troubleshooting', 'escalation', 'incident', 'maintenance', 'reference']) ?? null

      let where = 'WHERE is_active = 1'
      const params = []
      if (siteId) { where += ' AND (site_id = ? OR site_id IS NULL)'; params.push(siteId) }
      if (category) { where += ' AND category = ?'; params.push(category) }

      const [runbooks] = await authPool.query(
        `SELECT id, title, category, version, author_id, site_id, last_used_at, created_at, updated_at
         FROM runbooks ${where} ORDER BY category, title`, params
      )
      res.json({ ok: true, runbooks })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/runbooks/search - Search runbooks.
  // MUST be declared before '/runbooks/:id', or ':id' captures "search".
  router.get('/terminal/runbooks/search', requireAuth, async (req, res) => {
    try {
      const search = vStr(req.query.q, 200, true)
      if (!search) return res.status(400).json({ error: 'Search query required' })
      const [results] = await authPool.query(
        `SELECT id, title, category, version, updated_at
         FROM runbooks WHERE is_active = 1 AND (title LIKE ? OR content LIKE ?)
         ORDER BY updated_at DESC LIMIT 20`,
        [`%${search}%`, `%${search}%`]
      )
      res.json({ ok: true, results })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/runbooks/:id - Get runbook detail
  router.get('/terminal/runbooks/:id', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      const [[runbook]] = await authPool.query('SELECT * FROM runbooks WHERE id = ?', [id])
      if (!runbook) return res.status(404).json({ error: 'Runbook not found' })

      // Mark as used
      await authPool.query('UPDATE runbooks SET last_used_at = NOW() WHERE id = ?', [id])

      res.json({ ok: true, runbook })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/runbooks - Create runbook
  router.post('/terminal/runbooks', requireAuth, async (req, res) => {
    try {
      const { title, category, content, siteId } = req.body
      const safeTitle = vStr(title, 255, true)
      if (!safeTitle) return res.status(400).json({ error: 'Title required' })
      const safeCategory = vEnum(category, ['startup', 'troubleshooting', 'escalation', 'incident', 'maintenance', 'reference']) ?? 'reference'

      const [result] = await authPool.query(
        `INSERT INTO runbooks (title, category, content, author_id, site_id)
         VALUES (?, ?, ?, ?, ?)`,
        [safeTitle, safeCategory, vStr(content, 50000), req.user?.id || null, siteId ? vInt(siteId, 1, 10) : null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // PUT /api/terminal/runbooks/:id - Update runbook
  router.put('/terminal/runbooks/:id', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      const { title, category, content } = req.body

      await authPool.query(
        `UPDATE runbooks SET title = COALESCE(?, title), category = COALESCE(?, category),
         content = COALESCE(?, content), version = version + 1, updated_at = NOW() WHERE id = ?`,
        [title ? vStr(title, 255) : null,
         category ? vEnum(category, ['startup', 'troubleshooting', 'escalation', 'incident', 'maintenance', 'reference']) : null,
         content ? vStr(content, 50000) : null, id]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // DELETE /api/terminal/runbooks/:id - Soft delete runbook
  router.delete('/terminal/runbooks/:id', requireAdmin, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      await authPool.query('UPDATE runbooks SET is_active = 0 WHERE id = ?', [id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })
  return router
}
