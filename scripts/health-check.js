#!/usr/bin/env node

/**
 * Health check script
 * Verifies that the backend server is running and responding
 * Usage: node scripts/health-check.js [port] [max-retries]
 */

const port = process.argv[2] || 3001
const maxRetries = parseInt(process.argv[3]) || 10
let retries = 0

async function checkHealth() {
  try {
    const response = await fetch(`http://localhost:${port}/api/health`)
    
    if (response.ok) {
      const data = await response.json()
      console.log(`✅ Server is healthy on port ${port}`)
      console.log(`   Connected databases: ${data.pools.length}`)
      console.log(`   Active connections: ${data.totalActive}/${data.totalLimit}`)
      process.exit(0)
    } else {
      throw new Error(`HTTP ${response.status}`)
    }
  } catch (err) {
    retries++
    
    if (retries >= maxRetries) {
      console.error(`❌ Server health check failed after ${maxRetries} attempts`)
      console.error(`   Error: ${err.message}`)
      process.exit(1)
    }
    
    console.log(`⏳ Waiting for server... (${retries}/${maxRetries})`)
    setTimeout(checkHealth, 1000)
  }
}

console.log(`🔍 Checking server health on port ${port}...`)
checkHealth()
