import express from 'express'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { networkInterfaces, hostname as osHostname } from 'os'
import compression from 'compression'
import mysql from 'mysql2/promise'
import cors from 'cors'
import dotenv from 'dotenv'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { requireAuth, requireAdmin, csrfProtection } from './routes/_helpers.js'
import { createLogger, requestLogger, errorLogger } from './routes/logger.js'
import { cacheMiddleware, deduplicationMiddleware, getCacheStats } from './routes/caching.js'
import { errorHandler, asyncHandler, ValidationError, AuthenticationError, AuthorizationError, NotFoundError } from './routes/errorHandler.js'
import { validationMiddleware, sanitizeString, validateEmail } from './routes/validation.js'
import { monitoringMiddleware, createMonitoringRoutes } from './routes/monitoring.js'
// Consolidated TCG API routes (Phase 7) — the canonical TCG API generation.
// The legacy per-TCG routes (/api/pokemon, /api/mtg, ...) were removed in favor
// of these /api/v2/* endpoints (task 2104).
import { createPokemonTCGConsolidatedRoutes } from './routes/pokemonTCGConsolidated.js'
import { createMTGTCGConsolidatedRoutes } from './routes/mtgTCGConsolidated.js'
import { createYuGiOhTCGConsolidatedRoutes } from './routes/yugiohTCGConsolidated.js'
import { createStarWarsLorcanaConsolidatedRoutes } from './routes/starWarsLorcanaConsolidated.js'
import { createTCGAggregationRoutes } from './routes/tcgAggregation.js'

// API utilities (Phase 7)
import CacheManager, { globalCache } from './routes/cacheManager.js'
import apiValidation from './routes/apiValidation.js'
import { initializeSecurityMiddleware } from './routes/apiSecurity.js'

// Create logger instance
const logger = createLogger('denick', {
  level: process.env.LOG_LEVEL || 'info',
  enableConsole: true,
  enableFile: process.env.NODE_ENV === 'production',
})

// Route modules
import authRoutes from './routes/auth.js'
import projectTrackerRoutes from './routes/projectTracker.js'
import analyticsRoutes from './routes/analytics.js'
import socialRoutes from './routes/social.js'
import sitesRoutes from './routes/sites.js'
import siteDocumentsRoutes from './routes/siteDocuments.js'
import activityRoutes, { logActivity } from './routes/activity.js'
import seoRoutes from './routes/seo.js'
import seoResearchRoutes from './routes/seoResearch.js'
import databaseRoutes from './routes/databases.js'
import soccerBeaconRoutes from './routes/soccerBeacon.js'
import redditRoutes from './routes/reddit.js'
import contentManagementRoutes from './routes/contentManagement.js'
import learnHubRoutes from './routes/learnHub.js'
import releaseRoutes from './routes/release.js'
import cardsparkyMetricsRoutes from './routes/cardsparkyMetrics.js'
import cardVaultIndexMetricsRoutes from './routes/cardVaultIndexMetrics.js'
import coachEricMetricsRoutes from './routes/coachEricMetrics.js'
import { runNewsFetch } from './routes/newsRss.js'
import contentCalendarRoutes from './routes/contentCalendar.js'
import siteMonitoringRoutes from './routes/siteMonitoring.js'
import sitemapRoutes from './routes/sitemap.js'
import crimeStatisticsRoutes from './routes/crimeStatistics.js'
import crimePredictionRoutes from './routes/crimePrediction.js'
import serialKillerPatternsRoutes from './routes/serialKillerPatterns.js'
import comparativeAnalysisRoutes from './routes/comparativeAnalysis.js'
import predictiveAnalyticsRoutes from './routes/predictiveAnalytics.js'
import resourceHubRoutes from './routes/resourceHub.js'
import crowdsourcedDataRoutes from './routes/crowdsourcedData.js'
import researchPapersRoutes from './routes/researchPapers.js'
import educationalRoutes from './routes/educational.js'
import apiIntegrationRoutes from './routes/apiIntegration.js'
import securityRoutes from './routes/security.js'
import ebayAIRoutes from './routes/ebayAI.js'
import ebayCompetitiveIntelligenceRoutes from './routes/ebayCompetitiveIntelligence.js'
import ebayAdvancedAnalyticsRoutes from './routes/ebayAdvancedAnalytics.js'
import { createTerminalOpsRoutes } from './routes/terminalOps.js'

// Load environment variables
// Try production path first, then fall back to local .env
const productionEnvPath = process.env.ENV_PATH || '.env'
dotenv.config({ path: productionEnvPath })
// If still no DB_NAMES, try default .env
if (!process.env.DB_NAMES) {
  dotenv.config()
}

