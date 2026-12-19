#!/usr/bin/env node
/**
 * Migrate CardSparky affiliate cards into the central Denick content hub.
 *
 *   SOURCE: tex7275_Auth.affiliate_cards           (CardSparky's legacy table)
 *   DEST:   tex7275_Content.affiliate_cards        (site-scoped, with image_url)
 *
 * All migrated rows are tagged site_id=1 (CardSparky) and created_by='migration'.
 * Idempotent: a row is skipped if a non-deleted dest row already exists with the
 * same (site_id, href, title).
 *
 * Usage:
 *   node scripts/migrate-affiliate-cards.mjs            # dry run (reports only)
 *   node scripts/migrate-affiliate-cards.mjs --apply    # perform the migration
 *
 * ROLLBACK (removes only migrated rows, leaves manually-added ones):
 *   DELETE FROM tex7275_Content.affiliate_cards WHERE site_id=1 AND created_by='migration';
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
dotenv.config()

const APPLY = process.argv.includes('--apply')
const SITE_ID = 1

function pool(db) {
  return mysql.createPool({
    host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: db, port: process.env.DB_PORT || 3306,
  })
}

async function main() {
  const src = pool('tex7275_Auth')
  const dst = pool('tex7275_Content')
  try {
    const [rows] = await src.query('SELECT * FROM affiliate_cards')
    console.log(`Source rows: ${rows.length}`)
    let inserted = 0, skipped = 0
    for (const c of rows) {
      const [ex] = await dst.query(
        'SELECT id FROM affiliate_cards WHERE site_id=? AND href=? AND title=? AND deleted_at IS NULL LIMIT 1',
        [SITE_ID, c.href, c.title]
      )
      if (ex.length) { skipped++; continue }
      if (APPLY) {
        await dst.query(
          `INSERT INTO affiliate_cards (site_id, page, icon, image_url, title, description, cta, href, tag, sort_order, is_active, created_by)
           VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, 1, 'migration')`,
          [SITE_ID, c.page || 'home', c.icon || '', c.title, c.description || '', c.cta || '', c.href, c.tag || '', c.sort_order || 0]
        )
      }
      inserted++
    }
    console.log(APPLY
      ? `Migrated ${inserted} card(s), skipped ${skipped} already-present.`
      : `DRY RUN: would migrate ${inserted}, skip ${skipped}. Re-run with --apply.`)
    // Verify parity (non-deleted migrated rows vs source)
    const [[{ n }]] = await dst.query("SELECT COUNT(*) n FROM affiliate_cards WHERE site_id=? AND created_by='migration' AND deleted_at IS NULL", [SITE_ID])
    console.log(`Dest migrated rows now: ${n}`)
  } catch (err) {
    console.error('Migration error:', err.message)
    process.exit(1)
  } finally {
    await src.end(); await dst.end()
  }
}

main()
