#!/usr/bin/env node
/**
 * verify-site-propagation.mjs — confirm a site is wired into every module.
 *
 * Read-only. Given a site id, it probes each subsystem (registration, icon,
 * capabilities, login access, and the content/social/seo/monitoring backing
 * tables) and prints a checklist of what the site is propagated into. Use it
 * after adding a site (the Add New Site wizard), or in CI.
 *
 * Usage:  node scripts/verify-site-propagation.mjs <siteId>
 * Exit:   0 if fully propagated for its enabled modules, 1 if gaps are found.
 */
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
dotenv.config()

const siteId = parseInt(process.argv[2], 10)
if (!siteId) { console.error('Usage: node scripts/verify-site-propagation.mjs <siteId>'); process.exit(2) }

const base = {
  host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT || 3306),
}
const conn = {}
const db = async name => (conn[name] ||= await mysql.createConnection({ ...base, database: name }))

// Module -> which DB its tables live in, and the tables that back it.
const MODULES = {
  content:    { db: 'tex7275_Content',        tables: ['announcements', 'tips', 'news', 'affiliate_cards'] },
  social:     { db: 'tex7275_Social',         tables: ['social_accounts', 'social_posts'] },
  seo:        { db: 'tex7275_Auth',           tables: ['seo_keywords', 'seo_competitors', 'seo_gaps'] },
  monitoring: { db: 'tex7275_ProjectTracker', tables: ['rank_tracking', 'competitor_rankings', 'search_console_data', 'heatmap_data', 'user_behavior'] },
  analytics:  { db: null, tables: [] }, // capability-only; reads other modules' data
  soccer:     { db: null, tables: [] }, // soccerbeacon-specific, not generically provisioned
}

const C = { ok: '\x1b[32m', warn: '\x1b[33m', bad: '\x1b[31m', dim: '\x1b[2m', off: '\x1b[0m' }
const line = (mark, text) => console.log(`  ${mark} ${text}`)
let gaps = 0

async function tableExists(name, table) {
  const c = await db(name)
  const [r] = await c.query('SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema=? AND table_name=?', [name, table])
  return r[0].n > 0
}
async function rowCount(name, table, sid) {
  const c = await db(name)
  const [r] = await c.query(`SELECT COUNT(*) n FROM \`${table}\` WHERE site_id=?`, [sid]).catch(() => [[{ n: null }]])
  return r[0].n
}

try {
  const auth = await db('tex7275_Auth')

  // 1) Registration + icon + capabilities
  const [sites] = await auth.query('SELECT id, name, is_active, icon, icon_path, capabilities FROM sites WHERE id=?', [siteId])
  if (!sites.length) { console.error(`${C.bad}Site #${siteId} not found in Auth.sites${C.off}`); process.exit(1) }
  const site = sites[0]
  let caps = site.capabilities
  if (typeof caps === 'string') { try { caps = JSON.parse(caps) } catch { caps = null } }
  caps ||= {}

  console.log(`\nSite #${site.id} — ${site.name}\n${'-'.repeat(40)}`)
  console.log('REGISTRATION')
  line(site.is_active ? `${C.ok}✓${C.off}` : `${C.warn}!${C.off}`, `active: ${site.is_active ? 'yes' : 'no (inactive)'}`)
  line(site.icon_path ? `${C.ok}✓${C.off}` : `${C.warn}!${C.off}`, `icon: ${site.icon_path || `(emoji only: ${site.icon || '🌐'})`}`)
  const capKeys = Object.keys(caps)
  line(capKeys.length ? `${C.ok}✓${C.off}` : `${C.bad}✗${C.off}`, `capabilities: ${capKeys.length ? capKeys.filter(k => caps[k]).join(', ') || '(none enabled)' : 'MISSING'}`)
  if (!capKeys.length) gaps++

  // 2) Login access (current single-site model: site-specific users OR all-sites users)
  const [[{ n: siteUsers }]] = await auth.query('SELECT COUNT(*) n FROM users WHERE site_id=?', [siteId])
  const [[{ n: allSiteUsers }]] = await auth.query('SELECT COUNT(*) n FROM users WHERE site_id IS NULL')
  console.log('\nLOGIN ACCESS')
  const canLogin = siteUsers > 0 || allSiteUsers > 0
  line(canLogin ? `${C.ok}✓${C.off}` : `${C.bad}✗${C.off}`, `${siteUsers} site-specific user(s) + ${allSiteUsers} all-sites admin(s)`)
  if (!canLogin) gaps++

  // 3) Per enabled module: tables exist (functional) + row count (informational)
  console.log('\nMODULES')
  for (const [mod, cfg] of Object.entries(MODULES)) {
    const enabled = caps[mod] === true || caps[mod] === 1
    if (!enabled) { line(`${C.dim}·${C.off}`, `${C.dim}${mod}: disabled${C.off}`); continue }
    if (!cfg.db) { line(`${C.ok}✓${C.off}`, `${mod}: enabled (capability-only, no dedicated tables)`); continue }

    const missing = []
    let total = 0
    for (const t of cfg.tables) {
      if (!(await tableExists(cfg.db, t))) { missing.push(t); continue }
      const n = await rowCount(cfg.db, t, siteId)
      if (typeof n === 'number') total += n
    }
    if (missing.length) {
      gaps++
      line(`${C.bad}✗${C.off}`, `${mod}: tables MISSING in ${cfg.db}: ${missing.join(', ')}`)
    } else {
      line(`${C.ok}✓${C.off}`, `${mod}: functional (${cfg.tables.length} tables in ${cfg.db}, ${total} row(s) for this site)`)
    }
  }

  console.log(`\n${'-'.repeat(40)}`)
  if (gaps === 0) console.log(`${C.ok}✓ Site #${siteId} is fully propagated across its enabled modules.${C.off}`)
  else console.log(`${C.warn}! Site #${siteId} has ${gaps} propagation gap(s) — see ✗ above.${C.off}`)
} finally {
  for (const c of Object.values(conn)) await c.end()
}
process.exit(gaps === 0 ? 0 : 1)
