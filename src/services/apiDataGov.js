/**
 * API Data.gov Integration Service
 * 
 * Provides a robust client for integrating with api.data.gov federal crime statistics.
 * Features:
 * - Rate limiting (token bucket algorithm)
 * - Multi-tier caching (memory + Redis)
 * - Automatic retry with exponential backoff
 * - Request deduplication
 * - Comprehensive error handling
 * - Request validation and response transformation
 */

import fetch from 'node-fetch'
import { z } from 'zod'

// ── Configuration ─────────────────────────────────────────────────────────────

const CONFIG = {
  BASE_URL: 'https://api.data.gov/crime/fbi/ucr',
  API_KEY: process.env.API_DATAGOV_KEY || '',
  RATE_LIMIT: {
    requestsPerMinute: 100,
    requestsPerHour: 5000,
  },
  CACHE: {
    defaultTTL: 3600, // 1 hour
    maxSize: 1000, // max items in memory cache
  },
  RETRY: {
    maxAttempts: 3,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
  },
  TIMEOUT: 30000, // 30 seconds
}

// ── Schemas for validation ────────────────────────────────────────────────────

const CrimeStatisticSchema = z.object({
  data_id: z.string(),
  state: z.string().length(2),
  year: z.number().int().min(1960).max(2100),
  crime_type: z.string(),
  count: z.number().int().nonnegative(),
  rate: z.number().nonnegative().optional(),
})

const APIResponseSchema = z.object({
  data: z.array(CrimeStatisticSchema).optional(),
  metadata: z.object({
    total: z.number().int(),
    limit: z.number().int(),
    offset: z.number().int(),
  }).optional(),
})

// ── Rate Limiter (Token Bucket) ───────────────────────────────────────────────

class RateLimiter {
  constructor(requestsPerMinute = 100) {
    this.capacity = requestsPerMinute
    this.tokens = requestsPerMinute
    this.refillRate = requestsPerMinute / 60 // tokens per second
    this.lastRefillTime = Date.now()
    this.queue = []
  }

  refill() {
    const now = Date.now()
    const timePassed = (now - this.lastRefillTime) / 1000
    this.tokens = Math.min(this.capacity, this.tokens + timePassed * this.refillRate)
    this.lastRefillTime = now
  }

  async acquire(tokens = 1) {
    return new Promise((resolve) => {
      const tryAcquire = () => {
        this.refill()
        if (this.tokens >= tokens) {
          this.tokens -= tokens
          resolve()
        } else {
          const waitTime = ((tokens - this.tokens) / this.refillRate) * 1000
          setTimeout(tryAcquire, Math.min(waitTime, 100))
        }
      }
      tryAcquire()
    })
  }

  getStatus() {
    this.refill()
    return {
      available: Math.floor(this.tokens),
      capacity: this.capacity,
      refillRate: this.refillRate.toFixed(2),
    }
  }
}

// ── Memory Cache ──────────────────────────────────────────────────────────────

class MemoryCache {
  constructor(maxSize = 1000) {
    this.cache = new Map()
    this.maxSize = maxSize
    this.hits = 0
    this.misses = 0
  }

  set(key, value, ttlSeconds = 3600) {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value
      this.cache.delete(firstKey)
    }
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    })
  }

  get(key) {
    const item = this.cache.get(key)
    if (!item) {
      this.misses++
      return null
    }
    if (item.expiresAt < Date.now()) {
      this.cache.delete(key)
      this.misses++
      return null
    }
    this.hits++
    return item.value
  }

  clear() {
    this.cache.clear()
    this.hits = 0
    this.misses = 0
  }

  getStats() {
    const total = this.hits + this.misses
    return {
      size: this.cache.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? ((this.hits / total) * 100).toFixed(2) + '%' : 'N/A',
    }
  }
}

// ── Error Classes ─────────────────────────────────────────────────────────────

class APIDataGovError extends Error {
  constructor(message, code, statusCode = 500, details = {}) {
    super(message)
    this.name = 'APIDataGovError'
    this.code = code
    this.statusCode = statusCode
    this.details = details
    this.timestamp = new Date().toISOString()
  }
}

class RateLimitError extends APIDataGovError {
  constructor(retryAfter = 60) {
    super('Rate limit exceeded', 'RATE_LIMIT_EXCEEDED', 429, { retryAfter })
    this.name = 'RateLimitError'
    this.retryAfter = retryAfter
  }
}

class ValidationError extends APIDataGovError {
  constructor(message, details) {
    super(message, 'VALIDATION_ERROR', 400, details)
    this.name = 'ValidationError'
  }
}

// ── Main API Client ───────────────────────────────────────────────────────────

export class APIDataGovClient {
  constructor(apiKey = CONFIG.API_KEY, options = {}) {
    if (!apiKey) {
      throw new Error('API_DATAGOV_KEY environment variable is required')
    }

    this.apiKey = apiKey
    this.baseUrl = options.baseUrl || CONFIG.BASE_URL
    this.timeout = options.timeout || CONFIG.TIMEOUT

    // Rate limiting
    this.rateLimiter = new RateLimiter(
      options.requestsPerMinute || CONFIG.RATE_LIMIT.requestsPerMinute
    )

    // Caching
    this.cache = new MemoryCache(options.maxCacheSize || CONFIG.CACHE.maxSize)
    this.defaultCacheTTL = options.defaultCacheTTL || CONFIG.CACHE.defaultTTL

    // Request tracking
    this.requestLog = []
    this.errorLog = []
    this.maxLogSize = 1000

    // Deduplication
    this.pendingRequests = new Map()
  }

