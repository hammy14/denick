import { Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { vStr, vEmail, vEnum, vInt, requireAuth, requireAdmin, JWT_SECRET, JWT_EXPIRES, sendError, validatePassword, bcryptCost } from './_helpers.js'

const PLANS = ['explorer', 'collector', 'premier', 'elite']

// Many-to-many user->site access. Idempotent: creates the join table and
// backfills any user who has no grants yet from their legacy single `site_id`
// (one site) or, when that is null ("All Sites"), every active site. Running
// this never removes an existing grant, so it can't lock anyone out.
async function ensureUserSites(pool) {
  if (!pool) return
  await pool.query(`CREATE TABLE IF NOT EXISTS user_sites (
    user_id INT NOT NULL,
    site_id INT NOT NULL,
    PRIMARY KEY (user_id, site_id),
    INDEX idx_user (user_id)
  )`).catch(() => {})
  let users = []
  try { [users] = await pool.query('SELECT id, site_id FROM users WHERE id NOT IN (SELECT DISTINCT user_id FROM user_sites)') }
  catch { return }
  let activeSites = []
  try { const [s] = await pool.query('SELECT id FROM sites WHERE is_active = 1'); activeSites = s.map(x => x.id) } catch { activeSites = [] }
  for (const u of users) {
    const grants = u.site_id ? [u.site_id] : activeSites
    for (const sid of grants) {
      await pool.query('INSERT IGNORE INTO user_sites (user_id, site_id) VALUES (?, ?)', [u.id, sid]).catch(() => {})
    }
  }
}

// Keep "All Sites" users (site_id IS NULL) granted every active site. Without
// this, a newly added site is invisible to existing admins until they are
// re-granted by hand (exactly what happened when CoachEric was added). Runs on
// startup; INSERT IGNORE only adds, never revokes, so it can't lock anyone out.
async function ensureAllSitesGrants(pool) {
  if (!pool) return
  try {
    await pool.query(`
      INSERT IGNORE INTO user_sites (user_id, site_id)
      SELECT u.id, s.id
      FROM users u
      JOIN sites s ON s.is_active = 1
      WHERE u.site_id IS NULL
    `)
  } catch { /* table may not exist yet */ }
}

export default function authRoutes(pools) {
  const r = Router()
  const db = () => pools['tex7275_Auth']
  ensureUserSites(db()).catch(() => {})
  ensureAllSitesGrants(db()).catch(() => {})

  // The list of site ids a user may access (empty array = no access).
  const allowedSites = async (userId) => {
    const [rows] = await db().query('SELECT site_id FROM user_sites WHERE user_id = ?', [userId])
    return rows.map(r => r.site_id)
  }
  // Replace a user's grants. `siteIds` null/undefined => leave unchanged.
  const setUserSites = async (userId, siteIds) => {
    if (!Array.isArray(siteIds)) return
    await db().query('DELETE FROM user_sites WHERE user_id = ?', [userId])
    for (const sid of siteIds) {
      const n = parseInt(sid, 10)
      if (n > 0) await db().query('INSERT IGNORE INTO user_sites (user_id, site_id) VALUES (?, ?)', [userId, n]).catch(() => {})
    }
  }

  r.post('/auth/login', async (req, res) => {
    try {
      const email    = vEmail(req?.body?.email)
      const password = vStr(req?.body?.password, 128, true)
      if (!email || !password) return res.status(400).json({ error: 'Valid email and password required' })
      const [[users]] = await Promise.all([
        db().query('SELECT * FROM users WHERE email = ? LIMIT 1', [email])
      ])
      const user = users[0]
      if (!user) return res.status(401).json({ error: 'Invalid email or password' })
      const match = await bcrypt.compare(password, user.password_hash)
      if (!match) return res.status(401).json({ error: 'Invalid email or password' })
      // App-level role vocabulary: 'admin' (full access) or 'viewer' (read-only).
      // The DB stores 'Admin'/'Standard'; Standard maps to the read-only viewer tier.
      const role = user.role === 'Admin' ? 'admin' : 'viewer'
      const allowed_sites = await allowedSites(user.id)
      const payload = {
        id: user.id,
        name: user.display_name || user.full_name || user.email,
        email: user.email,
        role,
        plan: PLANS.includes(user.plan) ? user.plan : 'explorer',
        owner: user.display_name || user.full_name || '',
        mustResetPassword: !!user.must_reset_password,
        allowed_sites,
      }
      const token = jwt.sign(payload, JWT_SECRET(), { expiresIn: JWT_EXPIRES() })
      const isProd = process.env.NODE_ENV === 'production'
      const maxAge = 8 * 60 * 60 * 1000 // 8h, matches JWT_EXPIRES default
      // JWT as an httpOnly cookie (not readable by JS → mitigates XSS token theft).
      res.cookie('denick_token', token, {
        httpOnly: true, secure: isProd, sameSite: 'strict', maxAge, path: '/',
      })
      // CSRF token: a readable companion cookie for the double-submit pattern.
      // The frontend echoes it in the X-CSRF-Token header on state-changing calls.
      const csrfToken = crypto.randomBytes(24).toString('hex')
      res.cookie('denick_csrf', csrfToken, {
        httpOnly: false, secure: isProd, sameSite: 'strict', maxAge, path: '/',
      })
      // Token still returned in JSON for backward-compatible (Bearer) API clients.
      res.json({ ...payload, token, csrfToken })
    } catch (err) {
      sendError(res, err)
    }
  })

  r.get('/auth/users', requireAdmin, async (req, res) => {
    try {
      const site_id = req?.query?.site_id
      const where = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []
      const [users] = await db().query(`SELECT id, email, display_name, full_name, role, plan, must_reset_password, site_id, created_at FROM users ${where} ORDER BY created_at DESC`, params)
      // Grants per user, in one query.
      const [grantRows] = await db().query('SELECT user_id, site_id FROM user_sites')
      const grants = {}
      grantRows.forEach(g => { (grants[g.user_id] = grants[g.user_id] || []).push(g.site_id) })
      res.json(users.map(u => ({
        id: u.id,
        name: u.display_name || u.full_name || u.email,
        email: u.email,
        role: u.role === 'Admin' ? 'admin' : 'viewer',
        plan: PLANS.includes(u.plan) ? u.plan : 'explorer',
        owner: u.display_name || u.full_name || '',
        mustResetPassword: !!u.must_reset_password,
        site_id: u.site_id,
        site_ids: grants[u.id] || []
      })))
    } catch (err) {
      sendError(res, err)
    }
  })

  r.post('/auth/users', requireAdmin, async (req, res) => {
    const name     = vStr(req.body.name ?? req.body.owner, 100)
    const email    = vEmail(req.body.email)
    const password = vStr(req.body.password, 128, true)
    const role     = vEnum(req.body.role, ['admin', 'viewer', 'user']) ?? 'viewer'
    const plan     = vEnum(req.body.plan, PLANS) ?? 'explorer'
    const owner    = vStr(req.body.owner ?? req.body.name, 100)
    // site_ids: the new multi-site model. Fall back to a single legacy site_id.
    const site_ids = Array.isArray(req.body.site_ids)
      ? req.body.site_ids.map(n => parseInt(n, 10)).filter(n => n > 0)
      : (req.body.site_id ? [vInt(req.body.site_id, 1)] : [])
    const legacySite = site_ids.length === 1 ? site_ids[0] : null // keep the old column coherent
    if (!email || !password) return res.status(400).json({ error: 'Valid email and password required' })
    const pwErr = validatePassword(password)
    if (pwErr) return res.status(400).json({ error: pwErr })
    try {
      const hash = await bcrypt.hash(password, bcryptCost())
      const dbRole = role === 'admin' ? 'Admin' : 'Standard'
      const [result] = await db().query('INSERT INTO users (email, password_hash, display_name, full_name, role, plan, site_id) VALUES (?, ?, ?, ?, ?, ?, ?)', [email, hash, name || owner || '', owner || name || '', dbRole, plan, legacySite])
      await setUserSites(result.insertId, site_ids)
      res.json({ ok: true, id: result.insertId })
    } catch (err) {
      sendError(res, err)
    }
  })

  r.put('/auth/users/:id', requireAdmin, async (req, res) => {
    const { id } = req.params
    const name     = vStr(req.body.name ?? req.body.owner, 100)
    const email    = vEmail(req.body.email)
    const password = vStr(req.body.password, 128)
    const role     = vEnum(req.body.role, ['admin', 'viewer', 'user']) ?? 'viewer'
    const plan     = vEnum(req.body.plan, PLANS) ?? 'explorer'
    const owner    = vStr(req.body.owner ?? req.body.name, 100)
    // site_ids present => replace grants. Absent => leave grants unchanged.
    const site_ids = Array.isArray(req.body.site_ids)
      ? req.body.site_ids.map(n => parseInt(n, 10)).filter(n => n > 0)
      : undefined
    const site_id = site_ids !== undefined
      ? (site_ids.length === 1 ? site_ids[0] : null)
      : (req.body.site_id !== undefined ? (req.body.site_id ? vInt(req.body.site_id, 1) : null) : undefined)
    if (!email) return res.status(400).json({ error: 'Valid email required' })
    if (password) {
      const pwErr = validatePassword(password)
      if (pwErr) return res.status(400).json({ error: pwErr })
    }
    try {
      const dbRole = role === 'admin' ? 'Admin' : 'Standard'
      if (password) {
        const hash = await bcrypt.hash(password, bcryptCost())
        await db().query('UPDATE users SET email=?, display_name=?, full_name=?, role=?, plan=?, password_hash=?, site_id=? WHERE id=?', [email, name || owner || '', owner || name || '', dbRole, plan, hash, site_id ?? null, id])
      } else {
        await db().query('UPDATE users SET email=?, display_name=?, full_name=?, role=?, plan=?, site_id=? WHERE id=?', [email, name || owner || '', owner || name || '', dbRole, plan, site_id ?? null, id])
      }
      await setUserSites(id, site_ids)
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  r.delete('/auth/users/:id', requireAdmin, async (req, res) => {
    try {
      await db().query('DELETE FROM users WHERE id = ?', [req.params.id])
      await db().query('DELETE FROM user_sites WHERE user_id = ?', [req.params.id]).catch(() => {})
      res.json({ ok: true })
    } catch (err) {
      sendError(res, err)
    }
  })

  // Logout — clears the auth cookie. Client should also drop any stored token.
  r.post('/auth/logout', (req, res) => {
    res.clearCookie('denick_token', { path: '/' })
    res.clearCookie('denick_csrf', { path: '/' })
    res.json({ ok: true })
  })

  // ── Plan change requests (submitted from CardSparky's upgrade page) ──────────
  r.get('/auth/plan-requests', requireAdmin, async (req, res) => {
    try {
      const [rows] = await db().query(
        "SELECT * FROM plan_requests ORDER BY (status='pending') DESC, created_at DESC LIMIT 200"
      )
      res.json(rows)
    } catch (err) {
      // Table may not exist yet (no requests submitted)
      res.json([])
    }
  })

  r.post('/auth/plan-requests/:id/approve', requireAdmin, async (req, res) => {
    try {
      const [[reqRow]] = await db().query('SELECT * FROM plan_requests WHERE id = ? LIMIT 1', [req.params.id])
      if (!reqRow) return res.status(404).json({ error: 'Request not found' })
      const plan = PLANS.includes(reqRow.requested_plan) ? reqRow.requested_plan : 'explorer'
      if (reqRow.user_id) {
        await db().query('UPDATE users SET plan = ? WHERE id = ?', [plan, reqRow.user_id])
      } else if (reqRow.email) {
        await db().query('UPDATE users SET plan = ? WHERE email = ?', [plan, reqRow.email])
      }
      await db().query("UPDATE plan_requests SET status = 'approved' WHERE id = ?", [req.params.id])
      res.json({ ok: true, plan })
    } catch (err) { sendError(res, err) }
  })

  r.post('/auth/plan-requests/:id/reject', requireAdmin, async (req, res) => {
    try {
      await db().query("UPDATE plan_requests SET status = 'rejected' WHERE id = ?", [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Password Reset
  r.put('/auth/reset-password', requireAuth, async (req, res) => {
    const password = vStr(req.body.password, 128, true)
    const pwErr = validatePassword(password)
    if (pwErr) return res.status(400).json({ error: pwErr })
    try {
      const hash = await bcrypt.hash(password, bcryptCost())
      await db().query('UPDATE users SET password_hash=?, must_reset_password=0 WHERE id=?', [hash, req.user.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Login History
  r.get('/auth/loginhistory', requireAdmin, async (req, res) => {
    const { page = 1, perpage = 50, email = '', status = '' } = req?.query || {}
    const limit = Math.min(parseInt(perpage), 200)
    const offset = (parseInt(page) - 1) * limit
    const where = []; const params = []
    if (email)  { where.push('l.email LIKE ?'); params.push(`%${email}%`) }
    if (status) { where.push('l.status = ?'); params.push(status) }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
    try {
      const [[rows], [countResult]] = await Promise.all([
        db().query(`SELECT l.id, l.user_id, l.email, l.login_time, l.logout_time, l.ip_address, l.user_agent, l.status, l.duration, u.display_name FROM login_log l LEFT JOIN users u ON u.id = l.user_id ${whereSql} ORDER BY l.login_time DESC LIMIT ? OFFSET ?`, [...params, limit, offset]),
        db().query(`SELECT COUNT(*) AS total FROM login_log l ${whereSql}`, params),
      ])
      res.json({ rows, total: countResult[0].total })
    } catch (err) {
      sendError(res, err)
    }
  })

  return r
}
