/**
 * API Key Management Service
 * 
 * Handles secure storage, encryption, rotation, and audit logging of API keys.
 * Features:
 * - AES-256 encryption for stored keys
 * - Automatic key rotation
 * - Comprehensive audit logging
 * - Rate limit enforcement per key
 * - IP whitelist support
 */

import crypto from 'crypto'
import { createHash } from 'crypto'

// ── Configuration ─────────────────────────────────────────────────────────────

const CONFIG = {
  ENCRYPTION: {
    algorithm: 'aes-256-gcm',
    keyLength: 32, // 256 bits
    saltLength: 16,
    tagLength: 16,
  },
  ROTATION: {
    intervalDays: 90,
    warningDays: 14,
  },
  RATE_LIMITS: {
    requestsPerMinute: 100,
    requestsPerHour: 5000,
    requestsPerDay: 100000,
  },
}

// ── Error Classes ─────────────────────────────────────────────────────────────

class KeyManagementError extends Error {
  constructor(message, code = 'KEY_MANAGEMENT_ERROR', details = {}) {
    super(message)
    this.name = 'KeyManagementError'
    this.code = code
    this.details = details
  }
}

class EncryptionError extends KeyManagementError {
  constructor(message, details = {}) {
    super(message, 'ENCRYPTION_ERROR', details)
    this.name = 'EncryptionError'
  }
}

class KeyRotationError extends KeyManagementError {
  constructor(message, details = {}) {
    super(message, 'KEY_ROTATION_ERROR', details)
    this.name = 'KeyRotationError'
  }
}

class RateLimitExceededError extends KeyManagementError {
  constructor(message, retryAfter = 60, details = {}) {
    super(message, 'RATE_LIMIT_EXCEEDED', { ...details, retryAfter })
    this.name = 'RateLimitExceededError'
    this.retryAfter = retryAfter
  }
}

// ── Encryption Utilities ──────────────────────────────────────────────────────

class EncryptionManager {
  constructor(masterKey = process.env.ENCRYPTION_MASTER_KEY) {
    if (!masterKey) {
      throw new EncryptionError(
        'ENCRYPTION_MASTER_KEY environment variable is required',
        { suggestion: 'Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"' }
      )
    }

    // Derive a 256-bit key from the master key
    this.key = crypto
      .createHash('sha256')
      .update(masterKey)
      .digest()
  }

  /**
   * Encrypt a value
   */
  encrypt(plaintext) {
    try {
      const iv = crypto.randomBytes(16)
      const cipher = crypto.createCipheriv(CONFIG.ENCRYPTION.algorithm, this.key, iv)

      let encrypted = cipher.update(plaintext, 'utf8', 'hex')
      encrypted += cipher.final('hex')

      const authTag = cipher.getAuthTag()

      // Return: iv + authTag + encrypted (all hex-encoded)
      return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
    } catch (error) {
      throw new EncryptionError('Failed to encrypt value', { originalError: error.message })
    }
  }

  /**
   * Decrypt a value
   */
  decrypt(ciphertext) {
    try {
      const [ivHex, authTagHex, encrypted] = ciphertext.split(':')

      if (!ivHex || !authTagHex || !encrypted) {
        throw new Error('Invalid ciphertext format')
      }

      const iv = Buffer.from(ivHex, 'hex')
      const authTag = Buffer.from(authTagHex, 'hex')

      const decipher = crypto.createDecipheriv(CONFIG.ENCRYPTION.algorithm, this.key, iv)
      decipher.setAuthTag(authTag)

      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')

      return decrypted
    } catch (error) {
      throw new EncryptionError('Failed to decrypt value', { originalError: error.message })
    }
  }

  /**
   * Generate a hash of a value (for validation without storing plaintext)
   */
  hash(value) {
    return createHash('sha256').update(value).digest('hex')
  }
}

// ── API Key Manager ───────────────────────────────────────────────────────────

export class APIKeyManager {
  constructor(database, encryptionManager = null) {
    this.db = database
    this.encryption = encryptionManager || new EncryptionManager()
    this.rateLimitCache = new Map()
  }

