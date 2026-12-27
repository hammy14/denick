#!/usr/bin/env node
/**
 * #2656 — Add a `site_id` dimension to the central Learn Hub progress store.
 *
 * The store already lives in the shared `tex7275_Auth` DB (every site's backend
 * connects to it): `learn_progress` (owner, section_key) and `learn_streak`
 * (owner PK). Today it has no site dimension, so CardSparky (site 1) and
 * CardVaultIndex (site 5) would collide on shared section keys
 * (beginner-roadmap, card-identification, …). This migration adds `site_id`,
 * backfilling existing rows to site 1 (all current rows are CardSparky's), and
 * re-keys the uniqueness to (owner, site_id, …).
 *
 * SAFETY: dry-run by default — prints the SQL and exits, changing nothing.
 *   node scripts/migrate-learn-progress-siteid.js            # dry run (default)
 *   node scripts/migrate-learn-progress-siteid.js --selftest # clone tables, run UP+DOWN on clones, drop them (no prod mutation)
 *   node scripts/migrate-learn-progress-siteid.js --apply     # APPLY to the real tables (deploy-time only)
 *   node scripts/migrate-learn-progress-siteid.js --down      # reverse (with --apply)
 *
 * Idempotent: checks column/key existence before each change, so re-running is safe.
 */
require('dotenv').config()
const mysql = require('mysql2/promise')

const DB = 'tex7275_Auth'
const APPLY = process.argv.includes('--apply')
const DOWN = process.argv.includes('--down')
const SELFTEST = process.argv.includes('--selftest')

async function columnExists(c, table, col) {
  const [r] = await c.query(
    'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 1', [DB, table, col])
  return r.length > 0
}
async function indexExists(c, table, idx) {
  const [r] = await c.query(
    'SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME=? LIMIT 1', [DB, table, idx])
  return r.length > 0
}

// Build the ordered UP/DOWN step lists for a given table-name pair (real or clones).
// Each step: { sql, skip?: async(c)=>bool } so we can make it idempotent.
function upSteps(progress, streak) {
  return [
    { sql: `ALTER TABLE \`${progress}\` ADD COLUMN site_id INT NOT NULL DEFAULT 1 AFTER owner`,
      skip: (c) => columnExists(c, progress, 'site_id') },
    { sql: `ALTER TABLE \`${progress}\` DROP INDEX uniq_owner_section`,
      skip: async (c) => !(await indexExists(c, progress, 'uniq_owner_section')) },
    { sql: `ALTER TABLE \`${progress}\` ADD UNIQUE KEY uniq_owner_site_section (owner, site_id, section_key)`,
      skip: (c) => indexExists(c, progress, 'uniq_owner_site_section') },
    { sql: `ALTER TABLE \`${streak}\` ADD COLUMN site_id INT NOT NULL DEFAULT 1 AFTER owner`,
      skip: (c) => columnExists(c, streak, 'site_id') },
    // streak PK was (owner); re-key to (owner, site_id).
    { sql: `ALTER TABLE \`${streak}\` DROP PRIMARY KEY, ADD PRIMARY KEY (owner, site_id)`,
      skip: async (c) => {
        // skip if composite PK already present (site_id part of PK)
        const [r] = await c.query(
          `SELECT COUNT(*) n FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME='PRIMARY'`, [DB, streak])
        return r[0].n >= 2
      } },
  ]
}
function downSteps(progress, streak) {
  return [
    { sql: `ALTER TABLE \`${streak}\` DROP PRIMARY KEY, ADD PRIMARY KEY (owner)`,
      skip: async (c) => {
        const [r] = await c.query(
          `SELECT COUNT(*) n FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME='PRIMARY'`, [DB, streak])
        return r[0].n < 2
      } },
    { sql: `ALTER TABLE \`${streak}\` DROP COLUMN site_id`, skip: async (c) => !(await columnExists(c, streak, 'site_id')) },
    { sql: `ALTER TABLE \`${progress}\` DROP INDEX uniq_owner_site_section`, skip: async (c) => !(await indexExists(c, progress, 'uniq_owner_site_section')) },
    { sql: `ALTER TABLE \`${progress}\` ADD UNIQUE KEY uniq_owner_section (owner, section_key)`, skip: (c) => indexExists(c, progress, 'uniq_owner_section') },
    { sql: `ALTER TABLE \`${progress}\` DROP COLUMN site_id`, skip: async (c) => !(await columnExists(c, progress, 'site_id')) },
  ]
}

async function run(c, steps) {
  for (const s of steps) {
    if (s.skip && await s.skip(c)) { console.log('  SKIP (already applied):', s.sql); continue }
    console.log('  RUN :', s.sql)
    await c.query(s.sql)
  }
}

