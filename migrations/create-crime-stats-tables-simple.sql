-- Simple Crime Statistics Tables (without stored procedures)

-- Crime Statistics Table
CREATE TABLE IF NOT EXISTS crime_statistics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  data_id VARCHAR(255) UNIQUE NOT NULL,
  state VARCHAR(2) NOT NULL,
  year INT NOT NULL,
  crime_type VARCHAR(100) NOT NULL,
  count INT NOT NULL DEFAULT 0,
  rate DECIMAL(10, 2),
  source VARCHAR(50) DEFAULT 'api.data.gov',
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_state_year (state, year),
  INDEX idx_crime_type (crime_type),
  INDEX idx_year (year),
  INDEX idx_created_at (created_at),
  UNIQUE KEY unique_state_year_crime (state, year, crime_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cache Metadata Table
CREATE TABLE IF NOT EXISTS crime_cache (
  id INT PRIMARY KEY AUTO_INCREMENT,
  cache_key VARCHAR(255) UNIQUE NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  params JSON,
  data LONGTEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_expires_at (expires_at),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- API Sync Log Table
CREATE TABLE IF NOT EXISTS api_sync_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  endpoint VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  records_synced INT DEFAULT 0,
  records_failed INT DEFAULT 0,
  error_message TEXT,
  sync_duration_ms INT,
  request_params JSON,
  response_metadata JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_status (status),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- API Keys Table
CREATE TABLE IF NOT EXISTS api_keys (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_name VARCHAR(100) NOT NULL UNIQUE,
  encrypted_key TEXT NOT NULL,
  key_hash VARCHAR(255) NOT NULL UNIQUE,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  rotated_at TIMESTAMP,
  expires_at TIMESTAMP,
  
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- API Usage Audit Table
CREATE TABLE IF NOT EXISTS api_usage_audit (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_id INT NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  method VARCHAR(10) DEFAULT 'GET',
  status_code INT,
  response_time_ms INT,
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_key_id (key_id),
  INDEX idx_endpoint (endpoint),
  INDEX idx_created_at (created_at),
  INDEX idx_status_code (status_code),
  FOREIGN KEY (key_id) REFERENCES api_keys(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rate Limit Tracking Table
CREATE TABLE IF NOT EXISTS rate_limit_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_id INT NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  requests_count INT DEFAULT 0,
  window_start TIMESTAMP,
  window_end TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_key_id (key_id),
  INDEX idx_endpoint (endpoint),
  INDEX idx_window_end (window_end),
  UNIQUE KEY unique_key_endpoint_window (key_id, endpoint, window_start),
  FOREIGN KEY (key_id) REFERENCES api_keys(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data Sync Status Table
CREATE TABLE IF NOT EXISTS data_sync_status (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sync_job_id VARCHAR(100) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  total_records INT DEFAULT 0,
  synced_records INT DEFAULT 0,
  failed_records INT DEFAULT 0,
  progress_percent INT DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_status (status),
  INDEX idx_started_at (started_at),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
