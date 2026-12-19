/**
 * Verify Phase 8 Implementation Completion
 * Tasks 904-907: Advanced Analytics & Predictive Modeling
 */

import mysql from 'mysql2/promise'
import fs from 'fs'
import path from 'path'

const pool = mysql.createPool({
  host: process.env.DB_HOST || '132.148.76.22',
  user: process.env.DB_USER || 'tex7275_TexSparky',
  password: process.env.DB_PASSWORD || 'Sparky#2020',
  database: 'tex7275_ProjectTracker',
  port: process.env.DB_PORT || 3306,
})

const phase8Tasks = [904, 905, 906, 907]

const expectedTables = {
  904: ['customer_segments', 'segment_members', 'cohorts', 'cohort_metrics', 'behavioral_events'],
  905: ['report_templates', 'custom_reports', 'report_metrics', 'report_dimensions', 'report_schedules'],
  906: ['marketing_campaigns', 'marketing_channels', 'attribution_models', 'channel_performance', 'roi_tracking'],
  907: ['predictive_models', 'revenue_forecasts', 'churn_predictions', 'customer_lifetime_value', 'model_performance'],
}

const expectedFiles = [
  'src/services/segmentationService.js',
  'src/services/reportBuilderService.js',
  'src/services/attributionService.js',
  'src/services/predictiveAnalyticsService.js',
  'routes/ebayAdvancedAnalytics.js',
  'scripts/create-phase8-tables.js',
]

async function verifyPhase8() {
  let conn
  try {
    conn = await pool.getConnection()

    console.log(`\n${'='.repeat(70)}`)
    console.log(`Phase 8 Implementation Verification`)
    console.log(`Tasks 904-907: Advanced Analytics & Predictive Modeling`)
    console.log(`${'='.repeat(70)}\n`)

    // 1. Verify Tasks Status
    console.log(`📋 Task Status Verification:`)
    console.log(`${'-'.repeat(70)}`)
    const [tasks] = await conn.query(
      `SELECT id, title, status FROM tasks WHERE id IN (904, 905, 906, 907) ORDER BY id`
    )

    let allTasksDone = true
    tasks.forEach(task => {
      const status = task.status === 'Done' ? '✅' : '❌'
      console.log(`${status} Task ${task.id}: ${task.status}`)
      if (task.status !== 'Done') allTasksDone = false
    })

    // 2. Verify Database Tables
    console.log(`\n📊 Database Tables Verification:`)
    console.log(`${'-'.repeat(70)}`)

    const [allTables] = await conn.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'tex7275_ProjectTracker'`
    )
    const existingTables = new Set(allTables.map(t => t.TABLE_NAME))

    let allTablesExist = true
    for (const [taskId, tables] of Object.entries(expectedTables)) {
      console.log(`\nTask ${taskId}:`)
      tables.forEach(table => {
        const exists = existingTables.has(table)
        const status = exists ? '✅' : '❌'
        console.log(`  ${status} ${table}`)
        if (!exists) allTablesExist = false
      })
    }

    // 3. Verify Source Files
    console.log(`\n📁 Source Files Verification:`)
    console.log(`${'-'.repeat(70)}`)

    let allFilesExist = true
    expectedFiles.forEach(file => {
      const fullPath = path.join(process.cwd(), file)
      const exists = fs.existsSync(fullPath)
      const status = exists ? '✅' : '❌'
      console.log(`${status} ${file}`)
      if (!exists) allFilesExist = false
    })

    // 4. Verify File Sizes
    console.log(`\n📏 Service File Sizes:`)
    console.log(`${'-'.repeat(70)}`)

    const serviceFiles = [
      'src/services/segmentationService.js',
      'src/services/reportBuilderService.js',
      'src/services/attributionService.js',
      'src/services/predictiveAnalyticsService.js',
    ]

    let totalLines = 0
    serviceFiles.forEach(file => {
      const fullPath = path.join(process.cwd(), file)
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf-8')
        const lines = content.split('\n').length
        totalLines += lines
        console.log(`${file}: ${lines} lines`)
      }
    })
    console.log(`Total: ${totalLines} lines`)

    // 5. Verify Routes Integration
    console.log(`\n🔗 Routes Integration Verification:`)
    console.log(`${'-'.repeat(70)}`)

    const routesPath = path.join(process.cwd(), 'routes/ebayAdvancedAnalytics.js')
    if (fs.existsSync(routesPath)) {
      const routesContent = fs.readFileSync(routesPath, 'utf-8')
      const endpointCount = (routesContent.match(/router\.(get|post|put|delete|patch)/g) || []).length
      console.log(`✅ Routes file exists`)
      console.log(`   Endpoints defined: ${endpointCount}`)
    } else {
      console.log(`❌ Routes file not found`)
      allFilesExist = false
    }

    // 6. Summary
    console.log(`\n${'='.repeat(70)}`)
    console.log(`Verification Summary:`)
    console.log(`${'-'.repeat(70)}`)
    console.log(`✅ Tasks Status: ${allTasksDone ? 'PASS' : 'FAIL'}`)
    console.log(`✅ Database Tables: ${allTablesExist ? 'PASS' : 'FAIL'}`)
    console.log(`✅ Source Files: ${allFilesExist ? 'PASS' : 'FAIL'}`)
    console.log(`${'='.repeat(70)}\n`)

    if (allTasksDone && allTablesExist && allFilesExist) {
      console.log(`✨ Phase 8 Implementation: COMPLETE ✨\n`)
      return 0
    } else {
      console.log(`⚠️  Phase 8 Implementation: INCOMPLETE\n`)
      return 1
    }
  } catch (err) {
    console.error('Error:', err)
    process.exit(1)
  } finally {
    if (conn) conn.release()
    await pool.end()
  }
}

verifyPhase8()
