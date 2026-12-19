import { createLogger } from './logger.js'

const logger = createLogger('cacheManager')

/**
 * Advanced Cache Manager
 * Handles caching with TTL, statistics, and performance monitoring
 */
class CacheManager {
  constructor(options = {}) {
    this.cache = new Map()
    this.ttls = new Map()
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      expirations: 0
    }
    this.maxSize = options.maxSize || 1000
    this.defaultTTL = options.defaultTTL || 300
  }

  /**
   * Set a value in cache
   */
  set(key, value, ttl = this.defaultTTL) {
    // Check size limit
    if (this.cache.size >= this.maxSize) {
      this.evictOldest()
    }

    this.cache.set(key, value)
    this.ttls.set(key, Date.now() + (ttl * 1000))
    this.stats.sets++

    logger.debug(`Cache SET: ${key} (TTL: ${ttl}s)`)
  }

  /**
   * Get a value from cache
   */
  get(key) {
    // Check if key exists
    if (!this.cache.has(key)) {
      this.stats.misses++
      logger.debug(`Cache MISS: ${key}`)
      return null
    }

    // Check if expired
    const expiry = this.ttls.get(key)
    if (expiry && expiry < Date.now()) {
      this.cache.delete(key)
      this.ttls.delete(key)
      this.stats.expirations++
      this.stats.misses++
      logger.debug(`Cache EXPIRED: ${key}`)
      return null
    }

    this.stats.hits++
    logger.debug(`Cache HIT: ${key}`)
    return this.cache.get(key)
  }

  /**
   * Delete a value from cache
   */
  delete(key) {
    if (this.cache.has(key)) {
      this.cache.delete(key)
      this.ttls.delete(key)
      this.stats.deletes++
      logger.debug(`Cache DELETE: ${key}`)
      return true
    }
    return false
  }

  /**
   * Clear all cache
   */
  clear() {
    const size = this.cache.size
    this.cache.clear()
    this.ttls.clear()
    logger.info(`Cache CLEARED: ${size} items removed`)
  }

  /**
   * Evict oldest item (LRU)
   */
  evictOldest() {
    let oldestKey = null
    let oldestTime = Infinity

    for (const [key, time] of this.ttls.entries()) {
      if (time < oldestTime) {
        oldestTime = time
        oldestKey = key
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey)
      this.ttls.delete(oldestKey)
      logger.debug(`Cache EVICTED: ${oldestKey}`)
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const total = this.stats.hits + this.stats.misses
    const hitRate = total > 0 ? ((this.stats.hits / total) * 100).toFixed(2) : 0

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      sets: this.stats.sets,
      deletes: this.stats.deletes,
      expirations: this.stats.expirations,
      hitRate: `${hitRate}%`,
      size: this.cache.size,
      maxSize: this.maxSize,
      memoryUsage: this.estimateMemoryUsage()
    }
  }

  /**
   * Estimate memory usage
   */
  estimateMemoryUsage() {
    let bytes = 0
    for (const [key, value] of this.cache.entries()) {
      bytes += key.length * 2 // UTF-16 encoding
      bytes += JSON.stringify(value).length * 2
    }
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      expirations: 0
    }
    logger.info('Cache statistics reset')
  }

  /**
   * Get cache size
   */
  size() {
    return this.cache.size
  }

  /**
   * Check if key exists
   */
  has(key) {
    if (!this.cache.has(key)) return false
    
    const expiry = this.ttls.get(key)
    if (expiry && expiry < Date.now()) {
      this.cache.delete(key)
      this.ttls.delete(key)
      return false
    }
    
    return true
  }

  /**
   * Get all keys
   */
  keys() {
    const keys = []
    for (const key of this.cache.keys()) {
      if (this.has(key)) {
        keys.push(key)
      }
    }
    return keys
  }

  /**
   * Get all values
   */
  values() {
    const values = []
    for (const [key, value] of this.cache.entries()) {
      if (this.has(key)) {
        values.push(value)
      }
    }
    return values
  }

  /**
   * Get all entries
   */
  entries() {
    const entries = []
    for (const [key, value] of this.cache.entries()) {
      if (this.has(key)) {
        entries.push([key, value])
      }
    }
    return entries
  }
}

// Create global cache manager instance
export const globalCache = new CacheManager({
  maxSize: 10000,
  defaultTTL: 300
})

export default CacheManager
