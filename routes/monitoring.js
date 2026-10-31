import { Router } from 'express'

/**
 * Monitoring system for application health and performance
 */
class MonitoringSystem {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,         // server (5xx) errors — the ones that matter for health
      clientErrors: 0,   // 4xx — tracked separately, not counted as "errors"
      responseTime: [],
      uptime: process.uptime(),
      startTime: Date.now()
    }
    this.routes = new Map() // routeKey -> { count, serverErrors, clientErrors, totalTime, maxTime }
    this.alerts = []
    this.lastAlertAt = {}   // alert type -> timestamp, for cooldown de-duplication
    this.alertCooldownMs = 60000 // at most one alert of a given type per minute
    this.thresholds = {
      errorRate: 0.05, // 5%
      responseTime: 1000, // 1 second
      memoryUsage: 0.9 // 90%
    }
  }

  /**
   * Record request metric
   * @param {number} responseTime - Response time in milliseconds
   * @param {number} statusCode - HTTP status code
   * @param {string} routeKey - Normalized "METHOD /path" key
   */
  recordRequest(responseTime, statusCode = 200, routeKey = null) {
    this.metrics.requests++
    const isServerError = statusCode >= 500
    const isClientError = statusCode >= 400 && statusCode < 500
    if (isServerError) this.metrics.errors++
    if (isClientError) this.metrics.clientErrors++
    this.metrics.responseTime.push(responseTime)
    if (this.metrics.responseTime.length > 1000) this.metrics.responseTime.shift()

    // Per-route aggregation (helps find slow / error-prone endpoints)
    if (routeKey) {
      const r = this.routes.get(routeKey) || { count: 0, serverErrors: 0, clientErrors: 0, totalTime: 0, maxTime: 0 }
      r.count++
      r.totalTime += responseTime
      if (responseTime > r.maxTime) r.maxTime = responseTime
      if (isServerError) r.serverErrors++
      if (isClientError) r.clientErrors++
      this.routes.set(routeKey, r)
    }

    this.checkThresholds()
  }

  /**
   * Check if metrics exceed thresholds
   */
  checkThresholds() {
    const errorRate = this.metrics.errors / Math.max(this.metrics.requests, 1)
    const avgResponseTime = this.metrics.responseTime.reduce((a, b) => a + b, 0) / Math.max(this.metrics.responseTime.length, 1)
    const memUsage = process.memoryUsage().heapUsed / process.memoryUsage().heapTotal

    if (errorRate > this.thresholds.errorRate) {
      this.createAlert('HIGH_ERROR_RATE', `Error rate: ${(errorRate * 100).toFixed(2)}%`)
    }

    if (avgResponseTime > this.thresholds.responseTime) {
      this.createAlert('SLOW_RESPONSE', `Avg response time: ${avgResponseTime.toFixed(0)}ms`)
    }

    if (memUsage > this.thresholds.memoryUsage) {
      this.createAlert('HIGH_MEMORY_USAGE', `Memory usage: ${(memUsage * 100).toFixed(2)}%`)
    }
  }

  /**
   * Create alert
   * @param {string} type - Alert type
   * @param {string} message - Alert message
   */
  createAlert(type, message) {
    // Cooldown: avoid emitting the same alert type on every request.
    const now = Date.now()
    if (this.lastAlertAt[type] && now - this.lastAlertAt[type] < this.alertCooldownMs) {
      return
    }
    this.lastAlertAt[type] = now

    const alert = {
      type,
      message,
      timestamp: new Date().toISOString(),
      severity: this.getAlertSeverity(type)
    }

    this.alerts.push(alert)

    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts.shift()
    }

    console.warn(`[ALERT] ${type}: ${message}`)
  }

  /**
   * Record a database error explicitly (for callers that catch DB failures).
   * @param {string} message - Short error description
   */
  recordDatabaseError(message = 'Database error') {
    this.createAlert('DATABASE_ERROR', message)
  }

  /**
   * Per-route metrics, sorted to surface the slowest / most error-prone routes.
   * @param {number} limit - Max routes to return
   */
  getEndpoints(limit = 20) {
    const rows = [...this.routes.entries()].map(([route, r]) => ({
      route,
      count: r.count,
      serverErrors: r.serverErrors,
      clientErrors: r.clientErrors,
      avgTime: Math.round(r.totalTime / Math.max(r.count, 1)),
      maxTime: r.maxTime,
    }))
    rows.sort((a, b) => (b.serverErrors - a.serverErrors) || (b.avgTime - a.avgTime))
    return rows.slice(0, limit)
  }

  /**
   * Get alert severity
   * @param {string} type - Alert type
   * @returns {string} Severity level
   */
  getAlertSeverity(type) {
    const severityMap = {
      'HIGH_ERROR_RATE': 'critical',
      'SLOW_RESPONSE': 'warning',
      'HIGH_MEMORY_USAGE': 'warning',
      'DATABASE_ERROR': 'critical',
      'SERVICE_DOWN': 'critical'
    }
    return severityMap[type] || 'info'
  }

  /**
   * Get current metrics
   * @returns {object} Current metrics
   */
  getMetrics() {
    const avgResponseTime = this.metrics.responseTime.length > 0
      ? this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length
      : 0

    const errorRate = this.metrics.requests > 0
      ? (this.metrics.errors / this.metrics.requests) * 100
      : 0

    const memUsage = process.memoryUsage()

    return {
      requests: this.metrics.requests,
      errors: this.metrics.errors,           // 5xx
      clientErrors: this.metrics.clientErrors, // 4xx
      errorRate: errorRate.toFixed(2) + '%',  // based on 5xx only
      avgResponseTime: avgResponseTime.toFixed(0) + 'ms',
      uptime: process.uptime(),
      memory: {
        heapUsed: (memUsage.heapUsed / 1024 / 1024).toFixed(2) + ' MB',
        heapTotal: (memUsage.heapTotal / 1024 / 1024).toFixed(2) + ' MB',
        external: (memUsage.external / 1024 / 1024).toFixed(2) + ' MB'
      },
      cpu: process.cpuUsage(),
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Get recent alerts
   * @param {number} limit - Number of alerts to return
   * @returns {array} Recent alerts
   */
  getAlerts(limit = 10) {
    return this.alerts.slice(-limit).reverse()
  }

  /**
   * Get health status
   * @returns {object} Health status
   */
  getHealth() {
    const metrics = this.getMetrics()
    const errorRate = parseFloat(metrics.errorRate)
    const avgResponseTime = parseInt(metrics.avgResponseTime)

    let status = 'healthy'
    if (errorRate > this.thresholds.errorRate * 100 || avgResponseTime > this.thresholds.responseTime) {
      status = 'degraded'
    }
    if (errorRate > this.thresholds.errorRate * 100 * 2) {
      status = 'unhealthy'
    }

    return {
      status,
      metrics,
      alerts: this.getAlerts(5)
    }
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      requests: 0,
      errors: 0,
      responseTime: [],
      uptime: process.uptime(),
      startTime: Date.now()
    }
  }
}

