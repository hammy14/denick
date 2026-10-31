import { Router } from 'express'
import { vInt, requireAuth, sendError, getPool } from './_helpers.js'

/**
 * Log an activity event. Call this from other routes.
 * @param {object} pool - Auth database pool
 * @param {{ siteId?, userId?, action, entityType?, entityId?, message }} entry
 */
export async function logActivity(pool, { siteId = null, userId = null, action, entityType = '', entityId = null, message }) {
  if (!pool || typeof pool.query !== 'function') {
    console.error('[activity] Skipped log — no valid Auth pool provided')
    return
  }
  try {
    await pool.query(
      'INSERT INTO activity_log (site_id, user_id, action, entity_type, entity_id, message) VALUES (?,?,?,?,?,?)',
      [siteId, userId, action, entityType, entityId, message]
    )
  } catch (err) {
    console.error('[activity] Failed to log:', err.message)
  }
}

export default function activityRoutes(pools) {
  const r = Router()
  const auth = () => getPool(pools, 'Auth')

  // Get recent activity (optionally filtered by site_id)
  r.get('/activity', requireAuth, async (req, res) => {
    try {
      const limit = vInt(req.query.limit, 1, 100) || 20
      const siteId = req.query.site_id ? vInt(req.query.site_id, 1) : null

      let sql = 'SELECT id, site_id, user_id, action, entity_type, entity_id, message, created_at FROM activity_log'
      const params = []

      if (siteId) {
        sql += ' WHERE site_id = ? OR site_id IS NULL'
        params.push(siteId)
      }

      sql += ' ORDER BY created_at DESC LIMIT ?'
      params.push(limit)

      const [rows] = await auth().query(sql, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  return r
}