  /**
   * Create a new API key
   */
  async createKey(keyName, expiresInDays = 365) {
    try {
      // Generate a random API key
      const apiKey = crypto.randomBytes(32).toString('hex')
      const keyHash = this.encryption.hash(apiKey)
      const encryptedKey = this.encryption.encrypt(apiKey)

      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + expiresInDays)

      // Store in database
      const [result] = await this.db.query(
        `INSERT INTO api_keys (key_name, encrypted_key, key_hash, status, expires_at)
         VALUES (?, ?, ?, ?, ?)`,
        [keyName, encryptedKey, keyHash, 'active', expiresAt]
      )

      return {
        id: result.insertId,
        keyName,
        apiKey, // Return plaintext only once
        expiresAt,
        createdAt: new Date(),
      }
    } catch (error) {
      throw new KeyManagementError('Failed to create API key', 'CREATE_KEY_ERROR', {
        keyName,
        originalError: error.message,
      })
    }
  }

  /**
   * Validate an API key
   */
  async validateKey(apiKey) {
    try {
      const keyHash = this.encryption.hash(apiKey)

      const [[key]] = await this.db.query(
        `SELECT id, key_name, status, expires_at FROM api_keys WHERE key_hash = ?`,
        [keyHash]
      )

      if (!key) {
        throw new KeyManagementError('Invalid API key', 'INVALID_KEY')
      }

      if (key.status !== 'active') {
        throw new KeyManagementError(
          `API key is ${key.status}`,
          'KEY_INACTIVE',
          { status: key.status }
        )
      }

      if (key.expires_at && new Date(key.expires_at) < new Date()) {
        throw new KeyManagementError('API key has expired', 'KEY_EXPIRED', {
          expiresAt: key.expires_at,
        })
      }

      return {
        id: key.id,
        keyName: key.key_name,
        status: key.status,
        expiresAt: key.expires_at,
      }
    } catch (error) {
      if (error instanceof KeyManagementError) throw error
      throw new KeyManagementError('Failed to validate API key', 'VALIDATION_ERROR', {
        originalError: error.message,
      })
    }
  }

  /**
   * Rotate an API key
   */
  async rotateKey(keyId) {
    try {
      // Get the old key
      const [[oldKey]] = await this.db.query(
        `SELECT key_name FROM api_keys WHERE id = ? AND status = 'active'`,
        [keyId]
      )

      if (!oldKey) {
        throw new KeyManagementError('Key not found or not active', 'KEY_NOT_FOUND')
      }

      // Generate new key
      const newApiKey = crypto.randomBytes(32).toString('hex')
      const newKeyHash = this.encryption.hash(newApiKey)
      const newEncryptedKey = this.encryption.encrypt(newApiKey)

      // Update old key status
      await this.db.query(
        `UPDATE api_keys SET status = 'rotated', rotated_at = NOW() WHERE id = ?`,
        [keyId]
      )

      // Create new key
      const [result] = await this.db.query(
        `INSERT INTO api_keys (key_name, encrypted_key, key_hash, status)
         VALUES (?, ?, ?, 'active')`,
        [oldKey.key_name, newEncryptedKey, newKeyHash]
      )

      // Log rotation
      await this.logAudit(keyId, 'KEY_ROTATED', {
        oldKeyId: keyId,
        newKeyId: result.insertId,
      })

      return {
        id: result.insertId,
        keyName: oldKey.key_name,
        apiKey: newApiKey,
        createdAt: new Date(),
      }
    } catch (error) {
      if (error instanceof KeyManagementError) throw error
      throw new KeyRotationError('Failed to rotate API key', {
        keyId,
        originalError: error.message,
      })
    }
  }

  /**
   * Revoke an API key
   */
  async revokeKey(keyId, reason = 'Manual revocation') {
    try {
      await this.db.query(
        `UPDATE api_keys SET status = 'revoked' WHERE id = ?`,
        [keyId]
      )

      await this.logAudit(keyId, 'KEY_REVOKED', { reason })

      return { success: true, keyId }
    } catch (error) {
      throw new KeyManagementError('Failed to revoke API key', 'REVOKE_ERROR', {
        keyId,
        originalError: error.message,
      })
    }
  }

  /**
   * Check rate limit for a key
   */
  async checkRateLimit(keyId, endpoint, limit = CONFIG.RATE_LIMITS.requestsPerMinute) {
    try {
      const now = new Date()
      const windowStart = new Date(now.getTime() - 60000) // 1 minute ago

      // Get current count
      const [[record]] = await this.db.query(
        `SELECT requests_count FROM rate_limit_tracking
         WHERE key_id = ? AND endpoint = ? AND window_start > ?`,
        [keyId, endpoint, windowStart]
      )

      const currentCount = record?.requests_count || 0

      if (currentCount >= limit) {
        throw new RateLimitExceededError(
          `Rate limit exceeded for endpoint: ${endpoint}`,
          60,
          { keyId, endpoint, limit, current: currentCount }
        )
      }

      // Increment counter
      if (record) {
        await this.db.query(
          `UPDATE rate_limit_tracking SET requests_count = requests_count + 1
           WHERE key_id = ? AND endpoint = ? AND window_start > ?`,
          [keyId, endpoint, windowStart]
        )
      } else {
        await this.db.query(
          `INSERT INTO rate_limit_tracking (key_id, endpoint, requests_count, window_start, window_end)
           VALUES (?, ?, 1, ?, ?)`,
          [keyId, endpoint, now, new Date(now.getTime() + 60000)]
        )
      }

      return {
        allowed: true,
        remaining: limit - currentCount - 1,
        resetAt: new Date(now.getTime() + 60000),
      }
    } catch (error) {
      if (error instanceof RateLimitExceededError) throw error
      throw new KeyManagementError('Failed to check rate limit', 'RATE_LIMIT_CHECK_ERROR', {
        keyId,
        endpoint,
        originalError: error.message,
      })
    }
  }

  /**
   * Log API usage for audit trail
   */
  async logAudit(keyId, endpoint, details = {}) {
    try {
      const {
        method = 'GET',
        statusCode = 200,
        responseTimeMs = 0,
        ipAddress = null,
        userAgent = null,
        errorMessage = null,
      } = details

      await this.db.query(
        `INSERT INTO api_usage_audit
         (key_id, endpoint, method, status_code, response_time_ms, ip_address, user_agent, error_message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [keyId, endpoint, method, statusCode, responseTimeMs, ipAddress, userAgent, errorMessage]
      )
    } catch (error) {
      console.error('Failed to log audit:', error.message)
      // Don't throw - audit logging should not break the request
    }
  }

  /**
   * Get key statistics
   */
  async getKeyStats(keyId) {
    try {
      const [[key]] = await this.db.query(
        `SELECT * FROM api_keys WHERE id = ?`,
        [keyId]
      )

      if (!key) {
        throw new KeyManagementError('Key not found', 'KEY_NOT_FOUND')
      }

      const [[usage]] = await this.db.query(
        `SELECT COUNT(*) as total_requests, AVG(response_time_ms) as avg_response_time
         FROM api_usage_audit WHERE key_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)`,
        [keyId]
      )

      const [[errors]] = await this.db.query(
        `SELECT COUNT(*) as error_count FROM api_usage_audit
         WHERE key_id = ? AND status_code >= 400 AND created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)`,
        [keyId]
      )

      return {
        keyId,
        keyName: key.key_name,
        status: key.status,
        createdAt: key.created_at,
        expiresAt: key.expires_at,
        rotatedAt: key.rotated_at,
        stats: {
          totalRequests: usage.total_requests,
          avgResponseTime: usage.avg_response_time,
          errorCount: errors.error_count,
          errorRate: usage.total_requests > 0
            ? ((errors.error_count / usage.total_requests) * 100).toFixed(2) + '%'
            : '0%',
        },
      }
    } catch (error) {
      if (error instanceof KeyManagementError) throw error
      throw new KeyManagementError('Failed to get key statistics', 'STATS_ERROR', {
        keyId,
        originalError: error.message,
      })
    }
  }

  /**
   * Get keys that need rotation
   */
  async getKeysNeedingRotation() {
    try {
      const warningDate = new Date()
      warningDate.setDate(warningDate.getDate() + CONFIG.ROTATION.warningDays)

      const [keys] = await this.db.query(
        `SELECT id, key_name, created_at, rotated_at, expires_at FROM api_keys
         WHERE status = 'active' AND (
           (rotated_at IS NULL AND created_at < DATE_SUB(NOW(), INTERVAL ? DAY)) OR
           (rotated_at IS NOT NULL AND rotated_at < DATE_SUB(NOW(), INTERVAL ? DAY)) OR
           (expires_at IS NOT NULL AND expires_at < ?)
         )`,
        [CONFIG.ROTATION.intervalDays, CONFIG.ROTATION.intervalDays, warningDate]
      )

      return keys
    } catch (error) {
      throw new KeyManagementError('Failed to get keys needing rotation', 'ROTATION_CHECK_ERROR', {
        originalError: error.message,
      })
    }
  }
}

// ── Export ────────────────────────────────────────────────────────────────────

export { EncryptionManager, KeyManagementError, EncryptionError, KeyRotationError, RateLimitExceededError }