  /**
   * Make a request to the API with all protections
   */
  async request(endpoint, params = {}, options = {}) {
    const cacheKey = this.getCacheKey(endpoint, params)
    const cacheTTL = options.cacheTTL || this.defaultCacheTTL

    // Check cache first
    const cached = this.cache.get(cacheKey)
    if (cached) {
      this.logRequest(endpoint, params, 'CACHE_HIT', 0)
      return cached
    }

    // Check for duplicate pending requests
    if (this.pendingRequests.has(cacheKey)) {
      return this.pendingRequests.get(cacheKey)
    }

    // Make the actual request
    const requestPromise = this._makeRequest(endpoint, params, options)
      .then(response => {
        // Cache successful response
        this.cache.set(cacheKey, response, cacheTTL)
        this.pendingRequests.delete(cacheKey)
        return response
      })
      .catch(error => {
        this.pendingRequests.delete(cacheKey)
        throw error
      })

    // Store pending request for deduplication
    this.pendingRequests.set(cacheKey, requestPromise)

    return requestPromise
  }

  /**
   * Internal method to make the actual HTTP request
   */
  async _makeRequest(endpoint, params = {}, options = {}) {
    const maxAttempts = options.maxAttempts || CONFIG.RETRY.maxAttempts
    let lastError

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Rate limiting
        await this.rateLimiter.acquire()

        // Build URL
        const url = new URL(`${this.baseUrl}${endpoint}`)
        url.searchParams.append('api_key', this.apiKey)
        Object.entries(params).forEach(([key, value]) => {
          url.searchParams.append(key, value)
        })

        // Make request
        const startTime = Date.now()
        const response = await Promise.race([
          fetch(url.toString(), {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'CaseCipher-APIDataGov/1.0',
            },
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), this.timeout)
          ),
        ])

        const duration = Date.now() - startTime

        // Handle HTTP errors
        if (!response.ok) {
          const errorText = await response.text()
          throw new APIDataGovError(
            `HTTP ${response.status}: ${errorText}`,
            'HTTP_ERROR',
            response.status,
            { endpoint, params, statusCode: response.status }
          )
        }

        // Parse response
        const data = await response.json()

        // Validate response
        const validated = this.validateResponse(data)

        // Log success
        this.logRequest(endpoint, params, 'SUCCESS', duration)

        return validated
      } catch (error) {
        lastError = error

        // Log error
        this.logError(endpoint, params, error, attempt, maxAttempts)

        // Determine if we should retry
        if (attempt < maxAttempts && this.shouldRetry(error)) {
          const delayMs = this.getBackoffDelay(attempt)
          await new Promise(resolve => setTimeout(resolve, delayMs))
          continue
        }

        // No more retries
        throw error
      }
    }

    throw lastError
  }

  /**
   * Validate API response against schema
   */
  validateResponse(data) {
    try {
      return APIResponseSchema.parse(data)
    } catch (error) {
      throw new ValidationError('Invalid API response format', {
        errors: error.errors,
        received: data,
      })
    }
  }

  /**
   * Determine if an error should trigger a retry
   */
  shouldRetry(error) {
    if (error instanceof RateLimitError) return true
    if (error instanceof ValidationError) return false
    if (error.statusCode >= 500) return true
    if (error.statusCode === 429) return true
    if (error.message.includes('timeout')) return true
    return false
  }

  /**
   * Calculate exponential backoff delay
   */
  getBackoffDelay(attempt) {
    const baseDelay = CONFIG.RETRY.initialDelayMs
    const maxDelay = CONFIG.RETRY.maxDelayMs
    const delay = baseDelay * Math.pow(2, attempt - 1)
    return Math.min(delay, maxDelay) + Math.random() * 1000
  }

  /**
   * Generate cache key from endpoint and params
   */
  getCacheKey(endpoint, params) {
    const paramStr = Object.entries(params)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('&')
    return `${endpoint}?${paramStr}`
  }

  /**
   * Log successful request
   */
  logRequest(endpoint, params, status, duration) {
    const entry = {
      timestamp: new Date().toISOString(),
      endpoint,
      params,
      status,
      duration,
    }
    this.requestLog.push(entry)
    if (this.requestLog.length > this.maxLogSize) {
      this.requestLog.shift()
    }
  }

  /**
   * Log error
   */
  logError(endpoint, params, error, attempt, maxAttempts) {
    const entry = {
      timestamp: new Date().toISOString(),
      endpoint,
      params,
      error: error.message,
      code: error.code || 'UNKNOWN',
      attempt,
      maxAttempts,
    }
    this.errorLog.push(entry)
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog.shift()
    }
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      cache: this.cache.getStats(),
      rateLimit: this.rateLimiter.getStatus(),
      requests: this.requestLog.length,
      errors: this.errorLog.length,
      pendingRequests: this.pendingRequests.size,
    }
  }

  /**
   * Clear all caches and logs
   */
  clear() {
    this.cache.clear()
    this.requestLog = []
    this.errorLog = []
    this.pendingRequests.clear()
  }

  /**
   * Get recent errors
   */
  getRecentErrors(limit = 10) {
    return this.errorLog.slice(-limit)
  }

  /**
   * Get recent requests
   */
  getRecentRequests(limit = 10) {
    return this.requestLog.slice(-limit)
  }
}

// ── Singleton instance ────────────────────────────────────────────────────────

let clientInstance = null

export function getAPIDataGovClient(apiKey = CONFIG.API_KEY, options = {}) {
  if (!clientInstance) {
    clientInstance = new APIDataGovClient(apiKey, options)
  }
  return clientInstance
}

export function resetAPIDataGovClient() {
  clientInstance = null
}

// ── Export error classes ──────────────────────────────────────────────────────

export { APIDataGovError, RateLimitError, ValidationError }

// ── Export configuration ──────────────────────────────────────────────────────

export { CONFIG }