// ── Rate limiters ─────────────────────────────────────────────────────────────
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many login attempts. Please try again in 15 minutes.' } })
const generalLimiter = rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please slow down.' } })

const app = express()

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(compression({ level: 6, threshold: 1024, filter: (req, res) => req.headers['x-no-compression'] ? false : compression.filter(req, res) }))
// Content Security Policy — enabled in report-only mode first so violations are
// surfaced (browser console / report-uri) without breaking the app. Once the
// reports are clean, flip reportOnly to false to enforce.
const CSP_CONNECT = ["'self'", ...(process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)]
app.use(helmet({
  contentSecurityPolicy: {
    reportOnly: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], // app uses inline styles (see task 2103)
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: CSP_CONNECT,
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      baseUri: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}))
app.use(requestLogger(logger))

// ── CORS Configuration ────────────────────────────────────────────────────────
// Allow specific origins from environment variable, with sensible defaults for development
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174').split(',').map(s => s.trim())
app.use(cors({ 
  origin: (origin, cb) => (!origin || ALLOWED_ORIGINS.includes(origin)) ? cb(null, true) : cb(null, false), 
  credentials: true 
}))
// Affiliate image uploads are base64 JSON; allow a larger body on just that path
// (parsed before the global 100kb parser, which then skips the already-read body).
app.use('/api/affiliates/upload', express.json({ limit: '8mb' }))
app.use('/api/learn/media', express.json({ limit: '8mb' }))
app.use(express.json())

// Cache headers
app.use((req, res, next) => {
  if (req.url.match(/\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$/)) {
    res.set('Cache-Control', 'public, max-age=31536000, immutable')
  } else if (req.url.endsWith('.html')) {
    res.set('Cache-Control', 'public, max-age=3600, must-revalidate')
  } else if (req.url.startsWith('/api')) {
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate')
    res.set('Pragma', 'no-cache')
    res.set('Expires', '0')
  }
  next()
})

// Rate limiting
app.use('/api', generalLimiter)
app.use('/api/auth/login', loginLimiter)

// ── New Middleware (Phase 1 Enhancements) ─────────────────────────────────────
// Monitoring middleware - tracks metrics and performance
app.use(monitoringMiddleware())

// Global auth guard (skip login, health, network-info, and sites endpoints).
// MUST run before the cache so a cached response is never served to an
// unauthenticated request, and so req.user is available for cache keying.
app.use('/api', (req, res, next) => {
  if (req.path === '/auth/login' && req.method === 'POST') return next()
  if (req.path === '/auth/logout' && req.method === 'POST') return next()
  if (req.path === '/health') return next()
  if (req.path === '/network-info') return next()
  if (req.path === '/sites') return next()
  if (req.path === '/sites/status') return next() // read-only liveness of public domains
  if (req.path === '/sites/ops-status') return next() // read-only local+prod status
  // Public, read-only site content (announcements/tips/news/affiliate) consumed
  // cross-origin by the sites (e.g. CardSparky). GET only.
  if (req.method === 'GET' && req.path.startsWith('/content/public/')) return next()
  // Public, read-only Learn Hub content consumed cross-origin by the sites' render
  // layers (same model as /content/public/). GET only.
  if (req.method === 'GET' && req.path.startsWith('/content/learn/')) return next()
  requireAuth(req, res, next)
})

// CSRF protection for cookie-authenticated state-changing requests.
// Login/logout are exempt (login mints the CSRF cookie; Bearer clients are
// exempt inside csrfProtection).
app.use('/api', (req, res, next) => {
  if (req.path === '/auth/login' || req.path === '/auth/logout') return next()
  csrfProtection(req, res, next)
})

// Caching middleware - caches GET requests (keyed by authenticated user)
app.use('/api', cacheMiddleware(60000)) // 60 second cache

// Request deduplication - prevents duplicate requests
app.use('/api', deduplicationMiddleware())

// ── Required environment validation ───────────────────────────────────────────
// Fail fast with an actionable message instead of an opaque crash (e.g. a bare
// "Cannot read properties of undefined" when DB_NAMES is missing).
const REQUIRED_ENV = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAMES', 'JWT_SECRET']
const missingEnv = REQUIRED_ENV.filter(k => !process.env[k])
if (missingEnv.length) {
  logger.error(`Missing required environment variables: ${missingEnv.join(', ')}. Set them in your .env file before starting.`)
  process.exit(1)
}