async function main() {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: DB, port: process.env.DB_PORT || 3306, multipleStatements: false,
  })
  try {
    if (SELFTEST) {
      // Clone the live table STRUCTURE (not data) into scratch tables, run UP then
      // DOWN on the clones, then drop them. Proves the SQL is valid against this
      // MySQL/MariaDB without touching the real learn_progress/learn_streak.
      const P = 'learn_progress__migtest', S = 'learn_streak__migtest'
      console.log('[selftest] cloning structures ->', P, S)
      await c.query(`DROP TABLE IF EXISTS \`${P}\``); await c.query(`DROP TABLE IF EXISTS \`${S}\``)
      await c.query(`CREATE TABLE \`${P}\` LIKE learn_progress`)
      await c.query(`CREATE TABLE \`${S}\` LIKE learn_streak`)
      // seed a couple rows so the unique/PK re-key is exercised with data present
      await c.query(`INSERT INTO \`${P}\` (owner, section_key) VALUES ('t@example.com','academy'),('t@example.com','grading-101')`)
      await c.query(`INSERT INTO \`${S}\` (owner, last_date, count) VALUES ('t@example.com', CURDATE(), 3)`)
      // UP/DOWN helpers must look at the clone tables, but our skip() checks query the
      // real table names via information_schema; override by checking the clone names.
      const upS = upStepsClone(P, S), downS = downStepsClone(P, S)
      console.log('[selftest] UP:'); await run(c, upS)
      const [pc] = await c.query(`SHOW COLUMNS FROM \`${P}\``); console.log('  ', P, 'cols:', pc.map(x => x.Field).join(','))
      const [sc] = await c.query(`SHOW COLUMNS FROM \`${S}\``); console.log('  ', S, 'cols:', sc.map(x => x.Field).join(','))
      console.log('[selftest] DOWN:'); await run(c, downS)
      await c.query(`DROP TABLE IF EXISTS \`${P}\``); await c.query(`DROP TABLE IF EXISTS \`${S}\``)
      console.log('[selftest] OK — UP+DOWN valid, clones dropped, real tables untouched')
      return
    }
    const steps = DOWN ? downSteps('learn_progress', 'learn_streak') : upSteps('learn_progress', 'learn_streak')
    if (!APPLY) {
      console.log(`DRY RUN (${DOWN ? 'DOWN' : 'UP'}) — no changes made. Statements that WOULD run:`)
      for (const s of steps) console.log('  ', s.sql)
      console.log('\nRun with --apply to execute (deploy-time only). Use --selftest to validate against table clones first.')
      return
    }
    console.log(`APPLYING ${DOWN ? 'DOWN' : 'UP'} to ${DB}.learn_progress / learn_streak`)
    await run(c, steps)
    console.log('Done.')
  } finally { await c.end() }
}

// Clone-table skip() checks (query information_schema by the clone name).
function upStepsClone(P, S) {
  const colEx = (t, col) => async (c) => { const [r] = await c.query('SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 1', [DB, t, col]); return r.length > 0 }
  const idxEx = (t, i) => async (c) => { const [r] = await c.query('SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME=? LIMIT 1', [DB, t, i]); return r.length > 0 }
  const pkCount = (t) => async (c) => { const [r] = await c.query(`SELECT COUNT(*) n FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME='PRIMARY'`, [DB, t]); return r[0].n }
  return [
    { sql: `ALTER TABLE \`${P}\` ADD COLUMN site_id INT NOT NULL DEFAULT 1 AFTER owner`, skip: colEx(P, 'site_id') },
    { sql: `ALTER TABLE \`${P}\` DROP INDEX uniq_owner_section`, skip: async (c) => !(await idxEx(P, 'uniq_owner_section')(c)) },
    { sql: `ALTER TABLE \`${P}\` ADD UNIQUE KEY uniq_owner_site_section (owner, site_id, section_key)`, skip: idxEx(P, 'uniq_owner_site_section') },
    { sql: `ALTER TABLE \`${S}\` ADD COLUMN site_id INT NOT NULL DEFAULT 1 AFTER owner`, skip: colEx(S, 'site_id') },
    { sql: `ALTER TABLE \`${S}\` DROP PRIMARY KEY, ADD PRIMARY KEY (owner, site_id)`, skip: async (c) => (await pkCount(S)(c)) >= 2 },
  ]
}
function downStepsClone(P, S) {
  const colEx = (t, col) => async (c) => { const [r] = await c.query('SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND COLUMN_NAME=? LIMIT 1', [DB, t, col]); return r.length > 0 }
  const idxEx = (t, i) => async (c) => { const [r] = await c.query('SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME=? LIMIT 1', [DB, t, i]); return r.length > 0 }
  const pkCount = (t) => async (c) => { const [r] = await c.query(`SELECT COUNT(*) n FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? AND INDEX_NAME='PRIMARY'`, [DB, t]); return r[0].n }
  return [
    { sql: `ALTER TABLE \`${S}\` DROP PRIMARY KEY, ADD PRIMARY KEY (owner)`, skip: async (c) => (await pkCount(S)(c)) < 2 },
    { sql: `ALTER TABLE \`${S}\` DROP COLUMN site_id`, skip: async (c) => !(await colEx(S, 'site_id')(c)) },
    { sql: `ALTER TABLE \`${P}\` DROP INDEX uniq_owner_site_section`, skip: async (c) => !(await idxEx(P, 'uniq_owner_site_section')(c)) },
    { sql: `ALTER TABLE \`${P}\` ADD UNIQUE KEY uniq_owner_section (owner, section_key)`, skip: idxEx(P, 'uniq_owner_section') },
    { sql: `ALTER TABLE \`${P}\` DROP COLUMN site_id`, skip: async (c) => !(await colEx(P, 'site_id')(c)) },
  ]
}

main().catch((e) => { console.error('migration error:', e.message); process.exit(1) })
