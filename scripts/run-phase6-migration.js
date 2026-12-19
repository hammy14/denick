/**
 * Phase 6 AI/ML Database Migration Script
 * 
 * Creates all necessary tables for Tasks 896-899:
 * - Task 896: AI-Powered Pricing Recommendations
 * - Task 897: AI Listing Optimization Engine
 * - Task 898: Demand Prediction Model
 * - Task 899: Anomaly Detection for Fraud Prevention
 */

import mysql from 'mysql2/promise'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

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

async function runMigration() {
  let conn
  try {
    conn = await pool.getConnection()

    // Read the migration SQL file
    const sqlPath = path.join(__dirname, '../migrations/phase6-ai-ml-tables.sql')
    const sql = fs.readFileSync(sqlPath, 'utf8')

    // Split by semicolon and execute each statement
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'))

    console.log(`\n📊 Phase 6 AI/ML Database Migration`)
    console.log(`${'='.repeat(60)}`)
    console.log(`Found ${statements.length} SQL statements to execute\n`)

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      try {
        await conn.query(statement)
        successCount++
        const tableName = statement.match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1] || `Statement ${i + 1}`
        console.log(`✅ ${tableName}`)
      } catch (err) {
        errorCount++
        console.error(`❌ Error executing statement ${i + 1}:`, err.message)
      }
    }

    console.log(`\n${'='.repeat(60)}`)
    console.log(`Migration Complete!`)
    console.log(`✅ Successful: ${successCount}`)
    console.log(`❌ Errors: ${errorCount}`)
    console.log(`${'='.repeat(60)}\n`)

    // Verify tables were created
    const [tables] = await conn.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?`,
      [process.env.DB_NAME || 'tex7275_ProjectTracker']
    )

    const phase6Tables = tables.filter(t =>
      [
        'pricing_recommendations',
        'market_analysis',
        'competitor_analysis',
        'ab_tests',
        'listing_optimizations',
        'keyword_analysis',
        'seo_suggestions',
        'category_recommendations',
        'demand_forecasts',
        'demand_patterns',
        'sales_history',
        'category_demand_insights',
        'fraud_analysis',
        'seller_behavior_analysis',
        'buyer_behavior_analysis',
        'transaction_anomalies',
        'fraud_statistics',
      ].includes(t.TABLE_NAME)
    )

    console.log(`📋 Phase 6 Tables Created: ${phase6Tables.length}`)
    phase6Tables.forEach(t => {
      console.log(`   • ${t.TABLE_NAME}`)
    })

    console.log(`\n✨ Phase 6 AI/ML infrastructure ready!`)
  } catch (err) {
    console.error('Migration failed:', err)
    process.exit(1)
  } finally {
    if (conn) conn.release()
    await pool.end()
  }
}

runMigration()
