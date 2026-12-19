import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { createLogger } from './logger.js'

const logger = createLogger('apiSecurity')

/**
 * API Security Module
 * Implements rate limiting, CORS, and security measures
 */

/**
 * Create per-IP rate limiter
 */
export function createIpRateLimiter(windowMs = 60000, max = 100) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.ip,
    handler: (req, res) => {
      logger.warn(`Rate limit exceeded for IP: ${req.ip}`)
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.'
        }
      })
    }
  })
}

/**
 * Create per-user rate limiter
 */
export function createUserRateLimiter(windowMs = 60000, max = 200) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id || req.ip,
    handler: (req, res) => {
      logger.warn(`Rate limit exceeded for user: ${req.user?.id || req.ip}`)
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.'
        }
      })
    }
  })
}

/**
 * Create per-endpoint rate limiter
 */
export function createEndpointRateLimiter(windowMs = 60000, max = 50) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${req.ip}:${req.path}`,
    handler: (req, res) => {
      logger.warn(`Rate limit exceeded for endpoint: ${req.path} from IP: ${req.ip}`)
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests to this endpoint. Please try again later.'
        }
      })
    }
  })
}

/**
 * Security headers middleware
 */
export function securityHeadersMiddleware(req, res, next) {
  // Set security headers
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  res.setHeader('Content-Security-Policy', "default-src 'self'")
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  next()
}

/**
 * Input sanitization middleware
 */
export function inputSanitizationMiddleware(req, res, next) {
  // Sanitize query parameters
  if (req.query) {
    for (const [key, value] of Object.entries(req.query)) {
      if (typeof value === 'string') {
        req.query[key] = sanitizeInput(value)
      }
    }
  }

  // Sanitize body parameters
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body)
  }

  next()
}

/**
 * Sanitize input string
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return input

  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .trim()
}

/**
 * Sanitize object recursively
 */
function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return obj
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item))
  }

  const sanitized = {}
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value)
    } else if (typeof value === 'object') {
      sanitized[key] = sanitizeObject(value)
    } else {
      sanitized[key] = value
    }
  }

  return sanitized
}

/**
 * CORS configuration
 */
export const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400
}

/**
 * Helmet security middleware
 */
export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:']
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
})

/**
 * Security monitoring middleware
 */
export function securityMonitoringMiddleware(req, res, next) {
  const startTime = Date.now()

  // Monitor response
  res.on('finish', () => {
    const duration = Date.now() - startTime

    // Log suspicious activity
    if (res.statusCode === 429) {
      logger.warn(`Rate limit: ${req.ip} - ${req.path}`)
    }

    if (res.statusCode === 403) {
      logger.warn(`Forbidden: ${req.ip} - ${req.path}`)
    }

    if (res.statusCode === 401) {
      logger.warn(`Unauthorized: ${req.ip} - ${req.path}`)
    }

    // Log slow requests
    if (duration > 5000) {
      logger.warn(`Slow request: ${req.path} took ${duration}ms`)
    }
  })

  next()
}

/**
 * Anomaly detection middleware
 */
export function anomalyDetectionMiddleware(req, res, next) {
  // Check for suspicious patterns
  const suspiciousPatterns = [
    /union\s+select/i,
    /drop\s+table/i,
    /insert\s+into/i,
    /delete\s+from/i,
    /exec\s*\(/i,
    /eval\s*\(/i,
    /<script/i,
    /javascript:/i
  ]

  const queryString = JSON.stringify(req.query)
  const bodyString = JSON.stringify(req.body)

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(queryString) || pattern.test(bodyString)) {
      logger.error(`Suspicious pattern detected: ${pattern} from ${req.ip}`)
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Invalid input detected'
        }
      })
    }
  }

  next()
}

/**
 * API key validation middleware
 */
export function apiKeyValidationMiddleware(req, res, next) {
  const apiKey = req.headers['x-api-key']

  if (!apiKey) {
    return next() // API key is optional
  }

  // Validate API key format
  if (!/^[a-zA-Z0-9_-]{32,}$/.test(apiKey)) {
    logger.warn(`Invalid API key format from ${req.ip}`)
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_API_KEY',
        message: 'Invalid API key format'
      }
    })
  }

  next()
}

/**
 * Request logging middleware
 */
export function requestLoggingMiddleware(req, res, next) {
  const startTime = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - startTime
    logger.info(`${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`)
  })

  next()
}

/**
 * Initialize all security middleware
 */
export function initializeSecurityMiddleware(app) {
  // Apply helmet
  app.use(helmetMiddleware)

  // Apply security headers
  app.use(securityHeadersMiddleware)

  // Apply input sanitization
  app.use(inputSanitizationMiddleware)

  // Apply anomaly detection
  app.use(anomalyDetectionMiddleware)

  // Apply API key validation
  app.use(apiKeyValidationMiddleware)

  // Apply security monitoring
  app.use(securityMonitoringMiddleware)

  // Apply request logging
  app.use(requestLoggingMiddleware)

  logger.info('Security middleware initialized')
}

export default {
  createIpRateLimiter,
  createUserRateLimiter,
  createEndpointRateLimiter,
  securityHeadersMiddleware,
  inputSanitizationMiddleware,
  corsOptions,
  helmetMiddleware,
  securityMonitoringMiddleware,
  anomalyDetectionMiddleware,
  apiKeyValidationMiddleware,
  requestLoggingMiddleware,
  initializeSecurityMiddleware
}
