import jwt from 'jsonwebtoken'

// Read env at call time (not import time) so dotenv.config() has run first
// IMPORTANT: JWT_SECRET must be set in environment variables for production
const getSecret  = () => {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set. This is required for authentication.')
  }
  return secret
}
const getExpires = () => process.env.JWT_EXPIRES_IN || '8h'

// ── Input validation helpers ──────────────────────────────────────────────────

export function vStr(val, maxLen = 255, required = false) {
  const s = String(val ?? '').trim().slice(0, maxLen)
  if (required && !s) return null
  return s
}

export function vInt(val, min = 0, max = 999999) {
  const n = parseInt(val)
  if (isNaN(n)) return min
  return Math.max(min, Math.min(max, n))
}

export function vFloat(val, min = 0, max = 9999999) {
  const n = parseFloat(val)
  if (isNaN(n)) return min
  return Math.max(min, Math.min(max, n))
}

export function vEmail(val) {
  const s = String(val ?? '').trim().toLowerCase().slice(0, 254)
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null
}

export function vEnum(val, allowed) {
  return allowed.includes(val) ? val : null
}

// Password policy: min 8 chars, at least one letter and one number.
// Returns null if valid, or an error message string if invalid.
export function validatePassword(val) {
  const s = String(val ?? '')
  if (s.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Za-z]/.test(s)) return 'Password must contain at least one letter'
  if (!/[0-9]/.test(s)) return 'Password must contain at least one number'
  return null
}

// Configurable bcrypt cost (rounds). Raise over time as hardware improves.
export function bcryptCost() {
  const n = parseInt(process.env.BCRYPT_COST)
  return Number.isInteger(n) && n >= 10 && n <= 15 ? n : 12
}

// ── Pool resolution ─────────────────────────────────────────────────────────────
// Pools are keyed by the full database name (e.g. 'tex7275_Auth'). Some route
// modules historically referenced short or incorrect keys (e.g. 'Auth',
// 'tex7275_MTG'). getPool resolves a request to the correct pool: exact key
// first, then a case-insensitive substring match, so callers are resilient to
// the DB_NAMES ordering/prefix.
export function getPool(pools, key) {
  if (!pools || !key) return undefined
  if (pools[key]) return pools[key]
  const needle = String(key).toLowerCase()
  const match = Object.keys(pools).find(k => k.toLowerCase().includes(needle))
  return match ? pools[match] : undefined
}

// ── Auth middleware ────────────────────────────────────────────────────────────

// Minimal cookie reader (avoids adding a cookie-parser dependency).
function readCookie(req, name) {
  const raw = req.headers?.cookie
  if (!raw) return null
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim())
  }
  return null
}

// CSRF protection (double-submit cookie). Applied to cookie-authenticated
// state-changing requests. Requests authenticated with a Bearer token (API
// clients / scripts) carry no ambient cookie and are exempt. GET/HEAD/OPTIONS
// are safe methods and skipped.
export function csrfProtection(req, res, next) {
  const method = req.method
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next()
  const hasBearer = (req.headers['authorization'] || '').startsWith('Bearer ')
  if (hasBearer) return next()
  const cookieToken = readCookie(req, 'denick_csrf')
  const headerToken = req.headers['x-csrf-token']
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'CSRF validation failed' })
  }
  next()
}

export function requireAuth(req, res, next) {
  // Accept the JWT from the Authorization header (legacy) or the httpOnly cookie.
  const header = req.headers['authorization']
  let token = header && header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) token = readCookie(req, 'denick_token')
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' })
  }
  try {
    req.user = jwt.verify(token, getSecret())
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' })
    next()
  })
}

export function requireEditor(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user?.role === 'viewer') return res.status(403).json({ error: 'Viewers have read-only access' })
    next()
  })
}

// ── Activity logging (legacy helper — prefer logActivity from routes/activity.js) ──
// Updated to match new activity_log schema

export async function logActivity(pools, owner, type, message) {
  const auth = getPool(pools, 'Auth')
  if (!auth || !owner) return
  try {
    await auth.query(
      'INSERT INTO activity_log (user_id, action, entity_type, message) VALUES (?, ?, ?, ?)',
      [null, String(type).slice(0, 50), '', String(message).slice(0, 500)]
    )
  } catch { /* silent — table may not exist yet */ }
}

// Escape LIKE wildcards in user input to prevent LIKE injection.
// Each %, _ or \ is prefixed with a backslash so it is treated literally.
// Use with an explicit `ESCAPE '\\'` clause in the LIKE query.
export function escapeLike(str) {
  return String(str).replace(/[%_\\]/g, c => '\\' + c)
}

// Safe error response — logs full error server-side; mirrors errorHandler's
// policy: honor an APIError's statusCode, keep safe 4xx messages, and redact
// 5xx messages in production so internals are never leaked.
export function sendError(res, err, status) {
  const code = status || err.statusCode || err.status || 500
  console.error(`[${new Date().toISOString()}]`, err.name || 'Error', '-', err.message)
  const isProd = process.env.NODE_ENV === 'production'
  const message = (isProd && code >= 500) ? 'Internal server error' : err.message
  res.status(code).json({ error: message })
}

export { getSecret as JWT_SECRET, getExpires as JWT_EXPIRES }
