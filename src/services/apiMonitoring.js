/**
 * API Monitoring & Analytics Service
 * 
 * Provides comprehensive monitoring, logging, and analytics for the API integration.
 * Features:
 * - Structured logging with Winston
 * - Performance metrics tracking
 * - Error rate monitoring
 * - Cache hit/miss analytics
 * - Health check endpoints
 * - Alerting rules
 */

import { createLogger, format, transports } from 'winston'

// ── Logger Configuration ──────────────────────────────────────────────────────

const logFormat = format.combine(
  format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  format.errors({ stack: true }),
  format.splat(),
  format.json()
)

export function createAPILogger(name = 'api-datagov', options = {}) {
  const isDev = process.env.NODE_ENV !== 'production'

  const logTransports = [
    new transports.Console({
      format: isDev
        ? format.combine(
            format.colorize(),
            format.printf(({ timestamp, level, message, ...meta }) => {
              const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
              return `${timestamp} [${level}] ${message} ${metaStr}`
            })
          )
        : logFormat,
    }),
  ]

  // Add file transport in production
  if (!isDev) {
    logTransports.push(
      new transports.File({
        filename: `logs/${name}-error.log`,
        level: 'error',
        format: logFormat,
      }),
      new transports.File({
        filename: `logs/${name}.log`,
        format: logFormat,
      })
    )
  }

  return createLogger({
    level: options.level || (isDev ? 'debug' : 'info'),
    format: logFormat,
    transports: logTransports,
    exceptionHandlers: [
      new transports.File({ filename: `logs/${name}-exceptions.log` }),
    ],
  })
}

// ── Metrics Collector ─────────────────────────────────────────────────────────

export class MetricsCollector {
  constructor(name = 'api-datagov') {
    this.name = name
    this.metrics = {
      requests: [],
      errors: [],
      cacheHits: 0,
      cacheMisses: 0,
      rateLimitHits: 0,
      responseTimeHistogram: [],
    }
    this.logger = createAPILogger(name)
  }

  /**
   * Record a successful request
   */
  recordRequest(endpoint, responseTime, cacheHit = false) {
    const metric = {
      timestamp: new Date(),
      endpoint,
      responseTime,
      cacheHit,
    }

    this.metrics.requests.push(metric)
    this.metrics.responseTimeHistogram.push(responseTime)

    if (cacheHit) {
      this.metrics.cacheHits++
    } else {
      this.metrics.cacheMisses++
    }

    // Keep only last 1000 requests
    if (this.metrics.requests.length > 1000) {
      this.metrics.requests.shift()
    }

    this.logger.info('API request', {
      endpoint,
      responseTime,
      cacheHit,
    })
  }

  /**
   * Record an error
   */
  recordError(endpoint, error, statusCode = 500) {
    const metric = {
      timestamp: new Date(),
      endpoint,
      error: error.message,
      code: error.code || 'UNKNOWN',
      statusCode,
    }

    this.metrics.errors.push(metric)

    // Keep only last 1000 errors
    if (this.metrics.errors.length > 1000) {
      this.metrics.errors.shift()
    }

    this.logger.error('API error', {
      endpoint,
      error: error.message,
      code: error.code,
      statusCode,
    })
  }

