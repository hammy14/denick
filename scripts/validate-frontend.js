#!/usr/bin/env node

/**
 * Validate frontend syntax for all sites
 * Checks all JavaScript/JSX files in src/ directories
 * Usage: node scripts/validate-frontend.js
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { execSync } from 'child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.dirname(path.dirname(__dirname))

const SITES = ['cardsparky', 'cardvaultindex', 'casecipher', 'denick', 'soccerbeacon', 'darkhistoryamerica']
const EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx']

let totalErrors = 0
let totalFiles = 0
const siteResults = {}

function walkDir(dir) {
  const files = fs.readdirSync(dir)
  let fileCount = 0
  
  for (const file of files) {
    const fullPath = path.join(dir, file)
    const stat = fs.statSync(fullPath)
    
    if (stat.isDirectory()) {
      if (!file.startsWith('.') && file !== 'node_modules') {
        fileCount += walkDir(fullPath)
      }
    } else if (EXTENSIONS.includes(path.extname(file))) {
      fileCount++
      checkSyntax(fullPath)
    }
  }
  
  return fileCount
}

function checkSyntax(filePath) {
  const ext = path.extname(filePath)
  
  // Skip JSX/TSX files - they require a transpiler to validate
  if (ext === '.jsx' || ext === '.tsx') {
    return
  }
  
  try {
    execSync(`node -c "${filePath}"`, { stdio: 'pipe' })
    process.stdout.write('.')
  } catch (err) {
    totalErrors++
    console.error(`\n❌ Syntax Error in ${filePath}:`)
    console.error(err.stderr?.toString() || err.message)
  }
}

console.log('🎨 Validating frontend JavaScript/JSX syntax for all sites...\n')

for (const site of SITES) {
  const siteDir = path.join(rootDir, site)
  const srcDir = path.join(siteDir, 'src')
  
  if (!fs.existsSync(siteDir)) {
    console.log(`⏭️  Skipping ${site} (not found)`)
    continue
  }
  
  if (!fs.existsSync(srcDir)) {
    console.log(`⏭️  Skipping ${site} (no src/ directory)`)
    continue
  }
  
  console.log(`\n📁 ${site}/src:`)
  let siteErrors = 0
  let siteFiles = 0
  
  const errorsBefore = totalErrors
  siteFiles = walkDir(srcDir)
  siteErrors = totalErrors - errorsBefore
  
  siteResults[site] = { files: siteFiles, errors: siteErrors }
  totalFiles += siteFiles
}

console.log(`\n\n${'='.repeat(60)}`)
console.log('FRONTEND VALIDATION SUMMARY')
console.log('='.repeat(60))

for (const site of SITES) {
  if (siteResults[site]) {
    const { files, errors } = siteResults[site]
    const status = errors === 0 ? '✅' : '❌'
    console.log(`${status} ${site.padEnd(20)} ${files} files, ${errors} errors`)
  }
}

console.log('='.repeat(60))
console.log(`Total: ${totalFiles} frontend files checked`)

if (totalErrors > 0) {
  console.error(`\n❌ Found ${totalErrors} syntax error(s)!`)
  process.exit(1)
} else {
  console.log('✅ All frontend files have valid syntax!\n')
  process.exit(0)
}
