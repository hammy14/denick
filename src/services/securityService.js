/**
 * Security & API Key Management Service
 * Handles API key generation, rotation, permission management, audit logging, and threat detection
 */

const db = { query: async () => [] };
const cache = { get: async () => null, set: async () => {}, del: async () => {} };
import crypto from "crypto"

const CACHE_TTL = 3600; // 1 hour

/**
 * Generate new API key
 */
async function generateAPIKey(userId, name, permissions = []) {
  const keyId = `key_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const keySecret = crypto.randomBytes(32).toString('hex');
  const keyHash = crypto.createHash('sha256').update(keySecret).digest('hex');

  const query = `
    INSERT INTO api_keys (
      key_id, user_id, name, key_hash, permissions, status, created_at
    ) VALUES (?, ?, ?, ?, ?, 'active', NOW())
  `;

  await db.query(query, [
    keyId,
    userId,
    name,
    keyHash,
    JSON.stringify(permissions)
  ]);

  // Log key generation
  await logAuditEvent(userId, 'api_key_generated', {
    key_id: keyId,
    name: name
  });

  // Clear cache
  await cache.del(`user:${userId}:keys`);

  return {
    key_id: keyId,
    key_secret: keySecret, // Only shown once
    name: name,
    created_at: new Date().toISOString()
  };
}

/**
 * Get user's API keys
 */
async function getUserKeys(userId) {
  const cacheKey = `user:${userId}:keys`;
  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const keys = await db.query(
    'SELECT key_id, name, status, created_at, last_used_at FROM api_keys WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );

  const result = {
    user_id: userId,
    keys,
    count: keys.length,
    generated_at: new Date().toISOString()
  };

  await cache.set(cacheKey, result, CACHE_TTL);
  return result;
}

/**
 * Validate API key
 */
async function validateAPIKey(keySecret) {
  const keyHash = crypto.createHash('sha256').update(keySecret).digest('hex');

  const keys = await db.query(
    'SELECT * FROM api_keys WHERE key_hash = ? AND status = "active"',
    [keyHash]
  );

  if (keys.length === 0) {
    return null;
  }

  const key = keys[0];

  // Update last used timestamp
  await db.query(
    'UPDATE api_keys SET last_used_at = NOW() WHERE key_id = ?',
    [key.key_id]
  );

  return {
    key_id: key.key_id,
    user_id: key.user_id,
    permissions: JSON.parse(key.permissions || '[]')
  };
}

/**
 * Rotate API key
 */
async function rotateAPIKey(keyId) {
  const keys = await db.query(
    'SELECT * FROM api_keys WHERE key_id = ?',
    [keyId]
  );

  if (keys.length === 0) {
    throw new Error('API key not found');
  }

  const oldKey = keys[0];

  // Generate new key
  const newKeySecret = crypto.randomBytes(32).toString('hex');
  const newKeyHash = crypto.createHash('sha256').update(newKeySecret).digest('hex');

  // Update key
  await db.query(
    'UPDATE api_keys SET key_hash = ?, rotated_at = NOW() WHERE key_id = ?',
    [newKeyHash, keyId]
  );

  // Log rotation
  await logAuditEvent(oldKey.user_id, 'api_key_rotated', {
    key_id: keyId,
    name: oldKey.name
  });

  // Clear cache
  await cache.del(`user:${oldKey.user_id}:keys`);

  return {
    key_id: keyId,
    new_key_secret: newKeySecret,
    rotated_at: new Date().toISOString()
  };
}

/**
 * Revoke API key
 */
async function revokeAPIKey(keyId) {
  const keys = await db.query(
    'SELECT * FROM api_keys WHERE key_id = ?',
    [keyId]
  );

  if (keys.length === 0) {
    throw new Error('API key not found');
  }

  const key = keys[0];

  // Update key status
  await db.query(
    'UPDATE api_keys SET status = "revoked", revoked_at = NOW() WHERE key_id = ?',
    [keyId]
  );

  // Log revocation
  await logAuditEvent(key.user_id, 'api_key_revoked', {
    key_id: keyId,
    name: key.name
  });

  // Clear cache
  await cache.del(`user:${key.user_id}:keys`);

  return {
    key_id: keyId,
    status: 'revoked',
    revoked_at: new Date().toISOString()
  };
}

/**
 * Update API key permissions
 */
async function updateKeyPermissions(keyId, permissions) {
  const keys = await db.query(
    'SELECT * FROM api_keys WHERE key_id = ?',
    [keyId]
  );

  if (keys.length === 0) {
    throw new Error('API key not found');
  }

  const key = keys[0];

  // Update permissions
  await db.query(
    'UPDATE api_keys SET permissions = ? WHERE key_id = ?',
    [JSON.stringify(permissions), keyId]
  );

  // Log permission change
  await logAuditEvent(key.user_id, 'api_key_permissions_updated', {
    key_id: keyId,
    permissions: permissions
  });

  // Clear cache
  await cache.del(`user:${key.user_id}:keys`);

  return {
    key_id: keyId,
    permissions: permissions,
    updated_at: new Date().toISOString()
  };
}

/**
 * Log audit event
 */
async function logAuditEvent(userId, eventType, details = {}) {
  const eventId = `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const query = `
    INSERT INTO security_audit_logs (
      event_id, user_id, event_type, details, created_at
    ) VALUES (?, ?, ?, ?, NOW())
  `;

  await db.query(query, [
    eventId,
    userId,
    eventType,
    JSON.stringify(details)
  ]);

  // Clear cache
  await cache.del(`user:${userId}:audit`);

  return eventId;
}

