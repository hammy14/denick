/**
 * In-memory cache implementation
 * Note: For production, use Redis instead
 */
class Cache {
  constructor() {
    this.store = new Map()
    this.ttls = new Map()
  }

  /**
   * Set cache value
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in milliseconds (0 = no expiry)
   */
  set(key, value, ttl = 0) {
    this.store.set(key, value)
    
    if (ttl > 0) {
      // Clear existing timeout
      if (this.ttls.has(key)) {
        clearTimeout(this.ttls.get(key))
      }
      
      // Set new timeout
      const timeout = setTimeout(() => {
        this.delete(key)
      }, ttl)
      
      this.ttls.set(key, timeout)
    }
  }

  /**
   * Get cache value
   * @param {string} key - Cache key
   * @returns {any} Cached value or undefined
   */
  get(key) {
    return this.store.get(key)
  }

  /**
   * Check if key exists
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists
   */
  has(key) {
    return this.store.has(key)
  }

  /**
   * Delete cache value
   * @param {string} key - Cache key
   */
  delete(key) {
    this.store.delete(key)
    if (this.ttls.has(key)) {
      clearTimeout(this.ttls.get(key))
      this.ttls.delete(key)
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    for (const timeout of this.ttls.values()) {
      clearTimeout(timeout)
    }
    this.store.clear()
    this.ttls.clear()
  }

  /**
   * Get cache size
   * @returns {number} Number of cached items
   */
  size() {
    return this.store.size
  }

  /**
   * Get all keys
   * @returns {array} Array of cache keys
   */
  keys() {
    return Array.from(this.store.keys())
  }
}

// Global cache instance
const cache = new Cache()

/**
 * Generate cache key from request
 * @param {object} req - Express request
 * @returns {string} Cache key
 */
export function generateCacheKey(req) {
  const method = req.method
  const path = req.path
  const query = JSON.stringify(req.query)
  // Scope the key to the authenticated identity so cached responses are never
  // shared across users/roles (req.user is set by the auth guard, which runs
  // before this middleware). Unauthenticated/public requests use 'anon'.
  const who = req.user ? `${req.user.id}:${req.user.role}` : 'anon'
  return `${method}:${path}:${query}:${who}`
}

/**
 * Cache middleware
 * @param {number} ttl - Time to live in milliseconds
 * @param {function} keyGenerator - Custom key generator function
 * @returns {function} Express middleware
 */
export function cacheMiddleware(ttl = 60000, keyGenerator = generateCacheKey) {
  return (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      // Invalidate cache entries for this resource path on writes (Task 1901 fix)
      const basePath = req.path.replace(/\/[0-9]+$/, '')
      for (const key of cache.keys()) {
        if (key.includes(basePath)) cache.delete(key)
      }
      return next()
    }

    const key = keyGenerator(req)

    // Check cache
    if (cache.has(key)) {
      const cachedData = cache.get(key)
      res.set('X-Cache', 'HIT')
      return res.json(cachedData)
    }

    // Store original json method
    const originalJson = res.json.bind(res)

    // Override json method to cache response
    res.json = function(data) {
      cache.set(key, data, ttl)
      res.set('X-Cache', 'MISS')
      return originalJson(data)
    }

    next()
  }
}

/**
 * Request deduplication middleware
 * Prevents duplicate requests from being processed simultaneously
 */
class RequestDeduplicator {
  constructor() {
    this.pending = new Map()
  }

  /**
   * Get or create pending request promise
   * @param {string} key - Request key
   * @param {function} fn - Function to execute
   * @returns {Promise} Promise that resolves when request completes
   */
  async deduplicate(key, fn) {
    if (this.pending.has(key)) {
      return this.pending.get(key)
    }

    const promise = fn()
      .finally(() => {
        this.pending.delete(key)
      })

    this.pending.set(key, promise)
    return promise
  }

  /**
   * Get pending request count
   * @returns {number} Number of pending requests
   */
  getPendingCount() {
    return this.pending.size
  }

  /**
   * Clear all pending requests
   */
  clear() {
    this.pending.clear()
  }
}

const deduplicator = new RequestDeduplicator()

/**
 * Request deduplication middleware
 * @param {function} keyGenerator - Function to generate deduplication key
 * @returns {function} Express middleware
 */
export function deduplicationMiddleware(keyGenerator = generateCacheKey) {
  return (req, res, next) => {
    // Only deduplicate GET requests
    if (req.method !== 'GET') {
      return next()
    }

    const key = keyGenerator(req)
    const originalJson = res.json.bind(res)

    res.json = function(data) {
      res.set('X-Deduplicated', 'false')
      return originalJson(data)
    }

    next()
  }
}

/**
 * Clear cache for specific pattern
 * @param {string|RegExp} pattern - Pattern to match cache keys
 */
export function clearCachePattern(pattern) {
  const keys = cache.keys()
  const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern

  for (const key of keys) {
    if (regex.test(key)) {
      cache.delete(key)
    }
  }
}

/**
 * Get cache statistics
 * @returns {object} Cache statistics
 */
export function getCacheStats() {
  return {
    size: cache.size(),
    keys: cache.keys(),
    pendingRequests: deduplicator.getPendingCount()
  }
}

export default {
  Cache,
  cache,
  generateCacheKey,
  cacheMiddleware,
  RequestDeduplicator,
  deduplicator,
  deduplicationMiddleware,
  clearCachePattern,
  getCacheStats
}
