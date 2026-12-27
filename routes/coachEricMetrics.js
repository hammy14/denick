import { Router } from 'express'
import { requireAdmin, getPool, sendError, vInt } from './_helpers.js'

// CoachEric (site 9) content + engagement metrics, read directly from the shared
// MariaDB (tex7275_CoachEric) — same admin-portal-reads-the-site's-DB pattern as
// the CardSparky and CardVaultIndex metrics. CoachEric is a content-only soccer
// coaching site (lessons + videos); these counts are its "metrics like the others".
//
// Tables: ce_lessons, ce_videos, ce_signups, ce_page_views (see scripts/init-coacheric-db.js).
// Resilient: if the pool or a table is missing, each query degrades to empty/zero
// so the portal shows "no data" rather than erroring.
export default function coachEricMetricsRoutes(pools) {
  const r = Router()
  const db = () => getPool(pools, 'tex7275_CoachEric')

  async function safe(sql, params = []) {
    const pool = db()
    if (!pool) return []
    try { const [rows] = await pool.query(sql, params); return rows }
    catch (err) { console.error('[coachEricMetrics]', err?.message); return [] }
  }
  const one = async (sql, params = []) => (await safe(sql, params))[0] || {}

  // GET /api/coacheric/metrics — content counts + engagement summary.
  r.get('/coacheric/metrics', requireAdmin, async (req, res) => {
    try {
      const lessons = await one(`SELECT COUNT(*) total, COALESCE(SUM(is_published),0) published FROM ce_lessons`)
      const videos = await one(`SELECT COUNT(*) total, COALESCE(SUM(is_published),0) published FROM ce_videos`)
      const lessonsByAge = await safe(`SELECT age_group, COUNT(*) n FROM ce_lessons GROUP BY age_group ORDER BY n DESC`)
      const lessonsByCategory = await safe(`SELECT category, COUNT(*) n FROM ce_lessons GROUP BY category ORDER BY n DESC`)
      const videosByLevel = await safe(`SELECT level, COUNT(*) n FROM ce_videos GROUP BY level ORDER BY n DESC`)
      const signupsTotal = await one(`SELECT COUNT(*) n FROM ce_signups`)
      const signups30 = await one(`SELECT COUNT(*) n FROM ce_signups WHERE created_at >= (NOW() - INTERVAL 30 DAY)`)
      const views30 = await one(`SELECT COALESCE(SUM(views),0) n FROM ce_page_views WHERE view_date >= (CURDATE() - INTERVAL 30 DAY)`)
      res.json({
        lessons: { total: lessons.total || 0, published: Number(lessons.published) || 0, by_age: lessonsByAge, by_category: lessonsByCategory },
        videos: { total: videos.total || 0, published: Number(videos.published) || 0, by_level: videosByLevel },
        signups: { total: signupsTotal.n || 0, last_30d: signups30.n || 0 },
        traffic: { views_30d: Number(views30.n) || 0 },
        asOf: new Date().toISOString(),
      })
    } catch (err) { sendError(res, err) }
  })

  // GET /api/coacheric/content?type=lessons|videos — the published content list,
  // for the CoachEric site (or the portal) to render from the DB.
  r.get('/coacheric/content', requireAdmin, async (req, res) => {
    try {
      const type = req.query.type === 'videos' ? 'videos' : 'lessons'
      const limit = vInt(req.query.limit ?? 200, 1, 500)
      const rows = type === 'videos'
        ? await safe(`SELECT slug, title, emoji, duration, level, description, youtube_id, is_published, sort_order FROM ce_videos ORDER BY sort_order, id LIMIT ?`, [limit])
        : await safe(`SELECT slug, title, emoji, category, age_group, summary, is_published, sort_order FROM ce_lessons ORDER BY sort_order, id LIMIT ?`, [limit])
      res.json({ type, count: rows.length, items: rows })
    } catch (err) { sendError(res, err) }
  })

  return r
}
