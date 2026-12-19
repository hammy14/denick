-- Phase 6 AI/ML Tables Migration
-- Creates all necessary tables for Tasks 896-899

-- ─────────────────────────────────────────────────────────────────────────
-- TASK 896: AI-Powered Pricing Recommendations
-- ─────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pricing_recommendations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  category_id INT,
  current_price DECIMAL(10, 2),
  recommended_price DECIMAL(10, 2),
  price_min DECIMAL(10, 2),
  price_max DECIMAL(10, 2),
  confidence DECIMAL(3, 2),
  condition VARCHAR(50),
  market_avg DECIMAL(10, 2),
  competitor_avg DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_category_id (category_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS market_analysis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  category_id INT NOT NULL,
  average_price DECIMAL(10, 2),
  median_price DECIMAL(10, 2),
  volatility DECIMAL(5, 3),
  listing_count INT,
  price_min DECIMAL(10, 2),
  price_max DECIMAL(10, 2),
  q1 DECIMAL(10, 2),
  q3 DECIMAL(10, 2),
  iqr DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category_id (category_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS competitor_analysis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  competitor_count INT,
  average_price DECIMAL(10, 2),
  median_price DECIMAL(10, 2),
  price_min DECIMAL(10, 2),
  price_max DECIMAL(10, 2),
  competitive_position VARCHAR(50),
  percentile INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS ab_tests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  price_a DECIMAL(10, 2),
  price_b DECIMAL(10, 2),
  sales_a INT DEFAULT 0,
  sales_b INT DEFAULT 0,
  views_a INT DEFAULT 0,
  views_b INT DEFAULT 0,
  revenue_a DECIMAL(12, 2) DEFAULT 0,
  revenue_b DECIMAL(12, 2) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active',
  winner VARCHAR(1),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP NULL,
  INDEX idx_card_id (card_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- ─────────────────────────────────────────────────────────────────────────
-- TASK 897: AI Listing Optimization Engine
-- ─────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS listing_optimizations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  category_id INT,
  original_title VARCHAR(255),
  optimized_title VARCHAR(255),
  original_description LONGTEXT,
  optimized_description LONGTEXT,
  title_quality_score INT,
  description_quality_score INT,
  seo_score INT,
  applied BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  applied_at TIMESTAMP NULL,
  INDEX idx_card_id (card_id),
  INDEX idx_category_id (category_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS keyword_analysis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  listing_id INT,
  keyword VARCHAR(100),
  frequency INT,
  relevance_score DECIMAL(3, 2),
  is_trending BOOLEAN DEFAULT FALSE,
  search_volume INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_listing_id (listing_id),
  INDEX idx_keyword (keyword),
  INDEX idx_is_trending (is_trending)
);

CREATE TABLE IF NOT EXISTS seo_suggestions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  listing_id INT,
  suggestion_type VARCHAR(50),
  suggestion_text LONGTEXT,
  priority VARCHAR(20),
  implemented BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  implemented_at TIMESTAMP NULL,
  INDEX idx_listing_id (listing_id),
  INDEX idx_priority (priority)
);

CREATE TABLE IF NOT EXISTS category_recommendations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  current_category_id INT,
  recommended_category_id INT,
  recommendation_score DECIMAL(3, 2),
  reason TEXT,
  applied BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_current_category_id (current_category_id),
  INDEX idx_recommended_category_id (recommended_category_id)
);

-- ─────────────────────────────────────────────────────────────────────────
-- TASK 898: Demand Prediction Model
-- ─────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS demand_forecasts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  category_id INT,
  forecast_period INT,
  predicted_demand INT,
  confidence DECIMAL(3, 2),
  lower_bound INT,
  upper_bound INT,
  trend_direction VARCHAR(50),
  trend_strength DECIMAL(3, 2),
  seasonality_detected BOOLEAN,
  volatility DECIMAL(5, 3),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_category_id (category_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS demand_patterns (
  id INT PRIMARY KEY AUTO_INCREMENT,
  category_id INT NOT NULL,
  period VARCHAR(50),
  sales_count INT,
  total_quantity INT,
  average_price DECIMAL(10, 2),
  unique_cards INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category_id (category_id),
  INDEX idx_period (period),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS sales_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  category_id INT,
  seller_id INT,
  buyer_id INT,
  quantity INT,
  price DECIMAL(10, 2),
  revenue DECIMAL(12, 2),
  sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_category_id (category_id),
  INDEX idx_sale_date (sale_date)
);

CREATE TABLE IF NOT EXISTS category_demand_insights (
  id INT PRIMARY KEY AUTO_INCREMENT,
  category_id INT NOT NULL,
  unique_cards INT,
  total_sales INT,
  total_quantity INT,
  average_price DECIMAL(10, 2),
  demand_level VARCHAR(50),
  growth_trend VARCHAR(50),
  seasonality_present BOOLEAN,
  recommended_inventory INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category_id (category_id),
  INDEX idx_created_at (created_at)
);

-- ─────────────────────────────────────────────────────────────────────────
-- TASK 899: Anomaly Detection for Fraud Prevention
-- ─────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS fraud_analysis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  transaction_id INT NOT NULL,
  risk_score DECIMAL(3, 2),
  risk_level VARCHAR(50),
  analysis_data LONGTEXT,
  flagged BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_transaction (transaction_id),
  INDEX idx_risk_level (risk_level),
  INDEX idx_flagged (flagged),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS seller_behavior_analysis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  seller_id INT NOT NULL,
  total_sales INT,
  completed_sales INT,
  disputed_sales INT,
  refunded_sales INT,
  average_rating DECIMAL(3, 2),
  dispute_rate DECIMAL(5, 3),
  refund_rate DECIMAL(5, 3),
  completion_rate DECIMAL(5, 3),
  risk_score DECIMAL(3, 2),
  risk_level VARCHAR(50),
  red_flags LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_seller_id (seller_id),
  INDEX idx_risk_level (risk_level),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS buyer_behavior_analysis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  buyer_id INT NOT NULL,
  total_purchases INT,
  completed_purchases INT,
  disputed_purchases INT,
  refunded_purchases INT,
  average_rating DECIMAL(3, 2),
  total_spent DECIMAL(12, 2),
  chargeback_rate DECIMAL(5, 3),
  refund_rate DECIMAL(5, 3),
  risk_score DECIMAL(3, 2),
  risk_level VARCHAR(50),
  red_flags LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_buyer_id (buyer_id),
  INDEX idx_risk_level (risk_level),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS transaction_anomalies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  transaction_id INT NOT NULL,
  anomaly_type VARCHAR(100),
  anomaly_score DECIMAL(3, 2),
  reason TEXT,
  detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMP NULL,
  INDEX idx_transaction_id (transaction_id),
  INDEX idx_anomaly_type (anomaly_type),
  INDEX idx_detected_at (detected_at)
);

CREATE TABLE IF NOT EXISTS fraud_statistics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  time_period VARCHAR(50),
  total_transactions INT,
  high_risk_count INT,
  medium_risk_count INT,
  low_risk_count INT,
  average_risk_score DECIMAL(3, 2),
  max_risk_score DECIMAL(3, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_time_period (time_period),
  INDEX idx_created_at (created_at)
);

-- ─────────────────────────────────────────────────────────────────────────
-- Supporting Tables
-- ─────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS listings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  card_id INT NOT NULL,
  category_id INT,
  seller_id INT,
  title VARCHAR(255),
  description LONGTEXT,
  price DECIMAL(10, 2),
  condition VARCHAR(50),
  quantity_available INT,
  quantity_sold INT,
  rating DECIMAL(3, 2),
  status VARCHAR(50),
  created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_category_id (category_id),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS transactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  buyer_id INT NOT NULL,
  seller_id INT NOT NULL,
  card_id INT,
  category_id INT,
  amount DECIMAL(10, 2),
  quantity INT,
  payment_method VARCHAR(50),
  card_bin VARCHAR(10),
  card_country VARCHAR(2),
  device_id VARCHAR(100),
  ip_address VARCHAR(45),
  location VARCHAR(100),
  status VARCHAR(50),
  transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_buyer_id (buyer_id),
  INDEX idx_seller_id (seller_id),
  INDEX idx_status (status),
  INDEX idx_transaction_date (transaction_date)
);

CREATE TABLE IF NOT EXISTS trending_keywords (
  id INT PRIMARY KEY AUTO_INCREMENT,
  category_id INT,
  keyword VARCHAR(100),
  search_count INT,
  date DATE,
  INDEX idx_category_id (category_id),
  INDEX idx_keyword (keyword),
  INDEX idx_date (date)
);

-- Create indexes for performance
CREATE INDEX idx_pricing_recommendations_card_category ON pricing_recommendations(card_id, category_id);
CREATE INDEX idx_market_analysis_category ON market_analysis(category_id);
CREATE INDEX idx_demand_forecasts_card_category ON demand_forecasts(card_id, category_id);
CREATE INDEX idx_fraud_analysis_transaction ON fraud_analysis(transaction_id);
CREATE INDEX idx_seller_behavior_seller ON seller_behavior_analysis(seller_id);
CREATE INDEX idx_buyer_behavior_buyer ON buyer_behavior_analysis(buyer_id);
