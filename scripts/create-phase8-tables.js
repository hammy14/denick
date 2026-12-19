/**
 * Phase 8 Advanced Analytics & Predictive Modeling Database Migration
 * Creates all necessary tables for Tasks 904-907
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
  // Task 904: Segmentation & Cohort Analysis
  {
    name: 'customer_segments',
    sql: `CREATE TABLE IF NOT EXISTS customer_segments (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      criteria LONGTEXT,
      description TEXT,
      member_count INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_name (name)
    )`,
  },
  {
    name: 'segment_members',
    sql: `CREATE TABLE IF NOT EXISTS segment_members (
      id INT PRIMARY KEY AUTO_INCREMENT,
      segment_id INT NOT NULL,
      customer_id INT NOT NULL,
      joined_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_segment_id (segment_id),
      INDEX idx_customer_id (customer_id)
    )`,
  },
  {
    name: 'cohorts',
    sql: `CREATE TABLE IF NOT EXISTS cohorts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      start_date DATE,
      end_date DATE,
      criteria LONGTEXT,
      cohort_size INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_name (name),
      INDEX idx_start_date (start_date)
    )`,
  },
  {
    name: 'cohort_metrics',
    sql: `CREATE TABLE IF NOT EXISTS cohort_metrics (
      id INT PRIMARY KEY AUTO_INCREMENT,
      cohort_id INT NOT NULL,
      metric_type VARCHAR(100),
      value DECIMAL(10, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_cohort_id (cohort_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'behavioral_events',
    sql: `CREATE TABLE IF NOT EXISTS behavioral_events (
      id INT PRIMARY KEY AUTO_INCREMENT,
      customer_id INT NOT NULL,
      event_type VARCHAR(100),
      event_data LONGTEXT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_customer_id (customer_id),
      INDEX idx_event_type (event_type),
      INDEX idx_timestamp (timestamp)
    )`,
  },
  // Task 905: Custom Report Builder
  {
    name: 'report_templates',
    sql: `CREATE TABLE IF NOT EXISTS report_templates (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      template_config LONGTEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_name (name)
    )`,
  },
  {
    name: 'custom_reports',
    sql: `CREATE TABLE IF NOT EXISTS custom_reports (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      report_config LONGTEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_id (user_id),
      INDEX idx_name (name),
      INDEX idx_created_at (created_at)
    )`,
  },
  {
    name: 'report_metrics',
    sql: `CREATE TABLE IF NOT EXISTS report_metrics (
      id INT PRIMARY KEY AUTO_INCREMENT,
      report_id INT NOT NULL,
      metric_name VARCHAR(100),
      metric_type VARCHAR(50),
      INDEX idx_report_id (report_id),
      INDEX idx_metric_name (metric_name)
    )`,
  },
  {
    name: 'report_dimensions',
    sql: `CREATE TABLE IF NOT EXISTS report_dimensions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      report_id INT NOT NULL,
      dimension_name VARCHAR(100),
      dimension_type VARCHAR(50),
      INDEX idx_report_id (report_id),
      INDEX idx_dimension_name (dimension_name)
    )`,
  },
  {
    name: 'report_schedules',
    sql: `CREATE TABLE IF NOT EXISTS report_schedules (
      id INT PRIMARY KEY AUTO_INCREMENT,
      report_id INT NOT NULL,
      schedule_type VARCHAR(50),
      frequency VARCHAR(50),
      enabled BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_report_id (report_id),
      INDEX idx_enabled (enabled)
    )`,
  },
  // Task 906: Attribution & ROI Tracking
  {
    name: 'marketing_campaigns',
    sql: `CREATE TABLE IF NOT EXISTS marketing_campaigns (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      start_date DATE,
      end_date DATE,
      budget DECIMAL(12, 2),
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_name (name),
      INDEX idx_start_date (start_date)
    )`,
  },
  {
    name: 'marketing_channels',
    sql: `CREATE TABLE IF NOT EXISTS marketing_channels (
      id INT PRIMARY KEY AUTO_INCREMENT,
      campaign_id INT NOT NULL,
      channel_name VARCHAR(100),
      channel_type VARCHAR(50),
      spend DECIMAL(12, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_campaign_id (campaign_id),
      INDEX idx_channel_name (channel_name)
    )`,
  },
  {
    name: 'attribution_models',
    sql: `CREATE TABLE IF NOT EXISTS attribution_models (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      model_type VARCHAR(100),
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_name (name),
      INDEX idx_model_type (model_type)
    )`,
  },
  {
    name: 'channel_performance',
    sql: `CREATE TABLE IF NOT EXISTS channel_performance (
      id INT PRIMARY KEY AUTO_INCREMENT,
      channel_id INT NOT NULL,
      metric_type VARCHAR(100),
      value DECIMAL(10, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_channel_id (channel_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
  {
    name: 'roi_tracking',
    sql: `CREATE TABLE IF NOT EXISTS roi_tracking (
      id INT PRIMARY KEY AUTO_INCREMENT,
      campaign_id INT NOT NULL,
      channel_id INT,
      category_id INT,
      revenue DECIMAL(12, 2),
      cost DECIMAL(12, 2),
      roi DECIMAL(5, 2),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_campaign_id (campaign_id),
      INDEX idx_channel_id (channel_id),
      INDEX idx_date (date)
    )`,
  },
  // Task 907: Predictive Analytics
  {
    name: 'predictive_models',
    sql: `CREATE TABLE IF NOT EXISTS predictive_models (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      model_type VARCHAR(100),
      accuracy_score DECIMAL(3, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_name (name),
      INDEX idx_model_type (model_type)
    )`,
  },
  {
    name: 'revenue_forecasts',
    sql: `CREATE TABLE IF NOT EXISTS revenue_forecasts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      category_id INT NOT NULL,
      forecast_period INT,
      predicted_revenue LONGTEXT,
      confidence DECIMAL(3, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category_id (category_id),
      INDEX idx_created_at (created_at)
    )`,
  },
  {
    name: 'churn_predictions',
    sql: `CREATE TABLE IF NOT EXISTS churn_predictions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      customer_id INT NOT NULL,
      churn_risk_score DECIMAL(3, 2),
      predicted_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_customer_id (customer_id),
      INDEX idx_churn_risk_score (churn_risk_score),
      INDEX idx_created_at (created_at)
    )`,
  },
  {
    name: 'customer_lifetime_value',
    sql: `CREATE TABLE IF NOT EXISTS customer_lifetime_value (
      id INT PRIMARY KEY AUTO_INCREMENT,
      customer_id INT NOT NULL,
      clv_estimate DECIMAL(12, 2),
      confidence DECIMAL(3, 2),
      calculated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_customer_id (customer_id),
      INDEX idx_clv_estimate (clv_estimate),
      INDEX idx_calculated_date (calculated_date)
    )`,
  },
  {
    name: 'model_performance',
    sql: `CREATE TABLE IF NOT EXISTS model_performance (
      id INT PRIMARY KEY AUTO_INCREMENT,
      model_id INT NOT NULL,
      metric_type VARCHAR(100),
      value DECIMAL(5, 3),
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_model_id (model_id),
      INDEX idx_metric_type (metric_type),
      INDEX idx_date (date)
    )`,
  },
]

async function createTables() {
  let conn
  try {
    conn = await pool.getConnection()

    console.log(`\n📊 Phase 8 Advanced Analytics & Predictive Modeling Migration`)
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

    const phase8Tables = created.filter(t =>
      tables.map(tbl => tbl.name).includes(t.TABLE_NAME)
    )

    console.log(`📋 Phase 8 Tables Created: ${phase8Tables.length}/${tables.length}`)
    phase8Tables.forEach(t => {
      console.log(`   • ${t.TABLE_NAME}`)
    })

    console.log(`\n✨ Phase 8 infrastructure ready!`)
  } catch (err) {
    console.error('Migration failed:', err)
    process.exit(1)
  } finally {
    if (conn) conn.release()
    await pool.end()
  }
}

createTables()