// ── Database pools ────────────────────────────────────────────────────────────
const pools = {}
const DB_LIST = process.env.DB_NAMES.split(',').map(s => s.trim()).filter(Boolean)

// Databases some route modules require even if they are omitted from DB_NAMES.
// (The schema exists on the server; it just was not listed.)
const EXTRA_DBS = ['tex7275_Content', 'tex7275_SoccerBeacon', 'tex7275_CardVaultIndex', 'tex7275_CoachEric']
for (const db of EXTRA_DBS) {
  if (!DB_LIST.includes(db)) DB_LIST.push(db)
}

// Per-DB pool sizing. Most of the ~29 databases are read rarely, so they get a
// small pool; the few hot databases that back the portal's core traffic get a
// larger one. Both are env-tunable, and the total stays within the MySQL
// server's max_connections budget.
const CONN_PER_DB = parseInt(process.env.DB_CONN_LIMIT) || 2
const HOT_CONN = parseInt(process.env.DB_CONN_LIMIT_HOT) || Math.max(CONN_PER_DB, 5)
const HOT_DBS = new Set(['tex7275_Auth', 'tex7275_ProjectTracker', 'tex7275_Content'])
const connLimitFor = db => (HOT_DBS.has(db) ? HOT_CONN : CONN_PER_DB)

DB_LIST.forEach(db => {
  pools[db] = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: db,
    charset: 'utf8mb4',
    connectionLimit: connLimitFor(db),
    waitForConnections: true,
    queueLimit: 20,
  })
})

const TOTAL_CONN_BUDGET = DB_LIST.reduce((sum, db) => sum + connLimitFor(db), 0)

// Backward-compatible aliases for legacy/incorrect pool keys still referenced by
// some route modules, so they resolve to the correct, configured pool.
const POOL_ALIASES = { 'tex7275_MTG': 'tex7275_Magic', 'PitchPassport': 'tex7275_SoccerBeacon' }
for (const [alias, target] of Object.entries(POOL_ALIASES)) {
  if (!pools[alias] && pools[target]) pools[alias] = pools[target]
}

// Warn (don't crash) if a known-referenced pool key is still unresolved.
const EXPECTED_POOL_KEYS = ['tex7275_Auth', 'tex7275_ProjectTracker', 'tex7275_Content', 'tex7275_Magic', 'tex7275_Pokemon', 'tex7275_Yugioh']
const unresolved = EXPECTED_POOL_KEYS.filter(k => !pools[k])
if (unresolved.length) {
  logger.warn(`Pools not configured for referenced databases: ${unresolved.join(', ')}. Related endpoints may be unavailable.`)
}

// ── Routes ────────────────────────────────────────────────────────────────────

// Network info — no auth, returns the machine's LAN IP for QR code sharing
app.get('/api/network-info', (_req, res) => {
  const nets = networkInterfaces()
  let lanIp = null
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        lanIp = net.address
        break
      }
    }
    if (lanIp) break
  }
  res.json({ ip: lanIp || 'localhost', hostname: osHostname() })
})

app.use('/api', authRoutes(pools))
app.use('/api', projectTrackerRoutes(pools))
app.use('/api', analyticsRoutes(pools))
app.use('/api', socialRoutes(pools))
app.use('/api', sitesRoutes(pools))
app.use('/api', siteDocumentsRoutes(pools))
app.use('/api', activityRoutes(pools))
app.use('/api', databaseRoutes(pools))
app.use('/api', soccerBeaconRoutes(pools))
app.use('/api', redditRoutes(pools))
app.use('/api', contentManagementRoutes(pools))
app.use('/api', learnHubRoutes(pools))
app.use('/api', releaseRoutes(pools))
app.use('/api', cardsparkyMetricsRoutes(pools))
app.use('/api', cardVaultIndexMetricsRoutes(pools))
app.use('/api', coachEricMetricsRoutes(pools))
app.use('/api/content-calendar', contentCalendarRoutes)
app.use('/api/monitoring', siteMonitoringRoutes(pools))
app.use('/api', crimeStatisticsRoutes(pools))
app.use('/api', crimePredictionRoutes(pools))
app.use('/api', serialKillerPatternsRoutes(pools))
app.use('/api', comparativeAnalysisRoutes(pools))
app.use('/api', predictiveAnalyticsRoutes(pools))
app.use('/api', resourceHubRoutes(pools))
app.use('/api', crowdsourcedDataRoutes(pools))
app.use('/api/research', researchPapersRoutes)
app.use('/api/education', educationalRoutes)
app.use('/api/integrations', apiIntegrationRoutes)
app.use('/api/security', securityRoutes)
app.use('/api', ebayAIRoutes(pools))
app.use('/api', ebayCompetitiveIntelligenceRoutes(pools))
app.use('/api', ebayAdvancedAnalyticsRoutes(pools))
app.use('/api', seoResearchRoutes(pools))

