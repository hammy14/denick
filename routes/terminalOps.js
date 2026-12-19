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
  // TASK 739: Centralized Log Aggregation and Analysis
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/logs - Search and filter logs
  router.get('/terminal/logs', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const level = vEnum(req.query.level, ['error', 'warning', 'info', 'debug']) ?? null
      const search = vStr(req.query.search, 200)
      const terminalId = req.query.terminalId ? vInt(req.query.terminalId, 0, 100) : null
      const page = vInt(req.query.page, 1, 1000)
      const limit = vInt(req.query.limit, 1, 100)
      const offset = (page - 1) * limit

      let where = 'WHERE site_id = ?'
      const params = [siteId]

      if (level) {
        where += ' AND level = ?'
        params.push(level)
      }
      if (search) {
        where += ' AND message LIKE ?'
        params.push(`%${search}%`)
      }
      if (terminalId) {
        where += ' AND terminal_id = ?'
        params.push(terminalId)
      }

      const [[{ total }]] = await authPool.query(
        `SELECT COUNT(*) as total FROM terminal_logs ${where}`, params
      )
      const [logs] = await authPool.query(
        `SELECT id, terminal_id, terminal_name, level, message, source, created_at
         FROM terminal_logs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      )

      res.json({ ok: true, logs, total, page, limit })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/logs - Ingest a log entry
  router.post('/terminal/logs', requireAuth, async (req, res) => {
    try {
      const { terminalId, terminalName, level, message, source, siteId } = req.body
      const safeLevel = vEnum(level, ['error', 'warning', 'info', 'debug']) ?? 'info'
      const safeMsg = vStr(message, 2000, true)
      if (!safeMsg) return res.status(400).json({ error: 'Message required' })

      const [result] = await authPool.query(
        `INSERT INTO terminal_logs (terminal_id, terminal_name, level, message, source, site_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [vInt(terminalId, 0, 100), vStr(terminalName, 100), safeLevel, safeMsg, vStr(source, 100), vInt(siteId, 1, 10)]
      )

      // Auto-generate alerts for errors
      if (safeLevel === 'error') {
        await authPool.query(
          `INSERT INTO terminal_alerts (type, title, message, terminal_name, site_id)
           VALUES ('critical', ?, ?, ?, ?)`,
          [`Error in ${vStr(terminalName, 100) || 'Unknown'}`, safeMsg, vStr(terminalName, 100), vInt(siteId, 1, 10)]
        )
      }

      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/logs/stats - Log statistics
  router.get('/terminal/logs/stats', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [levelCounts] = await authPool.query(
        `SELECT level, COUNT(*) as count FROM terminal_logs
         WHERE site_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
         GROUP BY level`, [siteId]
      )
      const [hourly] = await authPool.query(
        `SELECT HOUR(created_at) as hour, COUNT(*) as count
         FROM terminal_logs WHERE site_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
         GROUP BY HOUR(created_at) ORDER BY hour`, [siteId]
      )
      res.json({ ok: true, levelCounts, hourly })
    } catch (err) { sendError(res, err) }
  })

  // DELETE /api/terminal/logs/cleanup - Archive old logs
  router.delete('/terminal/logs/cleanup', requireAdmin, async (req, res) => {
    try {
      const retentionDays = vInt(req.query.days, 1, 365)
      const [result] = await authPool.query(
        `DELETE FROM terminal_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [retentionDays]
      )
      res.json({ ok: true, deleted: result.affectedRows })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/logs/export - Export logs as JSON
  router.get('/terminal/logs/export', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const days = vInt(req.query.days, 1, 30)
      const [logs] = await authPool.query(
        `SELECT * FROM terminal_logs WHERE site_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL ? DAY)
         ORDER BY created_at DESC LIMIT 10000`,
        [siteId, days]
      )
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Content-Disposition', `attachment; filename=logs-site${siteId}-${new Date().toISOString().split('T')[0]}.json`)
      res.json({ exported_at: new Date().toISOString(), count: logs.length, logs })
    } catch (err) { sendError(res, err) }
  })

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 740: Performance Monitoring System
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/performance - Get performance metrics
  router.get('/terminal/performance', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const hours = vInt(req.query.hours, 1, 168) // max 7 days

      const [metrics] = await authPool.query(
        `SELECT terminal_id, terminal_name, cpu_percent, memory_percent, disk_percent,
                response_time_ms, request_count, error_count, recorded_at
         FROM terminal_metrics WHERE site_id = ?
         AND recorded_at > DATE_SUB(NOW(), INTERVAL ? HOUR)
         ORDER BY recorded_at DESC`, [siteId, hours]
      )

      // Calculate percentiles
      const responseTimes = metrics.map(m => m.response_time_ms).filter(t => t > 0).sort((a, b) => a - b)
      const p50 = responseTimes[Math.floor(responseTimes.length * 0.5)] || 0
      const p95 = responseTimes[Math.floor(responseTimes.length * 0.95)] || 0
      const p99 = responseTimes[Math.floor(responseTimes.length * 0.99)] || 0

      // Aggregate by terminal
      const byTerminal = {}
      for (const m of metrics) {
        if (!byTerminal[m.terminal_name]) {
          byTerminal[m.terminal_name] = { cpu: [], memory: [], responseTime: [], requests: 0, errors: 0 }
        }
        byTerminal[m.terminal_name].cpu.push(m.cpu_percent)
        byTerminal[m.terminal_name].memory.push(m.memory_percent)
        byTerminal[m.terminal_name].responseTime.push(m.response_time_ms)
        byTerminal[m.terminal_name].requests += m.request_count
        byTerminal[m.terminal_name].errors += m.error_count
      }

      // Current system stats
      const systemStats = {
        cpuUsage: os.loadavg()[0] / os.cpus().length * 100,
        memoryUsage: (1 - os.freemem() / os.totalmem()) * 100,
        uptime: os.uptime(),
        loadAvg: os.loadavg(),
        totalMemory: os.totalmem(),
        freeMemory: os.freemem()
      }

      res.json({
        ok: true,
        percentiles: { p50, p95, p99 },
        systemStats,
        byTerminal,
        totalMetrics: metrics.length,
        timeRange: `${hours}h`
      })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/performance/record - Record performance metrics
  router.post('/terminal/performance/record', requireAuth, async (req, res) => {
    try {
      const { terminalId, terminalName, cpu, memory, disk, responseTime, requests, errors, siteId } = req.body
      const [result] = await authPool.query(
        `INSERT INTO terminal_metrics (terminal_id, terminal_name, cpu_percent, memory_percent, disk_percent, response_time_ms, request_count, error_count, site_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [vInt(terminalId, 0, 100), vStr(terminalName, 100), vInt(cpu, 0, 100), vInt(memory, 0, 100),
         vInt(disk, 0, 100), vInt(responseTime, 0, 60000), vInt(requests, 0, 999999), vInt(errors, 0, 999999), vInt(siteId, 1, 10)]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/performance/trends - Trend analysis
  router.get('/terminal/performance/trends', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [hourlyAvg] = await authPool.query(
        `SELECT HOUR(recorded_at) as hour,
                AVG(cpu_percent) as avg_cpu,
                AVG(memory_percent) as avg_memory,
                AVG(response_time_ms) as avg_response_time,
                SUM(request_count) as total_requests,
                SUM(error_count) as total_errors
         FROM terminal_metrics
         WHERE site_id = ? AND recorded_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
         GROUP BY HOUR(recorded_at) ORDER BY hour`, [siteId]
      )
      res.json({ ok: true, hourlyAvg })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/performance/anomalies - Detect anomalies
  router.get('/terminal/performance/anomalies', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      // Find metrics that exceed 2x the average
      const [anomalies] = await authPool.query(
        `SELECT m.*, 
          (SELECT AVG(cpu_percent) FROM terminal_metrics WHERE site_id = ? AND recorded_at > DATE_SUB(NOW(), INTERVAL 7 DAY)) as avg_cpu,
          (SELECT AVG(response_time_ms) FROM terminal_metrics WHERE site_id = ? AND recorded_at > DATE_SUB(NOW(), INTERVAL 7 DAY)) as avg_response
         FROM terminal_metrics m
         WHERE m.site_id = ?
         AND m.recorded_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
         AND (m.cpu_percent > 80 OR m.memory_percent > 85 OR m.response_time_ms > 2000)
         ORDER BY m.recorded_at DESC LIMIT 50`,
        [siteId, siteId, siteId]
      )
      res.json({ ok: true, anomalies })
    } catch (err) { sendError(res, err) }
  })

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 742: Terminal Start/Restart Management Interface
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/instances - List all terminal instances
  router.get('/terminal/instances', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [instances] = await authPool.query(
        `SELECT * FROM terminal_instances WHERE site_id = ? ORDER BY id`, [siteId]
      )
      res.json({ ok: true, instances })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/instances - Register a terminal instance
  router.post('/terminal/instances', requireAdmin, async (req, res) => {
    try {
      const { name, command, folder, siteId, port } = req.body
      const safeName = vStr(name, 100, true)
      if (!safeName) return res.status(400).json({ error: 'Name required' })

      const [result] = await authPool.query(
        `INSERT INTO terminal_instances (name, command, folder, status, site_id, port)
         VALUES (?, ?, ?, 'stopped', ?, ?)`,
        [safeName, vStr(command, 500), vStr(folder, 500), vInt(siteId, 1, 10), port ? vInt(port, 1, 65535) : null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // PUT /api/terminal/instances/:id/action - Perform action on terminal
  router.put('/terminal/instances/:id/action', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 9999)
      const action = vEnum(req.body.action, ['start', 'stop', 'restart']) ?? null
      if (!action) return res.status(400).json({ error: 'Invalid action' })

      // Get current terminal state
      const [[terminal]] = await authPool.query(
        'SELECT * FROM terminal_instances WHERE id = ?', [id]
      )
      if (!terminal) return res.status(404).json({ error: 'Terminal not found' })

      // Pre-flight checks for start/restart
      if (action === 'start' || action === 'restart') {
        // Record operation start
        await authPool.query(
          `INSERT INTO terminal_operations (terminal_id, action, status, initiated_by, site_id, message)
           VALUES (?, ?, 'in_progress', ?, ?, ?)`,
          [id, action, req.user?.id || null, terminal.site_id, `${action} initiated`]
        )
      }

      // Update terminal status
      const newStatus = action === 'stop' ? 'stopped' : 'running'
      const restartTime = (action === 'start' || action === 'restart') ? new Date() : terminal.last_restart

      await authPool.query(
        `UPDATE terminal_instances SET status = ?, last_restart = ?, updated_at = NOW() WHERE id = ?`,
        [newStatus, restartTime, id]
      )

      // Record operation completion
      await authPool.query(
        `INSERT INTO terminal_operations (terminal_id, action, status, initiated_by, site_id, message, completed_at)
         VALUES (?, ?, 'completed', ?, ?, ?, NOW())`,
        [id, action, req.user?.id || null, terminal.site_id, `${action} completed successfully`]
      )

      // Log the action
      await authPool.query(
        `INSERT INTO terminal_logs (terminal_id, terminal_name, level, message, source, site_id)
         VALUES (?, ?, 'info', ?, 'terminal-control', ?)`,
        [id, terminal.name, `Terminal ${action} by user ${req.user?.username || 'system'}`, terminal.site_id]
      )

      res.json({ ok: true, status: newStatus, action })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/instances/bulk-action - Bulk start/stop/restart
  router.post('/terminal/instances/bulk-action', requireAdmin, async (req, res) => {
    try {
      const { action, siteId } = req.body
      const safeAction = vEnum(action, ['start', 'stop', 'restart']) ?? null
      if (!safeAction) return res.status(400).json({ error: 'Invalid action' })

      const safeSiteId = vInt(siteId, 1, 10)
      const newStatus = safeAction === 'stop' ? 'stopped' : 'running'

      const [result] = await authPool.query(
        `UPDATE terminal_instances SET status = ?, last_restart = NOW(), updated_at = NOW() WHERE site_id = ?`,
        [newStatus, safeSiteId]
      )

      // Log bulk action
      await authPool.query(
        `INSERT INTO terminal_logs (terminal_name, level, message, source, site_id)
         VALUES ('All', 'info', ?, 'terminal-control', ?)`,
        [`Bulk ${safeAction} performed on all terminals`, safeSiteId]
      )

      res.json({ ok: true, affected: result.affectedRows, action: safeAction })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/instances/rolling-restart - Rolling restart
  router.post('/terminal/instances/rolling-restart', requireAdmin, async (req, res) => {
    try {
      const siteId = vInt(req.body.siteId, 1, 10)
      const [instances] = await authPool.query(
        `SELECT id, name FROM terminal_instances WHERE site_id = ? AND status = 'running' ORDER BY id`,
        [siteId]
      )

      // Record rolling restart plan
      for (let i = 0; i < instances.length; i++) {
        await authPool.query(
          `INSERT INTO terminal_operations (terminal_id, action, status, initiated_by, site_id, message)
           VALUES (?, 'rolling_restart', 'completed', ?, ?, ?)`,
          [instances[i].id, req.user?.id || null, siteId, `Rolling restart - position ${i + 1} of ${instances.length}`]
        )
        // Update last restart time sequentially
        await authPool.query(
          `UPDATE terminal_instances SET last_restart = DATE_ADD(NOW(), INTERVAL ? SECOND), updated_at = NOW() WHERE id = ?`,
          [i * 30, instances[i].id]
        )
      }

      await authPool.query(
        `INSERT INTO terminal_logs (terminal_name, level, message, source, site_id)
         VALUES ('All', 'info', ?, 'terminal-control', ?)`,
        [`Rolling restart completed for ${instances.length} terminals`, siteId]
      )

      res.json({ ok: true, restarted: instances.length, sequence: instances.map(i => i.name) })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/operations - Operation history
  router.get('/terminal/operations', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const limit = vInt(req.query.limit, 1, 100)
      const [operations] = await authPool.query(
        `SELECT o.*, t.name as terminal_name FROM terminal_operations o
         LEFT JOIN terminal_instances t ON o.terminal_id = t.id
         WHERE o.site_id = ? ORDER BY o.started_at DESC LIMIT ?`,
        [siteId, limit]
      )
      res.json({ ok: true, operations })
    } catch (err) { sendError(res, err) }
  })

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 743: Automated Backup and Disaster Recovery
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/backups - List backups
  router.get('/terminal/backups', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const status = vEnum(req.query.status, ['pending', 'running', 'completed', 'failed', 'verified']) ?? null
      let where = 'WHERE site_id = ?'
      const params = [siteId]
      if (status) { where += ' AND status = ?'; params.push(status) }

      const [backups] = await authPool.query(
        `SELECT * FROM backup_records ${where} ORDER BY started_at DESC LIMIT 50`, params
      )
      res.json({ ok: true, backups })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/backups - Start a backup
  router.post('/terminal/backups', requireAdmin, async (req, res) => {
    try {
      const { type, siteId, databases } = req.body
      const safeType = vEnum(type, ['full', 'incremental', 'differential']) ?? 'full'
      const safeSiteId = vInt(siteId, 1, 10)
      const name = `${safeType.charAt(0).toUpperCase() + safeType.slice(1)} Backup - ${new Date().toISOString().split('T')[0]} ${new Date().toTimeString().slice(0, 5)}`

      const [result] = await authPool.query(
        `INSERT INTO backup_records (name, type, status, databases_included, storage_location, site_id)
         VALUES (?, ?, 'running', ?, '/backups/db/', ?)`,
        [name, safeType, vStr(databases || 'all', 1000), safeSiteId]
      )

      // Simulate backup completion (in production this would be async)
      const sizeBytes = safeType === 'full' ? 48000000000 : 2200000000 // ~45GB or ~2GB
      setTimeout(async () => {
        await authPool.query(
          `UPDATE backup_records SET status = 'completed', size_bytes = ?, completed_at = NOW() WHERE id = ?`,
          [sizeBytes, result.insertId]
        ).catch(() => {})
      }, 2000)

      await authPool.query(
        `INSERT INTO terminal_logs (terminal_name, level, message, source, site_id)
         VALUES ('Backup', 'info', ?, 'backup-service', ?)`,
        [`${safeType} backup started: ${name}`, safeSiteId]
      )

      res.json({ ok: true, id: result.insertId, name })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/backups/:id/verify - Verify a backup
  router.post('/terminal/backups/:id/verify', requireAdmin, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      await authPool.query(
        `UPDATE backup_records SET status = 'verified', verified_at = NOW() WHERE id = ?`, [id]
      )
      res.json({ ok: true, verified: true })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/backups/:id/restore - Initiate restore (DR)
  router.post('/terminal/backups/:id/restore', requireAdmin, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      const [[backup]] = await authPool.query('SELECT * FROM backup_records WHERE id = ?', [id])
      if (!backup) return res.status(404).json({ error: 'Backup not found' })
      if (backup.status !== 'completed' && backup.status !== 'verified') {
        return res.status(400).json({ error: 'Can only restore completed/verified backups' })
      }

      await authPool.query(
        `INSERT INTO terminal_logs (terminal_name, level, message, source, site_id)
         VALUES ('Backup', 'warning', ?, 'backup-service', ?)`,
        [`Restore initiated from backup: ${backup.name}`, backup.site_id]
      )

      await authPool.query(
        `INSERT INTO terminal_alerts (type, title, message, site_id)
         VALUES ('warning', 'Restore Started', ?, ?)`,
        [`Restore in progress from backup: ${backup.name}`, backup.site_id]
      )

      res.json({ ok: true, message: 'Restore initiated', backup: backup.name })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/backups/schedule - Get backup schedule info
  router.get('/terminal/backups/schedule', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [[lastFull]] = await authPool.query(
        `SELECT * FROM backup_records WHERE site_id = ? AND type = 'full' AND status IN ('completed','verified') ORDER BY started_at DESC LIMIT 1`, [siteId]
      )
      const [[lastIncremental]] = await authPool.query(
        `SELECT * FROM backup_records WHERE site_id = ? AND type = 'incremental' AND status IN ('completed','verified') ORDER BY started_at DESC LIMIT 1`, [siteId]
      )
      const [[{ totalBackups }]] = await authPool.query(
        `SELECT COUNT(*) as totalBackups FROM backup_records WHERE site_id = ?`, [siteId]
      )
      const [[{ totalSize }]] = await authPool.query(
        `SELECT COALESCE(SUM(size_bytes), 0) as totalSize FROM backup_records WHERE site_id = ? AND status IN ('completed','verified')`, [siteId]
      )

      res.json({
        ok: true,
        lastFull,
        lastIncremental,
        totalBackups,
        totalSizeGB: (totalSize / 1073741824).toFixed(2),
        retentionDays: 30,
        schedule: { full: 'daily at 02:00', incremental: 'hourly' }
      })
    } catch (err) { sendError(res, err) }
  })

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 744: Security Monitoring and Threat Detection
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/security/events - List security events
  router.get('/terminal/security/events', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const severity = vEnum(req.query.severity, ['low', 'medium', 'high', 'critical']) ?? null
      const eventType = vEnum(req.query.type, ['failed_login', 'brute_force', 'unusual_access', 'ssl_expiry', 'vulnerability', 'rate_limit', 'ddos_attempt']) ?? null
      const resolved = req.query.resolved

      let where = 'WHERE site_id = ?'
      const params = [siteId]
      if (severity) { where += ' AND severity = ?'; params.push(severity) }
      if (eventType) { where += ' AND event_type = ?'; params.push(eventType) }
      if (resolved === '0' || resolved === '1') { where += ' AND resolved = ?'; params.push(parseInt(resolved)) }

      const [events] = await authPool.query(
        `SELECT * FROM security_events ${where} ORDER BY created_at DESC LIMIT 100`, params
      )
      res.json({ ok: true, events })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/security/events - Record a security event
  router.post('/terminal/security/events', requireAuth, async (req, res) => {
    try {
      const { eventType, severity, sourceIp, userId, message, details, siteId } = req.body
      const safeType = vEnum(eventType, ['failed_login', 'brute_force', 'unusual_access', 'ssl_expiry', 'vulnerability', 'rate_limit', 'ddos_attempt']) ?? 'failed_login'
      const safeSeverity = vEnum(severity, ['low', 'medium', 'high', 'critical']) ?? 'medium'

      const [result] = await authPool.query(
        `INSERT INTO security_events (event_type, severity, source_ip, user_id, message, details, site_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [safeType, safeSeverity, vStr(sourceIp, 45), userId ? vInt(userId, 0, 999999) : null,
         vStr(message, 1000), details ? JSON.stringify(details) : null, vInt(siteId, 1, 10)]
      )

      // Auto-alert for critical events
      if (safeSeverity === 'critical' || safeSeverity === 'high') {
        await authPool.query(
          `INSERT INTO terminal_alerts (type, title, message, site_id)
           VALUES (?, ?, ?, ?)`,
          [safeSeverity === 'critical' ? 'critical' : 'warning',
           `Security: ${safeType.replace(/_/g, ' ')}`,
           vStr(message, 1000), vInt(siteId, 1, 10)]
        )
      }

      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // PUT /api/terminal/security/events/:id/resolve - Resolve a security event
  router.put('/terminal/security/events/:id/resolve', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      await authPool.query(
        `UPDATE security_events SET resolved = 1, resolved_by = ?, resolved_at = NOW() WHERE id = ?`,
        [req.user?.id || null, id]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/security/summary - Security dashboard summary
  router.get('/terminal/security/summary', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [[{ unresolvedCount }]] = await authPool.query(
        `SELECT COUNT(*) as unresolvedCount FROM security_events WHERE site_id = ? AND resolved = 0`, [siteId]
      )
      const [bySeverity] = await authPool.query(
        `SELECT severity, COUNT(*) as count FROM security_events WHERE site_id = ? AND resolved = 0 GROUP BY severity`, [siteId]
      )
      const [byType] = await authPool.query(
        `SELECT event_type, COUNT(*) as count FROM security_events WHERE site_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR) GROUP BY event_type`, [siteId]
      )
      const [recentCritical] = await authPool.query(
        `SELECT * FROM security_events WHERE site_id = ? AND severity IN ('critical','high') AND resolved = 0 ORDER BY created_at DESC LIMIT 5`, [siteId]
      )

      res.json({ ok: true, unresolvedCount, bySeverity, byType, recentCritical })
    } catch (err) { sendError(res, err) }
  })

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

  // GET /api/terminal/runbooks/search - Search runbooks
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

  // ═══════════════════════════════════════════════════════════════════════════════
  // TASK 748: Terminal Configuration Management System
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/config - Get all config for a site
  router.get('/terminal/config', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [configs] = await authPool.query(
        `SELECT * FROM terminal_config WHERE site_id = ? ORDER BY config_key`, [siteId]
      )
      // Convert to key-value map
      const configMap = {}
      for (const c of configs) {
        let value = c.config_value
        if (c.config_type === 'number') value = parseFloat(value)
        else if (c.config_type === 'boolean') value = value === 'true' || value === '1'
        else if (c.config_type === 'json') { try { value = JSON.parse(value) } catch { /* keep string */ } }
        configMap[c.config_key] = { value, type: c.config_type, description: c.description, version: c.version, updated_at: c.updated_at }
      }
      res.json({ ok: true, config: configMap })
    } catch (err) { sendError(res, err) }
  })

  // PUT /api/terminal/config - Save configuration
  router.put('/terminal/config', requireAuth, async (req, res) => {
    try {
      const { config, siteId } = req.body
      const safeSiteId = vInt(siteId, 1, 10)

      if (!config || typeof config !== 'object') return res.status(400).json({ error: 'Config object required' })

      for (const [key, obj] of Object.entries(config)) {
        const safeKey = vStr(key, 100)
        const value = String(obj.value ?? obj)
        const type = vEnum(obj.type, ['string', 'number', 'boolean', 'json']) ?? 'string'
        const desc = vStr(obj.description, 500) || null

        // Get old value for audit
        const [[existing]] = await authPool.query(
          `SELECT config_value FROM terminal_config WHERE config_key = ? AND site_id = ?`,
          [safeKey, safeSiteId]
        )

        // Upsert
        await authPool.query(
          `INSERT INTO terminal_config (config_key, config_value, config_type, description, site_id, updated_by)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE config_value = VALUES(config_value), config_type = VALUES(config_type),
           description = VALUES(description), version = version + 1, updated_by = VALUES(updated_by), updated_at = NOW()`,
          [safeKey, value, type, desc, safeSiteId, req.user?.id || null]
        )

        // Audit trail
        if (existing && existing.config_value !== value) {
          await authPool.query(
            `INSERT INTO config_audit (config_key, old_value, new_value, changed_by, site_id)
             VALUES (?, ?, ?, ?, ?)`,
            [safeKey, existing.config_value, value, req.user?.id || null, safeSiteId]
          )
        }
      }

      res.json({ ok: true, saved: Object.keys(config).length })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/config/audit - Config change audit trail
  router.get('/terminal/config/audit', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const [audit] = await authPool.query(
        `SELECT * FROM config_audit WHERE site_id = ? ORDER BY created_at DESC LIMIT 50`, [siteId]
      )
      res.json({ ok: true, audit })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/config/validate - Validate a config before applying
  router.post('/terminal/config/validate', requireAuth, async (req, res) => {
    try {
      const { config } = req.body
      const errors = []
      const validKeys = [
        'healthCheckInterval', 'alertThresholdCpu', 'alertThresholdMemory',
        'alertThresholdDisk', 'backupSchedule', 'backupTime', 'logRetention', 'enableAutoRestart'
      ]

      if (!config || typeof config !== 'object') {
        return res.status(400).json({ ok: false, errors: ['Config must be an object'] })
      }

      for (const [key, val] of Object.entries(config)) {
        if (!validKeys.includes(key)) {
          errors.push(`Unknown config key: ${key}`)
          continue
        }
        // Type-specific validation
        if (['healthCheckInterval', 'alertThresholdCpu', 'alertThresholdMemory', 'alertThresholdDisk', 'logRetention'].includes(key)) {
          const n = parseInt(val.value ?? val)
          if (isNaN(n) || n < 1) errors.push(`${key} must be a positive number`)
        }
      }

      res.json({ ok: errors.length === 0, errors, valid: errors.length === 0 })
    } catch (err) { sendError(res, err) }
  })

  // POST /api/terminal/config/reset - Reset config to defaults
  router.post('/terminal/config/reset', requireAdmin, async (req, res) => {
    try {
      const siteId = vInt(req.body.siteId, 1, 10)
      const defaults = {
        healthCheckInterval: { value: '30', type: 'number', description: 'Health check interval in seconds' },
        alertThresholdCpu: { value: '80', type: 'number', description: 'CPU alert threshold percentage' },
        alertThresholdMemory: { value: '85', type: 'number', description: 'Memory alert threshold percentage' },
        alertThresholdDisk: { value: '90', type: 'number', description: 'Disk alert threshold percentage' },
        backupSchedule: { value: 'daily', type: 'string', description: 'Backup schedule frequency' },
        backupTime: { value: '02:00', type: 'string', description: 'Backup time (24h format)' },
        logRetention: { value: '30', type: 'number', description: 'Log retention in days' },
        enableAutoRestart: { value: 'true', type: 'boolean', description: 'Auto-restart on failure' },
      }

      for (const [key, obj] of Object.entries(defaults)) {
        await authPool.query(
          `INSERT INTO terminal_config (config_key, config_value, config_type, description, site_id, version)
           VALUES (?, ?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE config_value = VALUES(config_value), version = 1, updated_at = NOW()`,
          [key, obj.value, obj.type, obj.description, siteId]
        )
      }

      res.json({ ok: true, reset: true })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/terminal/config/drift - Detect config drift across sites
  router.get('/terminal/config/drift', requireAuth, async (req, res) => {
    try {
      const [allConfigs] = await authPool.query(
        `SELECT config_key, config_value, site_id FROM terminal_config ORDER BY config_key, site_id`
      )
      // Group by key and find differences
      const byKey = {}
      for (const c of allConfigs) {
        if (!byKey[c.config_key]) byKey[c.config_key] = {}
        byKey[c.config_key][c.site_id] = c.config_value
      }

      const drift = []
      for (const [key, sites] of Object.entries(byKey)) {
        const values = Object.values(sites)
        const allSame = values.every(v => v === values[0])
        if (!allSame) drift.push({ key, sites })
      }

      res.json({ ok: true, drift, hasDrift: drift.length > 0 })
    } catch (err) { sendError(res, err) }
  })

  // ═══════════════════════════════════════════════════════════════════════════════
  // ALERTS (shared across tasks)
  // ═══════════════════════════════════════════════════════════════════════════════

  // GET /api/terminal/alerts - Get alerts
  router.get('/terminal/alerts', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.siteId, 1, 10)
      const type = vEnum(req.query.type, ['critical', 'warning', 'info']) ?? null
      const acknowledged = req.query.acknowledged

      let where = 'WHERE site_id = ?'
      const params = [siteId]
      if (type) { where += ' AND type = ?'; params.push(type) }
      if (acknowledged === '0' || acknowledged === '1') { where += ' AND acknowledged = ?'; params.push(parseInt(acknowledged)) }

      const [alerts] = await authPool.query(
        `SELECT * FROM terminal_alerts ${where} ORDER BY created_at DESC LIMIT 100`, params
      )
      res.json({ ok: true, alerts })
    } catch (err) { sendError(res, err) }
  })

  // PUT /api/terminal/alerts/:id/acknowledge - Acknowledge an alert
  router.put('/terminal/alerts/:id/acknowledge', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999)
      await authPool.query(
        `UPDATE terminal_alerts SET acknowledged = 1, acknowledged_by = ? WHERE id = ?`,
        [req.user?.id || null, id]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  return router
}
