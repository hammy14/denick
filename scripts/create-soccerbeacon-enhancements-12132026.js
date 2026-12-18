#!/usr/bin/env node
/**
 * Create project "SoccerBeacon Enhancements 12132026" (Site: SoccerBeacon / id 4)
 * via the Project Tracker REST API. Run from the denick repo root so dotenv
 * loads JWT_SECRET from denick/.env.
 *
 *   node scripts/create-soccerbeacon-enhancements-12132026.js
 */
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const PROJECT = {
  name: 'SoccerBeacon Enhancements 12132026',
  description: 'Full codebase review of SoccerBeacon (Next.js frontend + Express/MySQL backend) with bug fixes, security hardening, data population, and enhancements. Moves SoccerBeacon onto its own dedicated database (tex7275_SoccerBeacon) separate from CardSparky\'s tex7275_Soccer card-category DB. Phases: 1 Foundation/blocking, 2 Data population, 3 Bugs & correctness, 4 Enhancements & polish.',
  status: 'Active',
  site_id: 4
}

const TASKS = [
  // ── Phase 1: Foundation / Blocking ──────────────────────────────────────────
  {
    title: 'Provision dedicated tex7275_SoccerBeacon database',
    description: 'Create a dedicated database for SoccerBeacon so its football data no longer collides with CardSparky\'s tex7275_Soccer card-category DB. (Source: your ask.)',
    type: 'Change Request', priority: 'Critical', shirt_size: 'S', phase: 1, est_hours: 3,
    plan: '1. In GoDaddy cPanel, confirm tex7275_SoccerBeacon database exists (created by Eric).\n2. Confirm a DB user (reuse tex7275_TexSparky or a dedicated user) has ALL PRIVILEGES on it.\n3. Confirm the current dev IP is in Remote MySQL access hosts.\n4. Test a raw connection from the repo: node -e connect using mysql2 to tex7275_SoccerBeacon and SELECT 1.\n5. Document the DB name, user, and host in backend/.env.example.\n6. Record the grant/user decision in the project notes.'
  },
  {
    title: 'Fix database configuration — point pools at SoccerBeacon + Auth',
    description: 'backend/config/database.js main pool used DB_NAME=tex7275_PitchPassport (wrong site) and the auth pool was hardcoded to a DB literally named "Auth" instead of tex7275_Auth. Point the data pool at tex7275_SoccerBeacon and the auth pool at tex7275_Auth. (Source: system issue found in review.)',
    type: 'Bug', priority: 'Critical', shirt_size: 'S', phase: 1, est_hours: 3,
    plan: '1. Set DB_NAME=tex7275_SoccerBeacon in backend/.env and .env.development; update .env.example.\n2. In config/database.js, make the auth pool read a configurable AUTH_DB_NAME (default tex7275_Auth) instead of the hardcoded "Auth".\n3. Remove the misleading soccer_site / localhost defaults so a misconfig fails loudly rather than silently.\n4. Restart the backend and confirm "MySQL Database Connected Successfully" with no access-denied error.\n5. Hit /api/leagues and /api/auth to confirm both pools resolve.\n6. Grep the codebase for any other hardcoded DB name references and fix them.'
  },
  {
    title: 'Restore and verify remote MySQL access',
    description: 'Backend could not connect: Access denied for user tex7275_TexSparky@74.73.66.199. Confirm the IP whitelist and credentials now work end to end. (Source: system issue found in review.)',
    type: 'Bug', priority: 'Critical', shirt_size: 'S', phase: 1, est_hours: 2,
    plan: '1. Confirm the dev public IP is listed in cPanel Remote MySQL access hosts.\n2. Verify DB_PASSWORD in backend/.env matches the cPanel user password.\n3. Run a connection smoke test against tex7275_SoccerBeacon and tex7275_Auth.\n4. If auth still fails after whitelisting, reset the DB user password in cPanel and update .env.\n5. Document the production server IP that must also be whitelisted for deploy.\n6. Add a short troubleshooting note to the backend README.'
  },
  {
    title: 'Verify and migrate any SoccerBeacon tables already in tex7275_Soccer',
    description: 'Check whether any SoccerBeacon tables were ever created in the shared tex7275_Soccer DB; if so, move them to tex7275_SoccerBeacon. Most likely none exist (backend never connected), making this a quick verification. (Source: your ask.)',
    type: 'Change Request', priority: 'Medium', shirt_size: 'S', phase: 1, est_hours: 3,
    plan: '1. List tables in tex7275_Soccer and compare against the SoccerBeacon table set (leagues, teams, players, matches, standings, etc.).\n2. If no SoccerBeacon tables exist, record "fresh create, nothing to migrate" and close.\n3. If any exist with data, mysqldump just those tables.\n4. Import the dump into tex7275_SoccerBeacon and verify row counts.\n5. Confirm the app reads correctly from the new DB, then drop the stray tables from tex7275_Soccer.\n6. Note the outcome in the project log.'
  },
  {
    title: 'Fix connection-pool leak across controllers',
    description: 'Controllers call pool.getConnection() then connection.release() with no try/finally; any query error skips release and slowly exhausts the 10-connection pool. Pattern repeats across all 11 controllers. (Source: system issue found in review.)',
    type: 'Bug', priority: 'High', shirt_size: 'M', phase: 1, est_hours: 6,
    plan: '1. Inventory every getConnection()/release() pair across controllers.\n2. Replace single-query handlers with direct pool.query() (no manual connection) where no transaction is needed.\n3. For multi-statement/transaction handlers, wrap in try/finally so release() always runs.\n4. Lower/confirm connectionLimit and add acquire timeout logging.\n5. Load-test an error path (e.g. invalid id) repeatedly and confirm the pool does not exhaust.\n6. Run node --check on all changed files and smoke-test each endpoint.'
  },
  {
    title: 'Require admin auth on football-data operations endpoints',
    description: 'server.js exposes /api/football-data/poll-live, /polling/:action, and /sync/:job with no auth, so anyone can trigger syncs and burn the football-data.org free-tier rate limit (10 req/min). (Source: system issue found in review.)',
    type: 'Bug', priority: 'High', shirt_size: 'S', phase: 1, est_hours: 3,
    plan: '1. Import verifyToken and isAdmin into server.js.\n2. Add both middlewares to poll-live, polling/:action, and sync/:job routes.\n3. Decide whether status/scheduler GET endpoints stay public (read-only) or also require auth; gate accordingly.\n4. Move these inline routes into a dedicated routes/footballData.js for clarity.\n5. Test unauthenticated calls return 401 and admin-token calls succeed.\n6. Confirm the scheduler still runs its own jobs independent of these manual triggers.'
  },
  {
    title: 'Fix dependency install (socket.io / socket.io-client)',
    description: 'socket.io (backend) and socket.io-client (frontend) are declared in package.json but were missing from node_modules, so a clean npm run dev crashed the API and 500d the homepage. (Source: system issue found in review.)',
    type: 'Bug', priority: 'High', shirt_size: 'S', phase: 1, est_hours: 2,
    plan: '1. Run npm ci in backend/ and frontend/ from a clean node_modules to reproduce.\n2. Confirm socket.io and socket.io-client resolve and lockfiles are committed.\n3. Fix the root install:all script so it reliably installs both workspaces.\n4. Document the install step (install:all) in the README.\n5. Add a short preflight check or note so missing deps fail clearly.\n6. Verify npm run dev boots backend :5002 and frontend :3000 with no module-not-found errors.'
  },

  // ── Phase 2: Data Population ─────────────────────────────────────────────────
  {
    title: 'Apply schema and task migrations to tex7275_SoccerBeacon',
    description: 'schema-fixed.sql creates only a subset of tables; the rest (fixtures, match_events, match_statistics, top_scorers, league_seasons, competition_participants, comments, newsletter_*, affiliate_*, analytics_*) come from database/migration-task-99*.sql. Apply schema plus all migrations to the new DB. (Source: your ask.)',
    type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 2, est_hours: 3,
    plan: '1. Point init-db.js at tex7275_SoccerBeacon and strip any CREATE DATABASE/USE lines.\n2. Run schema-fixed.sql against the new DB.\n3. Apply migration-task-990 through 994 in order.\n4. Verify every table the code references now exists (compare to the table inventory).\n5. Confirm foreign keys and indexes created without error.\n6. Snapshot the final schema into a single consolidated schema file for future setups.'
  },
  {
    title: 'Seed reference data (leagues, competitions, seasons, participants, articles)',
    description: 'Run the existing seed scripts (seed-leagues, seed-competitions, seed-competition-participants, seed-league-seasons, seed-articles) against the populated schema so the app has baseline reference data. (Source: your ask.)',
    type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2, est_hours: 5,
    plan: '1. Review each seed script for hardcoded DB names/IDs and point them at tex7275_SoccerBeacon.\n2. Run seed-leagues then seed-competitions (respecting FK order).\n3. Run seed-competition-participants and seed-league-seasons.\n4. Run seed-articles for starter content.\n5. Verify row counts and spot-check joins (competition -> participants -> teams).\n6. Make the seeds idempotent (INSERT ... ON DUPLICATE KEY) so re-runs are safe.'
  },
  {
    title: 'Backfill live data from football-data.org sync services',
    description: 'Use the existing sync services (syncTeams, syncStandings, syncFixtures, syncScorers, syncMatchEvents, syncPlayers) to populate real competition, team, standings, fixtures, and scorer data for the free-tier competitions. (Source: your ask.)',
    type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2, est_hours: 6,
    plan: '1. Confirm FOOTBALL_DATA_API_KEY is valid and getRateLimitStatus is healthy.\n2. Pick the free-tier competitions to seed (PL, PD, SA, BL1, FL1).\n3. Run syncTeams then syncStandings for each, respecting the 10 req/min limiter.\n4. Run syncFixtures and syncScorers; then syncPlayers/syncMatchEvents for key teams.\n5. Verify populated rows and that the frontend fixtures/standings/leaderboards pages render real data.\n6. Confirm the scheduler will keep this data fresh on its existing cron cadence.'
  },

  // ── Phase 3: Bugs & Correctness ──────────────────────────────────────────────
  {
    title: 'Resolve npm audit critical and high vulnerabilities',
    description: 'npm audit reports 2 critical and 9 high vulnerabilities across backend/frontend dependencies. Triage and remediate without breaking the app. (Source: system issue found in review.)',
    type: 'Bug', priority: 'Medium', shirt_size: 'M', phase: 3, est_hours: 5,
    plan: '1. Run npm audit in backend/ and frontend/ and capture the full report.\n2. Separate transitive from direct advisories; identify safe semver bumps.\n3. Apply npm audit fix where non-breaking; manually bump direct deps (e.g. multer) where needed.\n4. For breaking fixes, test the affected feature (uploads, rate limiting) after upgrade.\n5. Re-run audit and confirm criticals/highs are cleared or documented as accepted risk.\n6. Commit updated lockfiles and smoke-test both apps.'
  },
  {
    title: 'Wire validation middleware into write routes (or remove if unused)',
    description: 'middleware/validation.js is fully implemented (validateLeague, validateTeam, validatePlayer, validateMatch, validateArticle, validatePagination) but imported by zero routes; controllers do thinner inline checks instead. Wire it in or remove the dead code. (Source: recommendation.)',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3, est_hours: 5,
    plan: '1. Map each validator to its matching POST/PUT route.\n2. Add the validators to leagues, teams, players, matches, and articles write routes.\n3. Add validatePagination to list endpoints that accept limit/offset/page.\n4. Ensure ValidationError is rendered consistently by errorHandler (400 + details).\n5. Remove now-redundant inline checks in controllers to avoid double validation.\n6. Test valid and invalid payloads for each route and confirm error shape.'
  },
  {
    title: 'Fix Express 404 / error-handler ordering',
    description: 'In server.js the errorHandler is registered before the 404 catch-all. Reorder so routes -> 404 handler -> errorHandler (last), the idiomatic Express order. (Source: recommendation.)',
    type: 'Bug', priority: 'Low', shirt_size: 'XS', phase: 3, est_hours: 1,
    plan: '1. Move the 404 handler to directly after the last route mount.\n2. Move app.use(errorHandler) to be the final middleware.\n3. Confirm unknown routes return the JSON 404 shape.\n4. Confirm thrown errors still reach errorHandler with correct status.\n5. Smoke-test a known route, an unknown route, and a forced error.'
  },
  {
    title: 'Standardize frontend API base env var',
    description: 'lib/api.ts reads NEXT_PUBLIC_API_URL while the last commit standardized on NEXT_PUBLIC_API_BASE. Pick one name and use it everywhere to avoid config drift. (Source: recommendation.)',
    type: 'Enhancement', priority: 'Low', shirt_size: 'XS', phase: 3, est_hours: 1,
    plan: '1. Grep the frontend for NEXT_PUBLIC_API_URL and NEXT_PUBLIC_API_BASE usages.\n2. Choose the canonical name and update lib/api.ts and all callers.\n3. Update .env.local, .env.development, .env.production and their .example files.\n4. Update frontend/vercel.json / deploy docs if they reference the old name.\n5. Restart next dev and confirm API calls resolve to :5002.'
  },

  // ── Phase 4: Enhancements & Polish ───────────────────────────────────────────
  {
    title: 'Expand /api/health into a real readiness check',
    description: 'Current /api/health just returns {status:OK}. Make it report DB connectivity, football-data.org configuration/rate status, and scheduler state so deploy.sh and monitoring can verify a real-ready server. (Source: recommendation.)',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 4, est_hours: 3,
    plan: '1. Add a lightweight DB ping (SELECT 1) to both pools.\n2. Include footballDataApi.isConfigured() and getRateLimitStatus().\n3. Include scheduler.getSchedulerStatus() and websocket status.\n4. Return 200 only when DB is reachable; 503 otherwise, with a per-check breakdown.\n5. Keep it unauthenticated but cheap and rate-limit-exempt.\n6. Point deploy.sh verify step at the richer check.'
  },
  {
    title: 'Add caching / ISR and cache headers to public pages',
    description: 'Public Next.js pages (fixtures, standings, leaderboards, teams, competitions) are good ISR candidates. Add revalidation and cache headers to cut backend load and improve TTFB. (Source: recommendation.)',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 4, est_hours: 6,
    plan: '1. Identify public, cacheable routes vs. user-specific ones.\n2. Add Next.js revalidate (ISR) to the cacheable server components/fetches.\n3. Set sensible Cache-Control for API responses behind them (short TTL for live data).\n4. Ensure live-score/websocket paths bypass caching.\n5. Measure TTFB before/after on key pages.\n6. Document the cache strategy and TTLs.'
  },
  {
    title: 'SEO pass: verify sitemap and structured data from live data',
    description: 'lib/seo.ts and lib/structured-data.ts plus routes/sitemap.js exist. Once real data is populated, confirm the sitemap enumerates live entities and structured data (JSON-LD) renders correctly. (Source: recommendation.)',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 4, est_hours: 5,
    plan: '1. Confirm routes/sitemap.js pulls live leagues/teams/competitions/articles after data population.\n2. Validate sitemap.xml output and submit-readiness.\n3. Verify JSON-LD structured data on article, team, and match pages via a validator.\n4. Check canonical URLs, titles, and meta descriptions across templates.\n5. Add any missing entity types to the sitemap.\n6. Spot-check with Lighthouse SEO and fix flagged issues.'
  }
]

const MODEL = 'Claude Opus 4.8'
const ASSIGNEE = 'Eric'

async function main() {
  let projectId
  if (process.env.PROJECT_ID) {
    projectId = parseInt(process.env.PROJECT_ID, 10)
    console.log(`Reusing existing project ${projectId}: ${PROJECT.name}`)
  } else {
    ;({ id: projectId } = await api('/pt/projects', PROJECT))
    console.log(`Created project ${projectId}: ${PROJECT.name}`)
  }

  let count = 0
  for (const task of TASKS) {
    await api('/pt/tasks', {
      ...task,
      project_id: projectId,
      status: 'Backlog',
      assignee: ASSIGNEE,
      model: MODEL
    })
    count++
    console.log(`  [${count}/${TASKS.length}] P${task.phase} ${task.title}`)
  }
  console.log(`Done — project ${projectId} created with ${count} tasks`)
}

main().catch((err) => { console.error('Error:', err.message); process.exit(1) })
