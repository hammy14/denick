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
import { createPokemonTCGRoutes } from './routes/pokemonTCG.js'
import { createPokemonCollectionsRoutes } from './routes/pokemonCollections.js'
import { createPokemonPricingRoutes } from './routes/pokemonPricing.js'
import { createPokemonRarityRoutes } from './routes/pokemonRarity.js'
import { createPokemonAPIIntegrationRoutes } from './routes/pokemonAPIIntegration.js'
import { createPokemonCardSearchRoutes } from './routes/pokemonCardSearch.js'
import { createPokemonCollectionManagerRoutes } from './routes/pokemonCollectionManager.js'
import { createPokemonCardValuationRoutes } from './routes/pokemonCardValuation.js'
import { createPokemonCardComparisonRoutes } from './routes/pokemonCardComparison.js'
import { createPokemonCardGradingRoutes } from './routes/pokemonCardGrading.js'
import { createPokemonMarketplaceRoutes } from './routes/pokemonMarketplace.js'
import { createPokemonCardAuthenticationRoutes } from './routes/pokemonCardAuthentication.js'
import { createPokemonPortfolioTrackingRoutes } from './routes/pokemonPortfolioTracking.js'
import { createMTGTCGRoutes } from './routes/mtgTCG.js'
import { createMTGDatabaseRoutes } from './routes/mtgDatabase.js'
import { createMTGColorIdentityRoutes } from './routes/mtgColorIdentity.js'
import { createMTGDeckBuilderRoutes } from './routes/mtgDeckBuilder.js'
import { createMTGMetaAnalysisRoutes } from './routes/mtgMetaAnalysis.js'
import { createMTGPricingRoutes } from './routes/mtgPricing.js'
import { createYugiohTCGRoutes } from './routes/yugiohTCG.js'
import { createYugiohDatabaseRoutes } from './routes/yugiohDatabase.js'
import { createYugiohArchetypeRoutes } from './routes/yugiohArchetype.js'
import { createYugiohBanlistRoutes } from './routes/yugiohBanlist.js'
import { createYugiohDeckBuilderRoutes } from './routes/yugiohDeckBuilder.js'
import { createYugiohMetaAnalysisRoutes } from './routes/yugiohMetaAnalysis.js'
import { createYugiohPricingRoutes } from './routes/yugiohPricing.js'
import { createYugiohSetReviewsRoutes } from './routes/yugiohSetReviews.js'
import { createYugiohSEOContentRoutes } from './routes/yugiohSEOContent.js'
import { createStarWarsUnlimitedTCGRoutes } from './routes/starWarsUnlimitedTCG.js'
import { createStarWarsDeckBuilderRoutes } from './routes/starWarsDeckBuilder.js'
import { createDisneyLorcanaTCGRoutes } from './routes/disneyLorcanaTCG.js'
import { createLorcanaDeckBuilderRoutes } from './routes/lorcanaDecKBuilder.js'
import { createTCGContentGuidesRoutes } from './routes/tcgContentGuides.js'

// Consolidated TCG API routes (Phase 7)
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
import activityRoutes, { logActivity } from './routes/activity.js'
import seoRoutes from './routes/seo.js'
import seoResearchRoutes from './routes/seoResearch.js'
import databaseRoutes from './routes/databases.js'
import soccerBeaconRoutes from './routes/soccerBeacon.js'
import redditRoutes from './routes/reddit.js'
import contentManagementRoutes from './routes/contentManagement.js'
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
const EXTRA_DBS = ['tex7275_Content']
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
const POOL_ALIASES = { 'tex7275_MTG': 'tex7275_Magic' }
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
app.use('/api', activityRoutes(pools))
app.use('/api', databaseRoutes(pools))
app.use('/api', soccerBeaconRoutes(pools))
app.use('/api', redditRoutes(pools))
app.use('/api', contentManagementRoutes(pools))
app.use('/api/content-calendar', contentCalendarRoutes)
app.use('/api/monitoring', siteMonitoringRoutes)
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

// ── Pokémon TCG Routes (Phase 2 Enhancement - Tasks 1666-1675) ──────────────────
app.use('/api/pokemon', createPokemonTCGRoutes(pools))
app.use('/api/pokemon/collections', createPokemonCollectionsRoutes(pools))
app.use('/api/pokemon/pricing', createPokemonPricingRoutes(pools))
app.use('/api/pokemon/rarity', createPokemonRarityRoutes(pools))

// ── Pokémon TCG Advanced Features (Phase 5 Enhancement - Tasks 1709-1718) ──────────────────
app.use('/api/pokemon/api', createPokemonAPIIntegrationRoutes(pools))
app.use('/api/pokemon/search', createPokemonCardSearchRoutes(pools))
app.use('/api/pokemon/my-collections', createPokemonCollectionManagerRoutes(pools))
app.use('/api/pokemon/valuation', createPokemonCardValuationRoutes(pools))
app.use('/api/pokemon/comparison', createPokemonCardComparisonRoutes(pools))
app.use('/api/pokemon/grading', createPokemonCardGradingRoutes(pools))
app.use('/api/pokemon/marketplace', createPokemonMarketplaceRoutes(pools))
app.use('/api/pokemon/authentication', createPokemonCardAuthenticationRoutes(pools))
app.use('/api/pokemon/portfolio', createPokemonPortfolioTrackingRoutes(pools))

// ── Magic: The Gathering Routes (Phase 3 Enhancement - Tasks 1676-1685) ──────────────────
app.use('/api/mtg', createMTGTCGRoutes(pools))
app.use('/api/mtg/database', createMTGDatabaseRoutes(pools))
app.use('/api/mtg/colors', createMTGColorIdentityRoutes(pools))
app.use('/api/mtg/decks', createMTGDeckBuilderRoutes(pools))
app.use('/api/mtg/meta', createMTGMetaAnalysisRoutes(pools))
app.use('/api/mtg/pricing', createMTGPricingRoutes(pools))

// ── Yu-Gi-Oh! Routes (Phase 4 Enhancement - Tasks 1686-1693) ──────────────────
app.use('/api/yugioh', createYugiohTCGRoutes(pools))
app.use('/api/yugioh/database', createYugiohDatabaseRoutes(pools))
app.use('/api/yugioh/archetypes', createYugiohArchetypeRoutes(pools))
app.use('/api/yugioh/banlist', createYugiohBanlistRoutes(pools))
app.use('/api/yugioh/decks', createYugiohDeckBuilderRoutes(pools))
app.use('/api/yugioh/meta', createYugiohMetaAnalysisRoutes(pools))
app.use('/api/yugioh/pricing', createYugiohPricingRoutes(pools))
app.use('/api/yugioh/sets', createYugiohSetReviewsRoutes(pools))
app.use('/api/yugioh/seo', createYugiohSEOContentRoutes(pools))

// ── Star Wars: Unlimited & Disney Lorcana Routes (Phase 6 Enhancement - Tasks 1694-1698) ──────────────────
app.use('/api/starwars', createStarWarsUnlimitedTCGRoutes(pools))
app.use('/api/starwars/decks', createStarWarsDeckBuilderRoutes(pools))
app.use('/api/lorcana', createDisneyLorcanaTCGRoutes(pools))
app.use('/api/lorcana/decks', createLorcanaDeckBuilderRoutes(pools))
app.use('/api/content', createTCGContentGuidesRoutes(pools))

// ── Consolidated TCG APIs (Phase 7 - Tasks 1699-1708) ──────────────────────────
// These are optimized, unified endpoints for all TCG systems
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
})
