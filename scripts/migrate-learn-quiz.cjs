#!/usr/bin/env node
/**
 * #2657 — Add a `quiz` JSON column to learn_articles (tex7275_Content).
 *
 * A quiz is content: { title, passThreshold, questions:[{id,question,options[],
 * correctAnswer,hint}] }. Attaching it to the article lets the Learn Hub render
 * engine show a knowledge check after the body; passing (score >= passThreshold)
 * marks the article complete in the central progress store (#2656), which drives
 * path locking (next item unlocks when the prerequisite is complete).
 *
 * Additive + nullable, so it's safe and reversible. MariaDB supports IF [NOT]
 * EXISTS on columns, so it's idempotent.
 *   node scripts/migrate-learn-quiz.cjs            # dry run
 *   node scripts/migrate-learn-quiz.cjs --apply    # apply
 *   node scripts/migrate-learn-quiz.cjs --down --apply
 */
require('dotenv').config()
const mysql = require('mysql2/promise')

const DB = 'tex7275_Content'
const APPLY = process.argv.includes('--apply')
const DOWN = process.argv.includes('--down')

const UP = [`ALTER TABLE learn_articles ADD COLUMN IF NOT EXISTS quiz JSON NULL AFTER body`]
const DOWN_SQL = [`ALTER TABLE learn_articles DROP COLUMN IF EXISTS quiz`]

async function main() {
  const steps = DOWN ? DOWN_SQL : UP
  if (!APPLY) {
    console.log(`DRY RUN (${DOWN ? 'DOWN' : 'UP'}) — statements that would run:`)
    steps.forEach(s => console.log('  ', s))
    console.log('\nRun with --apply to execute.')
    return
  }
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: DB, port: process.env.DB_PORT || 3306,
  })
  try {
    for (const s of steps) { console.log('  RUN:', s); await c.query(s) }
    const [cols] = await c.query('SHOW COLUMNS FROM learn_articles LIKE "quiz"')
    console.log(DOWN ? 'quiz column present:' : 'quiz column present:', cols.length > 0)
  } finally { await c.end() }
}
main().catch(e => { console.error('migration error:', e.message); process.exit(1) })