// ── Terminal Operations Routes (Tasks 739-748) ───────────────────────────────
app.use('/api', createTerminalOpsRoutes(pools))

// ── Monitoring Routes (Phase 1 Enhancement - Task 1665) ──────────────────────
app.use('/api/monitoring', createMonitoringRoutes())

// ── Consolidated TCG APIs (Phase 7 - Tasks 1699-1708) ──────────────────────────
// Canonical TCG API generation. The legacy per-TCG routes (/api/pokemon,
// /api/mtg, /api/yugioh, /api/starwars, /api/lorcana, /api/content) were removed
// in favor of these unified /api/v2/* endpoints (task 2104).
app.use('/api/v2/pokemon', createPokemonTCGConsolidatedRoutes())
app.use('/api/v2/mtg', createMTGTCGConsolidatedRoutes())
app.use('/api/v2/yugioh', createYuGiOhTCGConsolidatedRoutes())
app.use('/api/v2/starwars', createStarWarsLorcanaConsolidatedRoutes())
app.use('/api/v2/lorcana', createStarWarsLorcanaConsolidatedRoutes())
app.use('/api/v2/tcg', createTCGAggregationRoutes())

app.use('/', sitemapRoutes(pools))
app.use('/', seoRoutes())

// Public liveness check — no auth, minimal payload (no DB names / pool internals)
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptime: Math.floor(process.uptime()) })
})

// Detailed pool health — admin only (exposes DB names and pool internals)
app.get('/api/health/detailed', requireAdmin, (_req, res) => {
  const status = DB_LIST.map(db => {
    const p = pools[db]?.pool || pools[db]
    return {
      db,
      active: p._allConnections?.length ?? 0,
      idle: p._freeConnections?.length ?? 0,
      queued: p._connectionQueue?.length ?? 0,
      limit: connLimitFor(db),
    }
  })
  const totalActive = status.reduce((s, d) => s + d.active, 0)
  res.json({ ok: true, totalActive, totalLimit: TOTAL_CONN_BUDGET, pools: status })
})

// ── SPA fallback (production) ─────────────────────────────────────────────────
const __dirname = dirname(fileURLToPath(import.meta.url))
// Persisted user uploads (affiliate images, etc.) served with long cache + CORS
// so sites like CardSparky can embed them cross-origin.
app.use('/uploads', (req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next() },
  express.static(join(__dirname, 'uploads'), { maxAge: '365d', immutable: true }))

const distPath = join(__dirname, 'dist')
app.use(express.static(distPath))
app.get('*', (_req, res, next) => {
  if (_req.path.startsWith('/api')) return next()
  res.sendFile(join(distPath, 'index.html'), err => { if (err) next() })
})

// ── Global error handler ──────────────────────────────────────────────────────
// Single app-level handler (production-safe redaction lives in errorHandler).
app.use(errorLogger(logger))
app.use(errorHandler)

// ── Server startup ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001
app.listen(PORT, '0.0.0.0', () => {
  logger.info(`Denick server running on port ${PORT}`)
  logger.info(`${DB_LIST.length} databases, ${HOT_DBS.size} hot (${HOT_CONN} conns) + ${DB_LIST.length - HOT_DBS.size} standard (${CONN_PER_DB} conns) = ${TOTAL_CONN_BUDGET} max connections`)
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`)

  // Optional scheduled manufacturer-news RSS fetch into the pending review queue.
  // Off by default; enable with NEWS_RSS_AUTOFETCH=true (interval hours configurable).
  if (process.env.NEWS_RSS_AUTOFETCH === 'true') {
    const hrs = Math.max(1, parseInt(process.env.NEWS_RSS_INTERVAL_HOURS || '6', 10))
    const tick = () => runNewsFetch(pools)
      .then(s => logger.info(`News RSS fetch: ${s.inserted} new, ${s.skipped} skipped, ${s.feeds} feeds`))
      .catch(e => logger.error(`News RSS fetch failed: ${e.message}`))
    setInterval(tick, hrs * 3600 * 1000)
    setTimeout(tick, 30000) // first run shortly after boot
    logger.info(`News RSS auto-fetch enabled (every ${hrs}h)`)
  }
})
