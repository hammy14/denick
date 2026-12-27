import { Router } from 'express'
import { requireAdmin, getPool, sendError, vInt } from './_helpers.js'

// CardVaultIndex (site 5) platform metrics + affiliate stats, read directly from
// the shared MariaDB (tex7275_CardVaultIndex) the same way the CardSparky "Card
// Tracked" view reads tex7275_IndCards. Denick is the admin portal and the single
// place these dashboards live, so the data is read server-side (same-origin, admin
// only) rather than via a cross-origin call to the CVI app.
//
// The queries mirror CardVaultIndex's own admin endpoints:
//   - src/routes/admin.js      GET /api/admin/metrics
//   - src/routes/affiliate.js  GET /api/affiliate/stats
// Tables: cvi_collections, cvi_price_history, cvi_affiliate_clicks, cvi_share.
//
// Resilience: if the pool is missing (DB not listed) or the DB user lacks a SELECT
// grant on tex7275_CardVaultIndex, every query degrades to a safe empty/zero shape
// instead of failing the request — so the portal shows "no data" rather than an error.
export default function cardVaultIndexMetricsRoutes(pools) {
  const r = Router()
  const db = () => getPool(pools, 'tex7275_CardVaultIndex')

  // Run a query, returning [] on any failure (missing pool, missing grant, etc.).
  async function safe(sql, params = []) {
    const pool = db()
    if (!pool) return []
    try {
      const [rows] = await pool.query(sql, params)
      return rows
    } catch (err) {
      console.error('[cardVaultIndexMetrics]', err?.message)
      return []
    }
  }
  const one = async (sql, params = []) => (await safe(sql, params))[0] || {}

  // GET /api/cardvaultindex/metrics — site success summary (mirrors CVI /admin/metrics).
  r.get('/cardvaultindex/metrics', requireAdmin, async (req, res) => {
    try {
      const col = await one(`
        SELECT
          COUNT(*) AS items,
          COUNT(DISTINCT user_id) AS collectors,
          COUNT(DISTINCT CONCAT(game, ':', card_id)) AS distinct_cards,
          COALESCE(SUM(CASE WHEN list_type='owned' THEN quantity ELSE 0 END), 0) AS owned_cards,
          COALESCE(ROUND(SUM(CASE WHEN list_type='owned' THEN price * quantity ELSE 0 END), 2), 0) AS owned_value,
          COALESCE(SUM(CASE WHEN list_type='want' THEN 1 ELSE 0 END), 0) AS want_items,
          COALESCE(SUM(CASE WHEN grade_company IS NOT NULL AND grade_company <> '' THEN 1 ELSE 0 END), 0) AS graded_items
        FROM cvi_collections`)
      const price = await one(`
        SELECT COUNT(*) AS snapshots,
               COUNT(DISTINCT CONCAT(game, ':', card_id)) AS cards_tracked,
               COUNT(DISTINCT snapshot_date) AS days_tracked
        FROM cvi_price_history`)
      const clicks30 = await one(`SELECT COUNT(*) AS n FROM cvi_affiliate_clicks WHERE created_at >= (NOW() - INTERVAL 30 DAY)`)
      const clicks7 = await one(`SELECT COUNT(*) AS n FROM cvi_affiliate_clicks WHERE created_at >= (NOW() - INTERVAL 7 DAY)`)
      const shares = await one(`SELECT COUNT(*) AS n FROM cvi_share`)
      const clicksByGame = await safe(`
        SELECT game, COUNT(*) clicks FROM cvi_affiliate_clicks
        WHERE game IS NOT NULL AND created_at >= (NOW() - INTERVAL 30 DAY)
        GROUP BY game ORDER BY clicks DESC`)
      res.json({
        collection: col,
        price,
        affiliate: { clicks_30d: clicks30.n || 0, clicks_7d: clicks7.n || 0, by_game: clicksByGame },
        sharing: { shared_lists: shares.n || 0 },
        asOf: new Date().toISOString(),
      })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/cardvaultindex/affiliate-stats?days=30 — affiliate click breakdown
  // (mirrors CVI /affiliate/stats). days is clamped to 1..365.
  r.get('/cardvaultindex/affiliate-stats', requireAdmin, async (req, res) => {
    try {
      const days = vInt(req.query.days ?? 30, 1, 365)
      const where = 'created_at >= (NOW() - INTERVAL ? DAY)'
      const totals = await one(`SELECT COUNT(*) total, COUNT(DISTINCT user_id) users FROM cvi_affiliate_clicks WHERE ${where}`, [days])
      const byNetwork = await safe(`SELECT network, COUNT(*) clicks FROM cvi_affiliate_clicks WHERE ${where} GROUP BY network ORDER BY clicks DESC`, [days])
      const byDay = await safe(`SELECT DATE_FORMAT(created_at,'%Y-%m-%d') date, COUNT(*) clicks FROM cvi_affiliate_clicks WHERE ${where} GROUP BY date ORDER BY date`, [days])
      const topCards = await safe(
        `SELECT game, card_id, MAX(card_name) card_name, COUNT(*) clicks FROM cvi_affiliate_clicks
         WHERE ${where} AND card_id IS NOT NULL GROUP BY game, card_id ORDER BY clicks DESC LIMIT 15`, [days])
      res.json({ days, totals, byNetwork, byDay, topCards, asOf: new Date().toISOString() })
    } catch (err) { sendError(res, err) }
  })

  return r
}
