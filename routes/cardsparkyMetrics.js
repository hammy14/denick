import { Router } from 'express'
import { requireAuth, sendError, getPool } from './_helpers.js'

// "Graded" is a free-text column: '' / 'Ungraded' / '0' mean raw; anything else
// (e.g. 'PSA 10', 'Grade 9') means graded. GradingCompany is unused in the data.
const RAW_PREDICATE = "(Graded IS NULL OR Graded IN ('', 'Ungraded', '0'))"

// A collector is matched to a portal user account by name/email. Owner is free
// text and not a FK, so this join is best-effort; prefer a site-1 (CardSparky)
// account when a name matches more than one user.
const OWNER_USER_MATCH = `
  (u.display_name = o.Owner OR u.full_name = o.Owner OR u.email = o.Owner OR u.username = o.Owner)
`

// Ensure CardValue has a real created_at (added) date. Existing ~43k rows stay
// NULL on purpose — there is no source for their true creation date, so the
// added-this-week/month/year counts only reflect rows created from now on. A
// BEFORE INSERT trigger stamps new rows without needing a CardSparky code change.
async function ensureCreatedAt(pool) {
  await pool.query(`ALTER TABLE CardValue ADD COLUMN IF NOT EXISTS created_at DATETIME DEFAULT NULL`).catch(() => {})
  await pool.query(`
    CREATE TRIGGER IF NOT EXISTS cardvalue_set_created_at
    BEFORE INSERT ON CardValue
    FOR EACH ROW SET NEW.created_at = COALESCE(NEW.created_at, NOW())
  `).catch(() => {})
}

// CardSparky platform-wide metrics (all users), computed from the shared
// CardValue table in tex7275_IndCards. This is the admin "Card Tracked" view —
// it lives here in the Denick admin portal (and no longer in the CardSparky app).
export default function cardsparkyMetricsRoutes(pools) {
  const r = Router()
  const db = () => getPool(pools, 'tex7275_IndCards')

  ensureCreatedAt(db()).catch(err => console.error('[cardsparkyMetrics] migration:', err?.message))

  r.get('/cardsparky/metrics', requireAuth, async (req, res) => {
    try {
      const pool = db()
      if (!pool) return res.json({ totalCards: 0, collectors: 0, addedThisWeek: 0, byRole: [], added: { week: 0, month: 0, year: 0 } })

      const [[totals]] = await pool.query(
        'SELECT COUNT(*) AS totalCards, COUNT(DISTINCT Owner) AS collectors FROM CardValue'
      )

      // Collectors grouped by the matched user's role (one role per distinct owner).
      const [byRole] = await pool.query(`
        SELECT COALESCE(role, 'Unknown') AS role, COUNT(*) AS collectors FROM (
          SELECT o.Owner, (
            SELECT u.role FROM tex7275_Auth.users u
            WHERE ${OWNER_USER_MATCH}
            ORDER BY (u.site_id = 1) DESC LIMIT 1
          ) AS role
          FROM (SELECT DISTINCT Owner FROM CardValue WHERE Owner IS NOT NULL AND Owner <> '') o
        ) x GROUP BY COALESCE(role, 'Unknown') ORDER BY collectors DESC
      `).catch(() => [[]])

      // Added counts by real created_at (NULL-created legacy rows excluded).
      const [[added]] = await pool.query(`
        SELECT
          SUM(created_at >= (NOW() - INTERVAL 7 DAY))  AS week,
          SUM(created_at >= (NOW() - INTERVAL 1 MONTH)) AS month,
          SUM(created_at >= (NOW() - INTERVAL 1 YEAR))  AS year
        FROM CardValue WHERE created_at IS NOT NULL
      `).catch(() => [[{ week: 0, month: 0, year: 0 }]])

      res.json({
        totalCards: Number(totals?.totalCards ?? 0),
        collectors: Number(totals?.collectors ?? 0),
        byRole: byRole.map(x => ({ role: x.role, collectors: Number(x.collectors) })),
        added: {
          week: Number(added?.week ?? 0),
          month: Number(added?.month ?? 0),
          year: Number(added?.year ?? 0),
        },
        // Back-compat: the old flat field, now sourced from created_at.
        addedThisWeek: Number(added?.week ?? 0),
        asOf: new Date().toISOString(),
      })
    } catch (err) { sendError(res, err) }
  })

  // Per-collector drill-down: who the collectors are and their activity.
  r.get('/cardsparky/collectors', requireAuth, async (req, res) => {
    try {
      const pool = db()
      if (!pool) return res.json([])
      const [rows] = await pool.query(`
        SELECT
          c.Owner AS owner,
          COUNT(*) AS cards,
          ROUND(SUM(COALESCE(c.UngradedPrice, 0) * COALESCE(c.Qty, 1)), 2) AS portfolioValue,
          SUM(CASE WHEN ${RAW_PREDICATE} THEN 0 ELSE 1 END) AS graded,
          SUM(CASE WHEN ${RAW_PREDICATE} THEN 1 ELSE 0 END) AS raw,
          COUNT(DISTINCT c.Sport) AS sports,
          MAX(c.LastUpdated) AS lastActivity,
          (SELECT u.role FROM tex7275_Auth.users u
             WHERE (u.display_name = c.Owner OR u.full_name = c.Owner OR u.email = c.Owner OR u.username = c.Owner)
             ORDER BY (u.site_id = 1) DESC LIMIT 1) AS role
        FROM CardValue c
        WHERE c.Owner IS NOT NULL AND c.Owner <> ''
        GROUP BY c.Owner
        ORDER BY cards DESC
      `)
      res.json(rows.map(x => ({
        owner: x.owner,
        role: x.role || 'Unknown',
        cards: Number(x.cards),
        portfolioValue: Number(x.portfolioValue ?? 0),
        graded: Number(x.graded),
        raw: Number(x.raw),
        sports: Number(x.sports),
        lastActivity: x.lastActivity,
      })))
    } catch (err) { sendError(res, err) }
  })

  return r
}
