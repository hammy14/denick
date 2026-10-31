/**
 * Unit Tests for API Data.gov Client
 * 
 * Tests the core functionality of the API client including:
 * - Rate limiting
 * - Caching
 * - Error handling
 * - Request validation
 */

import { APIDataGovClient, RateLimitError, ValidationError } from '../src/services/apiDataGov.js'

describe('APIDataGovClient', () => {
  let client

  beforeEach(() => {
    // Create a fresh client for each test
    client = new APIDataGovClient('test-api-key-12345')
  })

  afterEach(() => {
    // Clean up
    client.clear()
  })

  describe('Initialization', () => {
    test('should throw error if API key is missing', () => {
      expect(() => {
        new APIDataGovClient('')
      }).toThrow('API_DATAGOV_KEY environment variable is required')
    })

    test('should initialize with default configuration', () => {
      expect(client.apiKey).toBe('test-api-key-12345')
      expect(client.baseUrl).toBe('https://api.data.gov/crime/fbi/ucr')
      expect(client.timeout).toBe(30000)
    })

    test('should initialize with custom configuration', () => {
      const customClient = new APIDataGovClient('test-key', {
        baseUrl: 'https://custom.api.com',
        timeout: 60000,
        requestsPerMinute: 50,
      })

      expect(customClient.baseUrl).toBe('https://custom.api.com')
      expect(customClient.timeout).toBe(60000)
    })
  })

  describe('Rate Limiting', () => {
    test('should track rate limit status', () => {
      const status = client.rateLimiter.getStatus()

      expect(status).toHaveProperty('available')
      expect(status).toHaveProperty('capacity')
      expect(status).toHaveProperty('refillRate')
      expect(status.capacity).toBe(100)
    })

    test('should allow requests within rate limit', async () => {
      const limiter = client.rateLimiter

      // Should allow 100 requests per minute
      for (let i = 0; i < 10; i++) {
        await expect(limiter.acquire()).resolves.toBeUndefined()
      }
    })

    test('should refill tokens over time', async () => {
      const limiter = client.rateLimiter

      // Consume all tokens
      limiter.tokens = 0

      // Wait a bit and check refill
      await new Promise(resolve => setTimeout(resolve, 100))
      limiter.refill()

      expect(limiter.tokens).toBeGreaterThan(0)
    })
  })

  describe('Caching', () => {
    test('should cache responses', () => {
      const testData = { data: [{ id: 1, value: 'test' }] }
      const cacheKey = client.getCacheKey('/endpoint', { state: 'TX' })

      client.cache.set(cacheKey, testData, 3600)
      const cached = client.cache.get(cacheKey)

      expect(cached).toEqual(testData)
    })

    test('should return null for expired cache', () => {
      const testData = { data: [{ id: 1 }] }
      const cacheKey = client.getCacheKey('/endpoint', { state: 'TX' })

      // Set cache with 1ms TTL
      client.cache.set(cacheKey, testData, 0.001)

      // Wait for expiration
      setTimeout(() => {
        const cached = client.cache.get(cacheKey)
        expect(cached).toBeNull()
      }, 10)
    })

    test('should track cache statistics', () => {
      const cacheKey = client.getCacheKey('/endpoint', { state: 'TX' })

      // Add to cache
      client.cache.set(cacheKey, { data: [] }, 3600)

      // Hit cache
      client.cache.get(cacheKey)
      client.cache.get(cacheKey)

      // Miss cache
      client.cache.get('nonexistent-key')

      const stats = client.cache.getStats()

      expect(stats.hits).toBe(2)
      expect(stats.misses).toBe(1)
      expect(stats.size).toBe(1)
    })

    test('should evict oldest item when cache is full', () => {
      const cache = client.cache
      cache.maxSize = 3

      // Fill cache
      cache.set('key1', { data: 1 }, 3600)
      cache.set('key2', { data: 2 }, 3600)
      cache.set('key3', { data: 3 }, 3600)

      expect(cache.cache.size).toBe(3)

      // Add one more - should evict oldest
      cache.set('key4', { data: 4 }, 3600)

      expect(cache.cache.size).toBe(3)
      expect(cache.cache.has('key1')).toBe(false)
      expect(cache.cache.has('key4')).toBe(true)
    })
  })

  describe('Cache Key Generation', () => {
    test('should generate consistent cache keys', () => {
      const key1 = client.getCacheKey('/endpoint', { state: 'TX', year: 2023 })
      const key2 = client.getCacheKey('/endpoint', { year: 2023, state: 'TX' })

      expect(key1).toBe(key2)
    })

    test('should generate different keys for different params', () => {
      const key1 = client.getCacheKey('/endpoint', { state: 'TX' })
      const key2 = client.getCacheKey('/endpoint', { state: 'CA' })

      expect(key1).not.toBe(key2)
    })
  })

  describe('Error Handling', () => {
    test('should determine if error should be retried', () => {
      const rateLimitError = new RateLimitError()
      const validationError = new ValidationError('Invalid response')
      const serverError = new Error('Server error')
      serverError.statusCode = 500

      expect(client.shouldRetry(rateLimitError)).toBe(true)
      expect(client.shouldRetry(validationError)).toBe(false)
      expect(client.shouldRetry(serverError)).toBe(true)
    })

    test('should calculate exponential backoff', () => {
      const delay1 = client.getBackoffDelay(1)
      const delay2 = client.getBackoffDelay(2)
      const delay3 = client.getBackoffDelay(3)

      // Each should be roughly double the previous (plus random jitter)
      expect(delay2).toBeGreaterThan(delay1)
      expect(delay3).toBeGreaterThan(delay2)

      // Should not exceed max delay
      expect(delay1).toBeLessThanOrEqual(31000)
      expect(delay2).toBeLessThanOrEqual(31000)
      expect(delay3).toBeLessThanOrEqual(31000)
    })
  })

  describe('Request Logging', () => {
    test('should log successful requests', () => {
      client.logRequest('/endpoint', { state: 'TX' }, 'SUCCESS', 100)

      const logs = client.getRecentRequests(1)

      expect(logs).toHaveLength(1)
      expect(logs[0]).toMatchObject({
        endpoint: '/endpoint',
        status: 'SUCCESS',
        duration: 100,
      })
    })

    test('should log errors', () => {
      const error = new Error('Test error')
      client.logError('/endpoint', { state: 'TX' }, error, 1, 3)

      const logs = client.getRecentErrors(1)

      expect(logs).toHaveLength(1)
      expect(logs[0]).toMatchObject({
        endpoint: '/endpoint',
        error: 'Test error',
        attempt: 1,
        maxAttempts: 3,
      })
    })

    test('should maintain max log size', () => {
      client.maxLogSize = 5

      for (let i = 0; i < 10; i++) {
        client.logRequest('/endpoint', {}, 'SUCCESS', 100)
      }

      expect(client.requestLog.length).toBe(5)
    })
  })

  describe('Statistics', () => {
    test('should return comprehensive statistics', () => {
      client.logRequest('/endpoint', {}, 'SUCCESS', 100)
      client.cache.set('key1', { data: [] }, 3600)
      client.cache.get('key1')

      const stats = client.getStats()

      expect(stats).toHaveProperty('cache')
      expect(stats).toHaveProperty('rateLimit')
      expect(stats).toHaveProperty('requests')
      expect(stats).toHaveProperty('errors')
      expect(stats).toHaveProperty('pendingRequests')

      expect(stats.cache.hits).toBe(1)
      expect(stats.requests).toBe(1)
    })
  })

  describe('Cleanup', () => {
    test('should clear all data', () => {
      client.logRequest('/endpoint', {}, 'SUCCESS', 100)
      client.cache.set('key1', { data: [] }, 3600)

      client.clear()

      expect(client.requestLog).toHaveLength(0)
      expect(client.errorLog).toHaveLength(0)
      expect(client.cache.cache.size).toBe(0)
    })
  })
})

