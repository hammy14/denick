-- Content Calendar Table
CREATE TABLE IF NOT EXISTS content_calendar (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content_type ENUM('blog', 'video', 'infographic', 'webinar', 'social', 'email', 'guide', 'case-study', 'whitepaper', 'podcast') NOT NULL,
  publish_date DATETIME NOT NULL,
  status ENUM('draft', 'planned', 'scheduled', 'published', 'archived') DEFAULT 'draft',
  category VARCHAR(100),
  keywords VARCHAR(500),
  target_audience VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_publish_date (publish_date),
  INDEX idx_status (status),
  INDEX idx_content_type (content_type),
  INDEX idx_category (category)
);

-- Content Repurposing Table
CREATE TABLE IF NOT EXISTS content_repurposing (
  id INT PRIMARY KEY AUTO_INCREMENT,
  original_content_id INT,
  original_title VARCHAR(255),
  repurpose_type ENUM('video', 'infographic', 'webinar', 'social-series', 'email-series', 'downloadable', 'podcast', 'presentation', 'case-study', 'interactive') NOT NULL,
  repurposed_title VARCHAR(255),
  description TEXT,
  status ENUM('planned', 'in_progress', 'review', 'published', 'archived') DEFAULT 'planned',
  publish_date DATETIME,
  platform VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_original_content_id (original_content_id),
  INDEX idx_repurpose_type (repurpose_type),
  INDEX idx_status (status),
  INDEX idx_platform (platform)
);

-- Seasonal Content Planning Table
CREATE TABLE IF NOT EXISTS seasonal_content_plan (
  id INT PRIMARY KEY AUTO_INCREMENT,
  season VARCHAR(50) NOT NULL,
  year INT NOT NULL,
  theme VARCHAR(255),
  description TEXT,
  content_count INT DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status ENUM('planning', 'active', 'completed', 'archived') DEFAULT 'planning',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_season_year (season, year),
  INDEX idx_status (status)
);

-- Industry Events Calendar Table
CREATE TABLE IF NOT EXISTS industry_events (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_name VARCHAR(255) NOT NULL,
  event_date DATE NOT NULL,
  event_type VARCHAR(100),
  description TEXT,
  content_opportunity VARCHAR(500),
  status ENUM('upcoming', 'active', 'completed', 'archived') DEFAULT 'upcoming',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_event_date (event_date),
  INDEX idx_status (status)
);
