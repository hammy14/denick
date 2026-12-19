/**
 * Create Phase 9 Database Tables
 * Tasks 908-911: Integration & Automation
 */

import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const pool = mysql.createPool({
  host: process.env.DB_HOST || '132.148.76.22',
  user: process.env.DB_USER || 'tex7275_TexSparky',
  password: process.env.DB_PASSWORD || 'Sparky#2020',
  database: 'tex7275_ProjectTracker',
  port: process.env.DB_PORT || 3306,
})

const tables = [
  // Task 908: Workflow Automation Engine
  {
    name: 'workflows',
    sql: `CREATE TABLE IF NOT EXISTS workflows (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      trigger_type VARCHAR(50),
      status VARCHAR(50) DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_status (status),
      INDEX idx_trigger_type (trigger_type)
    )`
  },
  {
    name: 'workflow_actions',
    sql: `CREATE TABLE IF NOT EXISTS workflow_actions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      workflow_id INT NOT NULL,
      action_type VARCHAR(100) NOT NULL,
      action_config JSON,
      \`order\` INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (workflow_id) REFERENCES workflows(id),
      INDEX idx_workflow_id (workflow_id),
      INDEX idx_action_type (action_type)
    )`
  },
  {
    name: 'workflow_triggers',
    sql: `CREATE TABLE IF NOT EXISTS workflow_triggers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      workflow_id INT NOT NULL,
      trigger_type VARCHAR(100) NOT NULL,
      trigger_config JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (workflow_id) REFERENCES workflows(id),
      INDEX idx_workflow_id (workflow_id),
      INDEX idx_trigger_type (trigger_type)
    )`
  },
  {
    name: 'workflow_executions',
    sql: `CREATE TABLE IF NOT EXISTS workflow_executions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      workflow_id INT NOT NULL,
      status VARCHAR(50) DEFAULT 'running',
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (workflow_id) REFERENCES workflows(id),
      INDEX idx_workflow_id (workflow_id),
      INDEX idx_status (status),
      INDEX idx_started_at (started_at)
    )`
  },
  {
    name: 'workflow_logs',
    sql: `CREATE TABLE IF NOT EXISTS workflow_logs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      execution_id INT NOT NULL,
      log_level VARCHAR(20),
      message TEXT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (execution_id) REFERENCES workflow_executions(id),
      INDEX idx_execution_id (execution_id),
      INDEX idx_log_level (log_level),
      INDEX idx_timestamp (timestamp)
    )`
  },

  // Task 909: Shipping & Fulfillment Integration
  {
    name: 'shipping_providers',
    sql: `CREATE TABLE IF NOT EXISTS shipping_providers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      provider_type VARCHAR(100) NOT NULL,
      api_key VARCHAR(500),
      api_secret VARCHAR(500),
      enabled BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_provider_type (provider_type),
      INDEX idx_enabled (enabled)
    )`
  },
  {
    name: 'shipping_rates',
    sql: `CREATE TABLE IF NOT EXISTS shipping_rates (
      id INT PRIMARY KEY AUTO_INCREMENT,
      provider_id INT NOT NULL,
      service_type VARCHAR(100) NOT NULL,
      weight_min DECIMAL(10, 2),
      weight_max DECIMAL(10, 2),
      rate DECIMAL(10, 2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (provider_id) REFERENCES shipping_providers(id),
      INDEX idx_provider_id (provider_id),
      INDEX idx_service_type (service_type),
      INDEX idx_weight_range (weight_min, weight_max)
    )`
  },
  {
    name: 'shipments',
    sql: `CREATE TABLE IF NOT EXISTS shipments (
      id INT PRIMARY KEY AUTO_INCREMENT,
      order_id INT,
      provider_id INT,
      service_type VARCHAR(100),
      tracking_number VARCHAR(255),
      weight DECIMAL(10, 2),
      dimensions JSON,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (provider_id) REFERENCES shipping_providers(id),
      INDEX idx_order_id (order_id),
      INDEX idx_provider_id (provider_id),
      INDEX idx_tracking_number (tracking_number),
      INDEX idx_status (status)
    )`
  },
  {
    name: 'tracking_info',
    sql: `CREATE TABLE IF NOT EXISTS tracking_info (
      id INT PRIMARY KEY AUTO_INCREMENT,
      shipment_id INT NOT NULL,
      status VARCHAR(100),
      location VARCHAR(255),
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shipment_id) REFERENCES shipments(id),
      INDEX idx_shipment_id (shipment_id),
      INDEX idx_status (status),
      INDEX idx_timestamp (timestamp)
    )`
  },
  {
    name: 'fulfillment_centers',
    sql: `CREATE TABLE IF NOT EXISTS fulfillment_centers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      address TEXT,
      api_key VARCHAR(500),
      enabled BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_enabled (enabled)
    )`
  },

  // Task 910: Multi-Channel Selling Integration
  {
    name: 'marketplace_channels',
    sql: `CREATE TABLE IF NOT EXISTS marketplace_channels (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      channel_type VARCHAR(100) NOT NULL,
      api_key VARCHAR(500),
      api_secret VARCHAR(500),
      enabled BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_channel_type (channel_type),
      INDEX idx_enabled (enabled)
    )`
  },
  {
    name: 'channel_listings',
    sql: `CREATE TABLE IF NOT EXISTS channel_listings (
      id INT PRIMARY KEY AUTO_INCREMENT,
      channel_id INT NOT NULL,
      product_id INT,
      channel_sku VARCHAR(255),
      price DECIMAL(10, 2),
      status VARCHAR(50) DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (channel_id) REFERENCES marketplace_channels(id),
      INDEX idx_channel_id (channel_id),
      INDEX idx_product_id (product_id),
      INDEX idx_status (status)
    )`
  },
  {
    name: 'channel_inventory',
    sql: `CREATE TABLE IF NOT EXISTS channel_inventory (
      id INT PRIMARY KEY AUTO_INCREMENT,
      channel_id INT NOT NULL,
      product_id INT,
      quantity INT DEFAULT 0,
      last_sync TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (channel_id) REFERENCES marketplace_channels(id),
      INDEX idx_channel_id (channel_id),
      INDEX idx_product_id (product_id),
      UNIQUE KEY unique_channel_product (channel_id, product_id)
    )`
  },
  {
    name: 'channel_orders',
    sql: `CREATE TABLE IF NOT EXISTS channel_orders (
      id INT PRIMARY KEY AUTO_INCREMENT,
      channel_id INT NOT NULL,
      order_id INT,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (channel_id) REFERENCES marketplace_channels(id),
      INDEX idx_channel_id (channel_id),
      INDEX idx_order_id (order_id),
      INDEX idx_status (status)
    )`
  },
  {
    name: 'channel_sync_status',
    sql: `CREATE TABLE IF NOT EXISTS channel_sync_status (
      id INT PRIMARY KEY AUTO_INCREMENT,
      channel_id INT NOT NULL UNIQUE,
      last_sync TIMESTAMP,
      status VARCHAR(50),
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (channel_id) REFERENCES marketplace_channels(id),
      INDEX idx_channel_id (channel_id),
      INDEX idx_status (status)
    )`
  },

  // Task 911: Notification & Alert System
  {
    name: 'notifications',
    sql: `CREATE TABLE IF NOT EXISTS notifications (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT,
      type VARCHAR(100),
      title VARCHAR(255),
      message TEXT,
      metadata JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_id (user_id),
      INDEX idx_type (type),
      INDEX idx_created_at (created_at)
    )`
  },
  {
    name: 'notification_rules',
    sql: `CREATE TABLE IF NOT EXISTS notification_rules (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT,
      rule_type VARCHAR(100),
      condition_data LONGTEXT,
      action_data LONGTEXT,
      enabled BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_id (user_id),
      INDEX idx_rule_type (rule_type),
      INDEX idx_enabled (enabled)
    )`
  },
  {
    name: 'notification_preferences',
    sql: `CREATE TABLE IF NOT EXISTS notification_preferences (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT,
      channel VARCHAR(50),
      enabled BOOLEAN DEFAULT true,
      frequency VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_id (user_id),
      INDEX idx_channel (channel),
      UNIQUE KEY unique_user_channel (user_id, channel)
    )`
  },
  {
    name: 'notification_channels',
    sql: `CREATE TABLE IF NOT EXISTS notification_channels (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      type VARCHAR(50),
      config JSON,
      enabled BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_type (type),
      INDEX idx_enabled (enabled)
    )`
  },
  {
    name: 'notification_history',
    sql: `CREATE TABLE IF NOT EXISTS notification_history (
      id INT PRIMARY KEY AUTO_INCREMENT,
      notification_id INT,
      channel VARCHAR(50),
      status VARCHAR(50),
      error_message TEXT,
      sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (notification_id) REFERENCES notifications(id),
      INDEX idx_notification_id (notification_id),
      INDEX idx_channel (channel),
      INDEX idx_status (status),
      INDEX idx_sent_at (sent_at)
    )`
  }
]

async function createTables() {
  let conn
  try {
    conn = await pool.getConnection()

    console.log(`\n📋 Creating Phase 9 Database Tables`)
    console.log(`${'='.repeat(60)}`)

    let successCount = 0
    let errorCount = 0

    for (const table of tables) {
      try {
        await conn.query(table.sql)
        console.log(`✅ Table created: ${table.name}`)
        successCount++
      } catch (error) {
        console.error(`❌ Failed to create ${table.name}: ${error.message}`)
        errorCount++
      }
    }

    console.log(`\n${'='.repeat(60)}`)
    console.log(`Table Creation Summary:`)
    console.log(`${'='.repeat(60)}`)
    console.log(`Total Tables: ${tables.length}`)
    console.log(`Successfully Created: ${successCount}`)
    console.log(`Failed: ${errorCount}`)
    console.log(`${'='.repeat(60)}\n`)

    if (successCount === tables.length) {
      console.log(`✨ All Phase 9 tables created successfully!`)
    }
  } catch (error) {
    console.error('Error:', error)
    process.exit(1)
  } finally {
    if (conn) conn.release()
    await pool.end()
  }
}

createTables()