  /**
   * Record rate limit hit
   */
  recordRateLimitHit(endpoint) {
    this.metrics.rateLimitHits++

    this.logger.warn('Rate limit exceeded', {
      endpoint,
      totalHits: this.metrics.rateLimitHits,
    })
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics() {
    const responseTimes = this.metrics.responseTimeHistogram
    if (responseTimes.length === 0) {
      return {
        p50: 0,
        p95: 0,
        p99: 0,
        avg: 0,
        min: 0,
        max: 0,
      }
    }

    const sorted = [...responseTimes].sort((a, b) => a - b)
    const len = sorted.length

    return {
      p50: sorted[Math.floor(len * 0.5)],
      p95: sorted[Math.floor(len * 0.95)],
      p99: sorted[Math.floor(len * 0.99)],
      avg: Math.round(responseTimes.reduce((a, b) => a + b, 0) / len),
      min: sorted[0],
      max: sorted[len - 1],
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    const total = this.metrics.cacheHits + this.metrics.cacheMisses
    return {
      hits: this.metrics.cacheHits,
      misses: this.metrics.cacheMisses,
      total,
      hitRate: total > 0 ? ((this.metrics.cacheHits / total) * 100).toFixed(2) + '%' : 'N/A',
    }
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    const errors = this.metrics.errors
    const errorsByCode = {}

    errors.forEach(err => {
      errorsByCode[err.code] = (errorsByCode[err.code] || 0) + 1
    })

    const totalRequests = this.metrics.requests.length + errors.length
    const errorRate = totalRequests > 0
      ? ((errors.length / totalRequests) * 100).toFixed(2) + '%'
      : '0%'

    return {
      total: errors.length,
      errorRate,
      byCode: errorsByCode,
      recent: errors.slice(-10),
    }
  }

  /**
   * Get endpoint statistics
   */
  getEndpointStats() {
    const stats = {}

    this.metrics.requests.forEach(req => {
      if (!stats[req.endpoint]) {
        stats[req.endpoint] = {
          requests: 0,
          cacheHits: 0,
          avgResponseTime: 0,
          totalResponseTime: 0,
        }
      }

      stats[req.endpoint].requests++
      if (req.cacheHit) {
        stats[req.endpoint].cacheHits++
      }
      stats[req.endpoint].totalResponseTime += req.responseTime
    })

    // Calculate averages
    Object.keys(stats).forEach(endpoint => {
      const stat = stats[endpoint]
      stat.avgResponseTime = Math.round(stat.totalResponseTime / stat.requests)
      delete stat.totalResponseTime
    })

    return stats
  }

  /**
   * Get comprehensive health report
   */
  getHealthReport() {
    return {
      timestamp: new Date().toISOString(),
      service: this.name,
      metrics: {
        performance: this.getPerformanceMetrics(),
        cache: this.getCacheStats(),
        errors: this.getErrorStats(),
        endpoints: this.getEndpointStats(),
        rateLimitHits: this.metrics.rateLimitHits,
      },
      status: this.calculateHealthStatus(),
    }
  }

  /**
   * Calculate overall health status
   */
  calculateHealthStatus() {
    const errorStats = this.getErrorStats()
    const errorRate = parseFloat(errorStats.errorRate)

    if (errorRate > 10) return 'CRITICAL'
    if (errorRate > 5) return 'WARNING'
    if (this.metrics.rateLimitHits > 100) return 'WARNING'
    return 'HEALTHY'
  }

  /**
   * Check if alerts should be triggered
   */
  checkAlerts() {
    const alerts = []
    const errorStats = this.getErrorStats()
    const errorRate = parseFloat(errorStats.errorRate)
    const perfMetrics = this.getPerformanceMetrics()

    // Error rate alert
    if (errorRate > 10) {
      alerts.push({
        level: 'CRITICAL',
        message: `Error rate is ${errorRate}%`,
        metric: 'error_rate',
        value: errorRate,
        threshold: 10,
      })
    }

    // Response time alert
    if (perfMetrics.p95 > 5000) {
      alerts.push({
        level: 'WARNING',
        message: `P95 response time is ${perfMetrics.p95}ms`,
        metric: 'response_time_p95',
        value: perfMetrics.p95,
        threshold: 5000,
      })
    }

    // Rate limit alert
    if (this.metrics.rateLimitHits > 100) {
      alerts.push({
        level: 'WARNING',
        message: `Rate limit hits: ${this.metrics.rateLimitHits}`,
        metric: 'rate_limit_hits',
        value: this.metrics.rateLimitHits,
        threshold: 100,
      })
    }

    // Cache hit rate alert
    const cacheStats = this.getCacheStats()
    const cacheHitRate = parseFloat(cacheStats.hitRate)
    if (cacheHitRate < 30 && cacheStats.total > 100) {
      alerts.push({
        level: 'INFO',
        message: `Cache hit rate is low: ${cacheStats.hitRate}`,
        metric: 'cache_hit_rate',
        value: cacheHitRate,
        threshold: 30,
      })
    }

    return alerts
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      requests: [],
      errors: [],
      cacheHits: 0,
      cacheMisses: 0,
      rateLimitHits: 0,
      responseTimeHistogram: [],
    }
  }

  /**
   * Export metrics as JSON
   */
  export() {
    return {
      timestamp: new Date().toISOString(),
      service: this.name,
      ...this.getHealthReport(),
      alerts: this.checkAlerts(),
    }
  }
}

// ── Health Check Service ──────────────────────────────────────────────────────

export class HealthCheckService {
  constructor(apiClient, database, metricsCollector) {
    this.apiClient = apiClient
    this.database = database
    this.metrics = metricsCollector
  }

  /**
   * Perform comprehensive health check
   */
  async check() {
    const checks = {
      timestamp: new Date().toISOString(),
      api: await this.checkAPI(),
      database: await this.checkDatabase(),
      metrics: this.metrics.calculateHealthStatus(),
    }

    checks.status = this.determineOverallStatus(checks)

    return checks
  }

  /**
   * Check API client health
   */
  async checkAPI() {
    try {
      const stats = this.apiClient.getStats()
      return {
        status: 'HEALTHY',
        stats,
      }
    } catch (error) {
      return {
        status: 'UNHEALTHY',
        error: error.message,
      }
    }
  }

  /**
   * Check database connection
   */
  async checkDatabase() {
    try {
      const connection = await this.database.getConnection()
      await connection.ping()
      connection.release()

      return {
        status: 'HEALTHY',
      }
    } catch (error) {
      return {
        status: 'UNHEALTHY',
        error: error.message,
      }
    }
  }

  /**
   * Determine overall health status
   */
  determineOverallStatus(checks) {
    if (checks.api.status === 'UNHEALTHY' || checks.database.status === 'UNHEALTHY') {
      return 'UNHEALTHY'
    }

    if (checks.metrics === 'CRITICAL') {
      return 'DEGRADED'
    }

    return 'HEALTHY'
  }
}

// ── Export ────────────────────────────────────────────────────────────────────

export { createLogger, format, transports }