// Global monitoring instance
const monitoring = new MonitoringSystem()

/**
 * Monitoring middleware
 * @returns {function} Express middleware
 */
export function monitoringMiddleware() {
  // Normalize a path into a route key by collapsing numeric id segments,
  // so /api/pt/tasks/42 and /api/pt/tasks/99 aggregate as one route. Use
  // originalUrl captured at request start — req.path is rewritten by Express
  // as the request descends into mounted routers.
  const routeKey = (req) => `${req.method} ${String(req.originalUrl || req.url).split('?')[0].replace(/\/\d+(?=\/|$)/g, '/:id')}`

  return (req, res, next) => {
    const startTime = Date.now()
    const key = routeKey(req)
    let recorded = false
    const record = () => {
      if (recorded) return
      recorded = true
      monitoring.recordRequest(Date.now() - startTime, res.statusCode, key)
    }

    const originalJson = res.json.bind(res)
    res.json = function(data) { record(); return originalJson(data) }
    const originalSend = res.send.bind(res)
    res.send = function(data) { record(); return originalSend(data) }

    next()
  }
}

/**
 * Create monitoring routes
 * @returns {Router} Express router
 */
export function createMonitoringRoutes() {
  const router = Router()

  /**
   * GET /api/monitoring/health
   * Get application health status
   */
  router.get('/health', (req, res) => {
    res.json(monitoring.getHealth())
  })

  /**
   * GET /api/monitoring/metrics
   * Get current metrics
   */
  router.get('/metrics', (req, res) => {
    res.json(monitoring.getMetrics())
  })

  /**
   * GET /api/monitoring/endpoints
   * Per-route metrics (slowest / most error-prone first)
   */
  router.get('/endpoints', (req, res) => {
    const limit = parseInt(req.query.limit) || 20
    res.json({ endpoints: monitoring.getEndpoints(limit) })
  })

  /**
   * GET /api/monitoring/alerts
   * Get recent alerts
   */
  router.get('/alerts', (req, res) => {
    const limit = parseInt(req.query.limit) || 10
    res.json({
      alerts: monitoring.getAlerts(limit),
      total: monitoring.alerts.length
    })
  })

  /**
   * POST /api/monitoring/reset
   * Reset metrics (admin only)
   */
  router.post('/reset', (req, res) => {
    monitoring.reset()
    res.json({ message: 'Metrics reset' })
  })

  /**
   * GET /api/monitoring/status
   * Get quick status
   */
  router.get('/status', (req, res) => {
    const health = monitoring.getHealth()
    res.json({
      status: health.status,
      uptime: health.metrics.uptime,
      requests: health.metrics.requests,
      errors: health.metrics.errors
    })
  })

  return router
}

export default {
  MonitoringSystem,
  monitoring,
  monitoringMiddleware,
  createMonitoringRoutes
}
