-- Rank Tracking Table
CREATE TABLE IF NOT EXISTS rank_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  keyword VARCHAR(255) NOT NULL,
  rank INT,
  search_volume INT,
  difficulty INT,
  url VARCHAR(500),
  notes TEXT,
  tracked_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id),
  INDEX idx_keyword (keyword),
  INDEX idx_tracked_date (tracked_date)
);

-- Competitor Rankings Table
CREATE TABLE IF NOT EXISTS competitor_rankings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  keyword VARCHAR(255) NOT NULL,
  competitor VARCHAR(255) NOT NULL,
  rank INT,
  url VARCHAR(500),
  notes TEXT,
  tracked_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id),
  INDEX idx_keyword (keyword),
  INDEX idx_competitor (competitor),
  INDEX idx_tracked_date (tracked_date)
);

-- Google Search Console Data Table
CREATE TABLE IF NOT EXISTS search_console_data (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  impressions INT,
  clicks INT,
  ctr DECIMAL(5, 2),
  position DECIMAL(5, 2),
  crawl_errors INT,
  indexed_pages INT,
  notes TEXT,
  date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id),
  INDEX idx_date (date)
);

-- Heatmap Data Table
CREATE TABLE IF NOT EXISTS heatmap_data (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  page VARCHAR(500) NOT NULL,
  click_x INT,
  click_y INT,
  element_id VARCHAR(255),
  element_text VARCHAR(500),
  notes TEXT,
  tracked_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id),
  INDEX idx_page (page),
  INDEX idx_tracked_date (tracked_date)
);

-- User Behavior Table
CREATE TABLE IF NOT EXISTS user_behavior (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  session_id VARCHAR(255) NOT NULL,
  event_type VARCHAR(100),
  page VARCHAR(500),
  duration INT,
  notes TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id),
  INDEX idx_session_id (session_id),
  INDEX idx_event_type (event_type),
  INDEX idx_timestamp (timestamp)
);

-- SERP Features Table
CREATE TABLE IF NOT EXISTS serp_features (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  keyword VARCHAR(255) NOT NULL,
  feature_type ENUM('featured_snippet', 'knowledge_panel', 'rich_snippet', 'local_pack', 'image_pack', 'video', 'news', 'people_also_ask', 'related_searches') NOT NULL,
  position INT,
  url VARCHAR(500),
  notes TEXT,
  tracked_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_site_id (site_id),
  INDEX idx_keyword (keyword),
  INDEX idx_feature_type (feature_type),
  INDEX idx_tracked_date (tracked_date)
);

-- Ranking Alerts Table
CREATE TABLE IF NOT EXISTS ranking_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  site_id INT NOT NULL,
  keyword VARCHAR(255) NOT NULL,
  alert_type ENUM('rank_up', 'rank_down', 'entered_top_10', 'left_top_10', 'entered_top_3', 'left_top_3') NOT NULL,
  old_rank INT,
  new_rank INT,
  threshold INT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  triggered_at DATETIME,
  INDEX idx_site_id (site_id),
  INDEX idx_keyword (keyword),
  INDEX idx_alert_type (alert_type),
  INDEX idx_is_active (is_active)
);
