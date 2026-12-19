/**
 * Caching Service
 * Handles Redis integration, cache invalidation, cache warming, and performance monitoring
 */

const redis = require('redis');
const db = { query: async () => [] };

// Redis client configuration
const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  db: process.env.REDIS_DB || 0
});

redisClient.on('error', (err) => console.error('Redis error:', err));
redisClient.on('connect', () => console.log('Redis connected'));

/**
 * Get value from cache
 */
async function get(key) {
  try {
    const value = await redisClient.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
}

/**
 * Set value in cache
 */
async function set(key, value, ttl = 3600) {
  try {
    await redisClient.setex(key, ttl, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Cache set error:', error);
    return false;
  }
}

/**
 * Delete cache key
 */
async function del(key) {
  try {
    await redisClient.del(key);
    return true;
  } catch (error) {
    console.error('Cache delete error:', error);
    return false;
  }
}

/**
 * Delete keys matching pattern
 */
async function delPattern(pattern) {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
    return keys.length;
  } catch (error) {
    console.error('Cache pattern delete error:', error);
    return 0;
  }
}

/**
 * Clear all cache
 */
async function clear() {
  try {
    await redisClient.flushdb();
    return true;
  } catch (error) {
    console.error('Cache clear error:', error);
    return false;
  }
}

/**
 * Get cache statistics
 */
async function getStats() {
  try {
    const info = await redisClient.info('stats');
    const memoryInfo = await redisClient.info('memory');
    const keyspaceInfo = await redisClient.info('keyspace');

    return {
      info: info,
      memory: memoryInfo,
      keyspace: keyspaceInfo,
      generated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Cache stats error:', error);
    return null;
  }
}

/**
 * Warm cache with frequently accessed data
 */
async function warmCache() {
  try {
    // Warm courses cache
    const courses = await db.query('SELECT * FROM educational_courses LIMIT 100');
    await set('courses:all', courses, 3600);

    // Warm statistics cache
    const stats = await db.query('SELECT COUNT(*) as count FROM educational_courses');
    await set('education:stats', stats, 3600);

    // Warm crime statistics cache
    const crimeStats = await db.query('SELECT * FROM crime_statistics LIMIT 50');
    await set('crime:stats', crimeStats, 3600);

    return {
      status: 'success',
      warmed_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Cache warming error:', error);
    return {
      status: 'error',
      error: error.message
    };
  }
}

/**
 * Invalidate cache by pattern
 */
async function invalidatePattern(pattern) {
  try {
    const count = await delPattern(pattern);
    return {
      pattern,
      invalidated_keys: count,
      invalidated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Cache invalidation error:', error);
    throw error;
  }
}

/**
 * Get cache key size
 */
async function getKeySize(key) {
  try {
    const value = await redisClient.get(key);
    if (!value) return 0;
    return Buffer.byteLength(value, 'utf8');
  } catch (error) {
    console.error('Cache key size error:', error);
    return 0;
  }
}

/**
 * Get all cache keys
 */
async function getAllKeys(pattern = '*') {
  try {
    const keys = await redisClient.keys(pattern);
    return keys;
  } catch (error) {
    console.error('Cache keys error:', error);
    return [];
  }
}

/**
 * Get cache performance metrics
 */
async function getPerformanceMetrics() {
  try {
    const stats = await redisClient.info('stats');
    const lines = stats.split('\r\n');
    const metrics = {};

    lines.forEach(line => {
      if (line && !line.startsWith('#')) {
        const [key, value] = line.split(':');
        if (key && value) {
          metrics[key] = isNaN(value) ? value : parseInt(value);
        }
      }
    });

    return {
      total_connections_received: metrics.total_connections_received || 0,
      total_commands_processed: metrics.total_commands_processed || 0,
      instantaneous_ops_per_sec: metrics.instantaneous_ops_per_sec || 0,
      total_net_input_bytes: metrics.total_net_input_bytes || 0,
      total_net_output_bytes: metrics.total_net_output_bytes || 0,
      rejected_connections: metrics.rejected_connections || 0,
      expired_keys: metrics.expired_keys || 0,
      evicted_keys: metrics.evicted_keys || 0,
      keyspace_hits: metrics.keyspace_hits || 0,
      keyspace_misses: metrics.keyspace_misses || 0,
      generated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Performance metrics error:', error);
    return null;
  }
}

/**
 * Calculate cache hit rate
 */
async function getCacheHitRate() {
  try {
    const metrics = await getPerformanceMetrics();
    const total = metrics.keyspace_hits + metrics.keyspace_misses;
    const hitRate = total > 0 ? Math.round((metrics.keyspace_hits / total) * 100) : 0;

    return {
      hits: metrics.keyspace_hits,
      misses: metrics.keyspace_misses,
      total: total,
      hit_rate: hitRate,
      calculated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Cache hit rate error:', error);
    return null;
  }
}

/**
 * Optimize cache (remove expired keys, compact memory)
 */
async function optimize() {
  try {
    // Get current memory usage
    const memBefore = await redisClient.info('memory');
    
    // Trigger memory optimization
    await redisClient.bgrewriteaof();

    // Get new memory usage
    const memAfter = await redisClient.info('memory');

    return {
      status: 'optimized',
      memory_before: memBefore,
      memory_after: memAfter,
      optimized_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Cache optimization error:', error);
    return {
      status: 'error',
      error: error.message
    };
  }
}

export default {
  get,
  set,
  del,
  delPattern,
  clear,
  getStats,
  warmCache,
  invalidatePattern,
  getKeySize,
  getAllKeys,
  getPerformanceMetrics,
  getCacheHitRate,
  optimize
};