/**
 * Get audit log
 */
async function getAuditLog(userId, filters = {}) {
  const { limit = 50, offset = 0, eventType = 'all' } = filters;

  let query = 'SELECT * FROM security_audit_logs WHERE user_id = ?';
  const params = [userId];

  if (eventType !== 'all') {
    query += ' AND event_type = ?';
    params.push(eventType);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const logs = await db.query(query, params);
  const countResult = await db.query(
    eventType !== 'all'
      ? 'SELECT COUNT(*) as count FROM security_audit_logs WHERE user_id = ? AND event_type = ?'
      : 'SELECT COUNT(*) as count FROM security_audit_logs WHERE user_id = ?',
    eventType !== 'all' ? [userId, eventType] : [userId]
  );

  return {
    user_id: userId,
    logs,
    count: countResult[0].count,
    limit,
    offset,
    generated_at: new Date().toISOString()
  };
}

/**
 * Detect suspicious activity
 */
async function detectThreat(userId, activityType, metadata = {}) {
  // Check for brute force attempts
  const recentAttempts = await db.query(
    `SELECT COUNT(*) as count FROM security_audit_logs 
     WHERE user_id = ? AND event_type = ? AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)`,
    [userId, activityType]
  );

  if (recentAttempts[0].count > 10) {
    // Log threat
    await logAuditEvent(userId, 'threat_detected', {
      threat_type: 'brute_force',
      activity_type: activityType,
      attempts: recentAttempts[0].count,
      metadata: metadata
    });

    return {
      threat_detected: true,
      threat_type: 'brute_force',
      severity: 'high'
    };
  }

  // Check for unusual access patterns
  const unusualAccess = await db.query(
    `SELECT COUNT(*) as count FROM security_audit_logs 
     WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)`,
    [userId]
  );

  if (unusualAccess[0].count > 100) {
    await logAuditEvent(userId, 'threat_detected', {
      threat_type: 'unusual_activity',
      activity_count: unusualAccess[0].count,
      metadata: metadata
    });

    return {
      threat_detected: true,
      threat_type: 'unusual_activity',
      severity: 'medium'
    };
  }

  return {
    threat_detected: false
  };
}

/**
 * Get security statistics
 */
async function getSecurityStats() {
  const cacheKey = 'security:stats';
  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const stats = {};

  // Total API keys
  const keysResult = await db.query(
    'SELECT COUNT(*) as count FROM api_keys'
  );
  stats.total_api_keys = keysResult[0].count;

  // Active API keys
  const activeResult = await db.query(
    'SELECT COUNT(*) as count FROM api_keys WHERE status = "active"'
  );
  stats.active_api_keys = activeResult[0].count;

  // Revoked API keys
  const revokedResult = await db.query(
    'SELECT COUNT(*) as count FROM api_keys WHERE status = "revoked"'
  );
  stats.revoked_api_keys = revokedResult[0].count;

  // Total audit events
  const eventsResult = await db.query(
    'SELECT COUNT(*) as count FROM security_audit_logs'
  );
  stats.total_audit_events = eventsResult[0].count;

  // Threats detected (last 24 hours)
  const threatsResult = await db.query(
    'SELECT COUNT(*) as count FROM security_audit_logs WHERE event_type = "threat_detected" AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)'
  );
  stats.threats_detected_24h = threatsResult[0].count;

  // Keys rotated (last 30 days)
  const rotatedResult = await db.query(
    'SELECT COUNT(*) as count FROM api_keys WHERE rotated_at > DATE_SUB(NOW(), INTERVAL 30 DAY)'
  );
  stats.keys_rotated_30d = rotatedResult[0].count;

  stats.generated_at = new Date().toISOString();

  await cache.set(cacheKey, stats, CACHE_TTL);
  return stats;
}

export default {
  generateAPIKey,
  getUserKeys,
  validateAPIKey,
  rotateAPIKey,
  revokeAPIKey,
  updateKeyPermissions,
  logAuditEvent,
  getAuditLog,
  detectThreat,
  getSecurityStats
};
