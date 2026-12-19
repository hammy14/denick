#!/usr/bin/env node

/**
 * Syntax validation script
 * Checks all JavaScript files for syntax errors before startup
 * Usage: node scripts/validate-syntax.js
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { execSync } from 'child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, '..')

const DIRS_TO_CHECK = ['routes', 'src', 'scripts']
const EXTENSIONS = ['.js', '.jsx', '.mjs']

let errorCount = 0
let fileCount = 0

function walkDir(dir) {
  const files = fs.readdirSync(dir)
  
  for (const file of files) {
    const fullPath = path.join(dir, file)
    const stat = fs.statSync(fullPath)
    
    if (stat.isDirectory()) {
      // Skip node_modules and hidden directories
      if (!file.startsWith('.') && file !== 'node_modules') {
        walkDir(fullPath)
      }
    } else if (EXTENSIONS.includes(path.extname(file))) {
      fileCount++
      checkSyntax(fullPath)
    }
  }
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
    errorCount++
    console.error(`\n❌ Syntax Error in ${path.relative(rootDir, filePath)}:`)
    console.error(err.stderr?.toString() || err.message)
  }
}

console.log('🔍 Validating JavaScript syntax...\n')

for (const dir of DIRS_TO_CHECK) {
  const fullPath = path.join(rootDir, dir)
  if (fs.existsSync(fullPath)) {
    walkDir(fullPath)
  }
}

console.log(`\n\n✅ Checked ${fileCount} files`)

if (errorCount > 0) {
  console.error(`\n❌ Found ${errorCount} syntax error(s)!`)
  process.exit(1)
} else {
  console.log('✅ All files have valid syntax!\n')
  process.exit(0)
}