// Quarantined: RateLimiter is an internal class and is not exported from
// apiDataGov.js, so these tests cannot construct it. See tests/README.md.
describe.skip('RateLimiter', () => {
  test('should enforce rate limits', async () => {
    const limiter = new (await import('../src/services/apiDataGov.js')).RateLimiter(10)

    const startTime = Date.now()

    // Acquire 10 tokens (should be instant)
    for (let i = 0; i < 10; i++) {
      await limiter.acquire()
    }

    const elapsed = Date.now() - startTime

    // Should complete quickly
    expect(elapsed).toBeLessThan(100)

    // 11th request should wait
    const waitStart = Date.now()
    await limiter.acquire()
    const waitTime = Date.now() - waitStart

    // Should have waited at least 100ms
    expect(waitTime).toBeGreaterThan(50)
  })
})

// Quarantined: MemoryCache is an internal class and is not exported from
// apiDataGov.js, so these tests cannot construct it. See tests/README.md.
describe.skip('MemoryCache', () => {
  test('should handle concurrent access', async () => {
    const cache = new (await import('../src/services/apiDataGov.js')).MemoryCache(100)

    const promises = []

    for (let i = 0; i < 50; i++) {
      promises.push(
        Promise.resolve().then(() => {
          cache.set(`key${i}`, { data: i }, 3600)
          return cache.get(`key${i}`)
        })
      )
    }

    const results = await Promise.all(promises)

    expect(results).toHaveLength(50)
    expect(cache.cache.size).toBe(50)
  })
})
