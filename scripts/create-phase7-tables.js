/**
 * Phase 7 Competitive Intelligence & Market Analysis Database Migration
 * Creates all necessary tables for Tasks 900-903
 */

import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: process.env.DB_HOST || '132.148.76.22',
  user: process.env.DB_USER || 'tex7275_TexSparky',
  password: process.env.DB_PASSWORD || 'Sparky#2020',
  database: process.env.DB_NAME || 'tex7275_ProjectTracker',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
})

const tables = [
  // Task 900: Competitive Intelligence
  {
    name: 'competitors',
    sql: `CREATE TABLE IF NOT EXISTS competitors (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      category_id INT,
      market_share DECIMAL(5, 2),
      rating DECIMAL(3, 2),
      total_listings INT,
      avg_price DECIMAL(10, 2),
      response_time INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category_id (category_id),
      INDEX idx_market_share (market_share)
    )`,
  },
  {
    name: 'competitor_activity',
    sql: `CREATE TABLE IF NOT EXISTS competitor_activity (
      id INT PRIMARY KEY AUTO_INCREMENT,
      competitor_id INT NOT NULL,
      activity_type VARCHAR(100),
      details LONGTEXT,
      activity_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_competitor_id (competitor_id),
      INDEX idx_activity_type (activity_type),
      INDEX idx_activity_date (activity_date)
    )`,
  },
  {
    name: 'competitor_pricing',
    sql: `CREATE TABLE IF NOT EXISTS competitor_pricing (
      id INT PRIMARY KEY AUTO_INCREMENT,
      competitor_id INT NOT NULL,
      card_id INT,
      price DECIMAL(10, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_competitor_id (competitor_id),
      INDEX idx_card_id (card_id),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'competitor_strategies',
    sql: `CREATE TABLE IF NOT EXISTS competitor_strategies (
      id INT PRIMARY KEY AUTO_INCREMENT,
      competitor_id INT NOT NULL,
      strategy_type VARCHAR(100),
      description LONGTEXT,
      effectiveness_score DECIMAL(3, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_competitor_id (competitor_id),
      INDEX idx_strategy_type (strategy_type)
    )`,
  },
  {
    name: 'competitor_alerts',
    sql: `CREATE TABLE IF NOT EXISTS competitor_alerts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      competitor_id INT NOT NULL,
      alert_type VARCHAR(100),
      threshold DECIMAL(10, 2),
      enabled BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_competitor_id (competitor_id),
      INDEX idx_alert_type (alert_type)
    )`,
  },
  // Task 901: Best Practices
  {
    name: 'best_practices',
    sql: `CREATE TABLE IF NOT EXISTS best_practices (
      id INT PRIMARY KEY AUTO_INCREMENT,
      category VARCHAR(100),
      practice_name VARCHAR(255),
      description LONGTEXT,
      impact_score DECIMAL(3, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category (category)
    )`,
  },
  {
    name: 'seller_performance',
    sql: `CREATE TABLE IF NOT EXISTS seller_performance (
      id INT PRIMARY KEY AUTO_INCREMENT,
      seller_id INT NOT NULL,
      category_id INT,
      metric_type VARCHAR(100),
      value DECIMAL(10, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_seller_id (seller_id),
      INDEX idx_category_id (category_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'practice_recommendations',
    sql: `CREATE TABLE IF NOT EXISTS practice_recommendations (
      id INT PRIMARY KEY AUTO_INCREMENT,
      seller_id INT NOT NULL,
      practice_id INT NOT NULL,
      recommendation_score DECIMAL(3, 2),
      reason TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_seller_id (seller_id),
      INDEX idx_practice_id (practice_id)
    )`,
  },
  {
    name: 'practice_adoption',
    sql: `CREATE TABLE IF NOT EXISTS practice_adoption (
      id INT PRIMARY KEY AUTO_INCREMENT,
      seller_id INT NOT NULL,
      practice_id INT NOT NULL,
      status VARCHAR(50),
      adopted_date TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_seller_id (seller_id),
      INDEX idx_practice_id (practice_id),
      INDEX idx_status (status)
    )`,
  },
  {
    name: 'practice_effectiveness',
    sql: `CREATE TABLE IF NOT EXISTS practice_effectiveness (
      id INT PRIMARY KEY AUTO_INCREMENT,
      seller_id INT NOT NULL,
      practice_id INT NOT NULL,
      effectiveness_score DECIMAL(3, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_seller_id (seller_id),
      INDEX idx_practice_id (practice_id),
      INDEX idx_date (date)
    )`,
  },
  // Task 902: Benchmarking
  {
    name: 'market_benchmarks',
    sql: `CREATE TABLE IF NOT EXISTS market_benchmarks (
      id INT PRIMARY KEY AUTO_INCREMENT,
      category_id INT NOT NULL,
      metric_type VARCHAR(100),
      average_value DECIMAL(10, 2),
      percentile_25 DECIMAL(10, 2),
      percentile_50 DECIMAL(10, 2),
      percentile_75 DECIMAL(10, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category_id (category_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'store_metrics',
    sql: `CREATE TABLE IF NOT EXISTS store_metrics (
      id INT PRIMARY KEY AUTO_INCREMENT,
      store_id INT NOT NULL,
      category_id INT,
      metric_type VARCHAR(100),
      value DECIMAL(10, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_store_id (store_id),
      INDEX idx_category_id (category_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'benchmark_comparisons',
    sql: `CREATE TABLE IF NOT EXISTS benchmark_comparisons (
      id INT PRIMARY KEY AUTO_INCREMENT,
      store_id INT NOT NULL,
      comparison_result LONGTEXT,
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_store_id (store_id),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'percentile_rankings',
    sql: `CREATE TABLE IF NOT EXISTS percentile_rankings (
      id INT PRIMARY KEY AUTO_INCREMENT,
      store_id INT NOT NULL,
      metric_type VARCHAR(100),
      percentile_rank INT,
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_store_id (store_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'gap_analysis',
    sql: `CREATE TABLE IF NOT EXISTS gap_analysis (
      id INT PRIMARY KEY AUTO_INCREMENT,
      store_id INT NOT NULL,
      metric_type VARCHAR(100),
      current_value DECIMAL(10, 2),
      benchmark_value DECIMAL(10, 2),
      gap DECIMAL(10, 2),
      recommendation TEXT,
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_store_id (store_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  // Task 903: Trend Forecasting
  {
    name: 'market_trends',
    sql: `CREATE TABLE IF NOT EXISTS market_trends (
      id INT PRIMARY KEY AUTO_INCREMENT,
      category_id INT NOT NULL,
      trend_name VARCHAR(255),
      trend_score DECIMAL(3, 2),
      direction VARCHAR(50),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category_id (category_id),
      INDEX idx_trend_name (trend_name),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'emerging_trends',
    sql: `CREATE TABLE IF NOT EXISTS emerging_trends (
      id INT PRIMARY KEY AUTO_INCREMENT,
      trend_name VARCHAR(255),
      emergence_score DECIMAL(3, 2),
      category_id INT,
      detected_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_trend_name (trend_name),
      INDEX idx_category_id (category_id),
      INDEX idx_detected_date (detected_date)
    )`,
  },
  {
    name: 'trend_forecasts',
    sql: `CREATE TABLE IF NOT EXISTS trend_forecasts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      trend_id INT NOT NULL,
      forecast_period INT,
      predicted_score DECIMAL(3, 2),
      confidence DECIMAL(3, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_trend_id (trend_id),
      INDEX idx_forecast_period (forecast_period)
    )`,
  },
  {
    name: 'market_opportunities',
    sql: `CREATE TABLE IF NOT EXISTS market_opportunities (
      id INT PRIMARY KEY AUTO_INCREMENT,
      category_id INT NOT NULL,
      opportunity_type VARCHAR(100),
      opportunity_score DECIMAL(3, 2),
      description LONGTEXT,
      detected_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category_id (category_id),
      INDEX idx_opportunity_type (opportunity_type),
      INDEX idx_detected_date (detected_date)
    )`,
  },
  {
    name: 'opportunity_alerts',
    sql: `CREATE TABLE IF NOT EXISTS opportunity_alerts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      seller_id INT NOT NULL,
      opportunity_id INT NOT NULL,
      alert_status VARCHAR(50),
      created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_seller_id (seller_id),
      INDEX idx_opportunity_id (opportunity_id),
      INDEX idx_alert_status (alert_status)
    )`,
  },
]

async function createTables() {
  let conn
  try {
    conn = await pool.getConnection()

    console.log(`\n📊 Phase 7 Competitive Intelligence & Market Analysis Migration`)
    console.log(`${'='.repeat(70)}`)
    console.log(`Creating ${tables.length} tables...\n`)

    let successCount = 0
    let errorCount = 0

    for (const table of tables) {
      try {
        await conn.query(table.sql)
        successCount++
        console.log(`✅ ${table.name}`)
      } catch (err) {
        errorCount++
        console.error(`❌ ${table.name}: ${err.message}`)
      }
    }

    console.log(`\n${'='.repeat(70)}`)
    console.log(`Migration Complete!`)
    console.log(`✅ Successful: ${successCount}`)
    console.log(`❌ Errors: ${errorCount}`)
    console.log(`${'='.repeat(70)}\n`)

    // Verify tables
    const [created] = await conn.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?`,
      [process.env.DB_NAME || 'tex7275_ProjectTracker']
    )

    const phase7Tables = created.filter(t =>
      tables.map(tbl => tbl.name).includes(t.TABLE_NAME)
    )

    console.log(`📋 Phase 7 Tables Created: ${phase7Tables.length}/${tables.length}`)
    phase7Tables.forEach(t => {
      console.log(`   • ${t.TABLE_NAME}`)
    })

    console.log(`\n✨ Phase 7 infrastructure ready!`)
  } catch (err) {
    console.error('Migration failed:', err)
    process.exit(1)
  } finally {
    if (conn) conn.release()
    await pool.end()
  }
}

createTables()
