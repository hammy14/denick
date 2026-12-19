-- ── API Data.gov Integration Database Schema ──────────────────────────────────
-- 
-- This migration creates the necessary tables for storing federal crime statistics
-- from api.data.gov and managing the integration infrastructure.
--
-- Created: 2026-05-16
-- Project: CaseCipher - api.data.gov Integration (Project 52)

-- ── Crime Statistics Table ────────────────────────────────────────────────────
-- Stores the main crime statistics data from api.data.gov
CREATE TABLE IF NOT EXISTS crime_statistics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  data_id VARCHAR(255) UNIQUE NOT NULL COMMENT 'Unique identifier from API',
  state VARCHAR(2) NOT NULL COMMENT 'State abbreviation (e.g., TX, CA)',
  year INT NOT NULL COMMENT 'Year of the data',
  crime_type VARCHAR(100) NOT NULL COMMENT 'Type of crime (e.g., violent_crime, property_crime)',
  count INT NOT NULL DEFAULT 0 COMMENT 'Number of crimes reported',
  rate DECIMAL(10, 2) COMMENT 'Crime rate per 100,000 population',
  source VARCHAR(50) DEFAULT 'api.data.gov' COMMENT 'Data source',
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update time',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation time',
  
  -- Indexes for common queries
  INDEX idx_state_year (state, year),
  INDEX idx_crime_type (crime_type),
  INDEX idx_year (year),
  INDEX idx_created_at (created_at),
  UNIQUE KEY unique_state_year_crime (state, year, crime_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Federal crime statistics from api.data.gov';

-- ── Cache Metadata Table ──────────────────────────────────────────────────────
-- Stores cache entries for API responses to reduce API calls
CREATE TABLE IF NOT EXISTS crime_cache (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cache_key VARCHAR(255) UNIQUE NOT NULL COMMENT 'Cache key (hash of endpoint + params)',
  endpoint VARCHAR(255) NOT NULL COMMENT 'API endpoint',
  params JSON COMMENT 'Query parameters',
  data LONGTEXT NOT NULL COMMENT 'Cached response data (JSON)',
  expires_at TIMESTAMP NOT NULL COMMENT 'Cache expiration time',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Cache creation time',
  
  -- Indexes for cache management
  INDEX idx_expires_at (expires_at),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Cache for API responses to reduce API calls';

-- ── API Sync Log Table ────────────────────────────────────────────────────────
-- Tracks all API synchronization operations for monitoring and debugging
CREATE TABLE IF NOT EXISTS api_sync_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  endpoint VARCHAR(255) NOT NULL COMMENT 'API endpoint that was called',
  status VARCHAR(50) NOT NULL COMMENT 'Sync status (success, error, partial)',
  records_synced INT DEFAULT 0 COMMENT 'Number of records successfully synced',
  records_failed INT DEFAULT 0 COMMENT 'Number of records that failed',
  error_message TEXT COMMENT 'Error message if sync failed',
  sync_duration_ms INT COMMENT 'Duration of sync operation in milliseconds',
  request_params JSON COMMENT 'Parameters sent to API',
  response_metadata JSON COMMENT 'Metadata from API response',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Sync operation time',
  
  -- Indexes for log queries
  INDEX idx_status (status),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at),
  INDEX idx_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Log of all API synchronization operations';

-- ── API Key Management Table ──────────────────────────────────────────────────
-- Stores encrypted API keys and rotation history
CREATE TABLE IF NOT EXISTS api_keys (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_name VARCHAR(100) NOT NULL UNIQUE COMMENT 'Name of the API key',
  encrypted_key TEXT NOT NULL COMMENT 'Encrypted API key',
  key_hash VARCHAR(255) NOT NULL UNIQUE COMMENT 'Hash of the key for validation',
  status VARCHAR(50) DEFAULT 'active' COMMENT 'Key status (active, rotated, revoked)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Key creation time',
  rotated_at TIMESTAMP COMMENT 'Last rotation time',
  expires_at TIMESTAMP COMMENT 'Key expiration time',
  
  -- Indexes
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Encrypted API keys and rotation history';

-- ── API Usage Audit Log Table ─────────────────────────────────────────────────
-- Tracks all API key usage for security and compliance
CREATE TABLE IF NOT EXISTS api_usage_audit (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_id INT NOT NULL COMMENT 'Reference to api_keys table',
  endpoint VARCHAR(255) NOT NULL COMMENT 'API endpoint called',
  method VARCHAR(10) DEFAULT 'GET' COMMENT 'HTTP method',
  status_code INT COMMENT 'HTTP response status code',
  response_time_ms INT COMMENT 'Response time in milliseconds',
  ip_address VARCHAR(45) COMMENT 'IP address of the request',
  user_agent VARCHAR(255) COMMENT 'User agent of the request',
  error_message TEXT COMMENT 'Error message if request failed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Request time',
  
  -- Indexes
  INDEX idx_key_id (key_id),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at),
  INDEX idx_status_code (status_code),
  FOREIGN KEY (key_id) REFERENCES api_keys(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Audit log for API key usage';

-- ── Rate Limit Tracking Table ─────────────────────────────────────────────────
-- Tracks rate limit usage per API key
CREATE TABLE IF NOT EXISTS rate_limit_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_id INT NOT NULL COMMENT 'Reference to api_keys table',
  endpoint VARCHAR(255) NOT NULL COMMENT 'API endpoint',
  requests_count INT DEFAULT 0 COMMENT 'Number of requests in current window',
  window_start TIMESTAMP COMMENT 'Start of the current rate limit window',
  window_end TIMESTAMP COMMENT 'End of the current rate limit window',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_key_id (key_id),
  INDEX idx_endpoint (endpoint),
  INDEX idx_window_end (window_end),
  UNIQUE KEY unique_key_endpoint_window (key_id, endpoint, window_start),
  FOREIGN KEY (key_id) REFERENCES api_keys(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Rate limit tracking per API key and endpoint';

-- ── Data Sync Status Table ────────────────────────────────────────────────────
-- Tracks the status of ongoing data synchronization jobs
CREATE TABLE IF NOT EXISTS data_sync_status (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sync_job_id VARCHAR(100) UNIQUE NOT NULL COMMENT 'Unique sync job identifier',
  status VARCHAR(50) DEFAULT 'pending' COMMENT 'Job status (pending, running, completed, failed)',
  total_records INT DEFAULT 0 COMMENT 'Total records to sync',
  synced_records INT DEFAULT 0 COMMENT 'Records successfully synced',
  failed_records INT DEFAULT 0 COMMENT 'Records that failed to sync',
  progress_percent INT DEFAULT 0 COMMENT 'Progress percentage (0-100)',
  error_message TEXT COMMENT 'Error message if job failed',
  started_at TIMESTAMP COMMENT 'Job start time',
  completed_at TIMESTAMP COMMENT 'Job completion time',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_status (status),
  INDEX idx_started_at (started_at),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Status tracking for data synchronization jobs';

-- ── Cleanup Procedure for Expired Cache ───────────────────────────────────────
-- Removes expired cache entries automatically
DELIMITER //

CREATE PROCEDURE IF NOT EXISTS cleanup_expired_cache()
BEGIN
  DELETE FROM crime_cache WHERE expires_at < NOW();
  DELETE FROM rate_limit_tracking WHERE window_end < NOW();
END //

DELIMITER ;

-- ── Schedule cleanup job (runs daily at 2 AM) ─────────────────────────────────
-- Note: This requires EVENT privilege. Run manually if needed:
-- CREATE EVENT IF NOT EXISTS cleanup_cache_event
-- ON SCHEDULE EVERY 1 DAY
-- STARTS CURRENT_TIMESTAMP + INTERVAL 2 HOUR
-- DO CALL cleanup_expired_cache();

-- ── Summary ───────────────────────────────────────────────────────────────────
-- Tables created:
-- 1. crime_statistics - Main data storage (indexed for performance)
-- 2. crime_cache - Response caching (with expiration)
-- 3. api_sync_log - Sync operation tracking
-- 4. api_keys - Encrypted key storage
-- 5. api_usage_audit - Security audit trail
-- 6. rate_limit_tracking - Rate limit enforcement
-- 7. data_sync_status - Job status tracking
--
-- All tables use utf8mb4 for full Unicode support
-- All tables have appropriate indexes for common queries
-- Foreign keys ensure referential integrity
