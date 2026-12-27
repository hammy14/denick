#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from any workspace; signing with another site's secret 401s.
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const MODEL = 'Claude Opus 4.8'

const PROJECT = {
  name: 'CaseCipher Cold-Case Data Pipeline Repair & Hardening 12232026',
  description:
    'Make the cold-case data pipeline actually function and harden the site. Project #80 (CaseCipher Deliverable Implementation) marked a full set of data-ingestion tasks Done (#1951-1963), but production cold_cases is empty (0 rows) — the importers were written but never populate data. This project audits/repairs the existing importers (NOT rebuilds them), restricts ingestion to public/federal/open-API sources (dropping copyrighted scrape-only sources Charley Project, Doe Network, Crime Solvers Central to link-out + attribution only), wires the orphaned dedup engine and admin import UI, surfaces the data in the UI, and fixes system issues found in review (security middleware not wired, public tips endpoint, prod/dev DB sharing, dependency + service-worker caching issues). Source pills: [System] system issue, [Ask] your ask, [Rec] recommendation.',
  status: 'Active',
  site_id: 2
}

const TASKS = [
  // ── Phase 1: Diagnose & fix the pipeline ──────────────────────────────────
  {
    title: 'Diagnose why cold-case importers load 0 production rows',
    description: '[System] System issue. Importers #1951-1962 were marked Done in Project #80 but production cold_cases is empty (total:0). Find the break (wrong/dead endpoints, auth, schema mismatch, never-run, silent catch) and get at least one source loading end-to-end as a baseline.',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'L',
    assignee: 'Eric', phase: 1, est_hours: 14, model: MODEL,
    plan: '1. Run each server/scripts/import-*.js locally against the DB and capture errors/row counts.\n2. For each, verify the target endpoint/feed still resolves and returns the expected shape (NamUs, FBI CDE, ViCAP, MAP, NIBRS).\n3. Check the cold_cases/case_persons INSERTs against the current schema (ENUMs, NOT NULL, external_id/source_id).\n4. Confirm data_sources rows exist (create-cold-cases-tables.js) so source_id lookups succeed.\n5. Fix the first working source (likely FBI CDE or MAP) and load a verified baseline batch into prod.\n6. Document per-importer status (works / broken / blocked) to scope the per-category repair tasks.'
  },
  {
    title: 'Wire security middleware (helmet + headers) into the Express app',
    description: '[System] System issue. server/middleware/security.js (helmet, security headers, rate limiter) exists but is never imported in server/index.js — security headers are not applied in production.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL,
    plan: '1. Review server/middleware/security.js exports (helmet config, header setter, rate limiter).\n2. Import and apply it early in server/index.js before routes.\n3. Reconcile with the existing inline express-rate-limit so limits are not double-applied.\n4. Verify response headers (CSP, X-Frame-Options, HSTS, nosniff) on prod via curl -I.\n5. Confirm Swagger UI and the SPA still load with the CSP in place; adjust directives if needed.\n6. Deploy and re-check headers on https://casecipher.com.'
  },
  {
    title: 'Lock down GET /api/tips so submitted tips are not publicly exposed',
    description: '[System] System issue. server/routes/tips.js POST / is rate-limited (good), but GET / (line ~101) has no auth — crime tips can contain PII and should not be world-readable.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Confirm what GET /api/tips returns and whether anything in the frontend consumes it.\n2. Add requireAuth/admin authorization to the GET (and any list/detail tip endpoints).\n3. Ensure the public POST still works for anonymous submissions with rate limiting.\n4. Add a server test asserting GET /api/tips returns 401/403 unauthenticated.\n5. Grep for other unauthenticated endpoints exposing user-submitted data and note follow-ups.\n6. Deploy and verify unauthenticated GET is rejected in prod.'
  },
  {
    title: 'Build import orchestrator + scheduler with per-source logging',
    description: '[Rec] Recommendation. Imports are manual one-off scripts with no automation or visibility. Add an orchestrator that runs each enabled source on a schedule and records success/failure + row counts.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL, impact: 4, effort: 3,
    plan: '1. Define a common importer interface (run(), returns {inserted, updated, skipped, errors}).\n2. Refactor existing import-*.js to export that interface.\n3. Build an orchestrator that iterates enabled data_sources and invokes each importer.\n4. Record each run in an import_runs log table (source, started/finished, counts, error).\n5. Add a cron entry (account crontab, like the deploy pm2 pattern) to run on each source\'s cadence.\n6. Expose last-run status per source for the admin UI task.'
  },

  // ── Phase 2: Repair per category (restricted sources) ─────────────────────
  {
    title: 'Repair Homicide ingestion (Murder Accountability + FBI CDE/NIBRS + data.gov)',
    description: '[Ask] Your ask (reframed to repair per Q1; restricted to open/public sources per Q4). Get homicide cold cases loading as case_type=\'homicide\'. Audit/repair import-murder-accountability.js, import-fbi-cde.js, import-nibrs-datagov.js.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 2, est_hours: 12, model: MODEL,
    plan: '1. Validate the Murder Accountability Project CSV/API endpoint and licensing (open) and map fields to cold_cases.\n2. Repair import-murder-accountability.js to insert homicide rows with external_id dedupe.\n3. Validate the FBI Crime Data Explorer + NIBRS data.gov endpoints and repair those importers.\n4. Normalize case_type=\'homicide\', state, date_occurred, agency across sources.\n5. Run a bounded load and verify counts in prod cold_cases.\n6. Add source attribution and record the run in import_runs.'
  },
  {
    title: 'Repair Missing Person ingestion (NamUs + FBI ViCAP)',
    description: '[Ask] Your ask (reframed to repair; restricted per Q4 — Charley Project excluded for licensing). Load case_type=\'missing_person\' from NamUs Missing Persons and FBI ViCAP public feeds. Repair import-namus.js and import-fbi-vicap.js.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 9, model: MODEL,
    plan: '1. Verify the NamUs MissingPersons API path and response shape; fix the request in import-namus.js.\n2. Verify the FBI ViCAP RSS/Atom feed URLs and parsing in import-fbi-vicap.js.\n3. Map to cold_cases (case_type=missing_person) + case_persons (person_type=missing).\n4. De-duplicate on external_id/source_id.\n5. Run a bounded load and verify rows + persons in prod.\n6. Record run status; confirm Charley Project is excluded from ingestion.'
  },
  {
    title: 'Repair Unidentified Remains ingestion (NamUs Unidentified)',
    description: '[Ask] Your ask (reframed to repair; restricted per Q4 — Doe Network excluded for licensing). Load case_type=\'unidentified_remains\' from NamUs Unidentified Persons. Repair the UP path in import-namus.js.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL,
    plan: '1. Verify the NamUs UnidentifiedPersons API path and fields.\n2. Repair the UP branch of import-namus.js to insert unidentified_remains rows.\n3. Map physical-description fields into case_persons/metadata where available.\n4. De-duplicate on external_id.\n5. Run a bounded load and verify prod counts.\n6. Record run status; confirm Doe Network is excluded from ingestion.'
  },
  {
    title: 'Add Kidnapping ingestion from FBI public data (small scope)',
    description: '[Ask] Your ask (kept small per Q5; restricted to public sources per Q4). Populate case_type=\'kidnapping\' from FBI public endangered/kidnapping listings. No open bulk dataset exists, so scope is intentionally small.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 2, est_hours: 4, model: MODEL,
    plan: '1. Identify FBI public kidnapping/missing (endangered) listings available without a license agreement.\n2. Build a small importer mapping to cold_cases (case_type=kidnapping).\n3. De-duplicate on external_id and link case_persons.\n4. Run a bounded load and verify prod rows.\n5. Document that NCMEC is excluded unless a data agreement is signed.\n6. Record run status in import_runs.'
  },
  {
    title: 'Convert restricted scrape sources to link-out + attribution only',
    description: '[Rec] Recommendation (from Q4 restrict). Charley Project, Doe Network, and Crime Solvers Central are copyrighted/scrape-only. Do not ingest their content; instead link out with attribution and disable their importers.',
    type: 'Change Request', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 2, est_hours: 4, model: MODEL, impact: 3, effort: 2,
    plan: '1. Disable/flag import-charley-project.js, import-doe-network.js, import-crime-solvers-central.js (mark data_sources inactive).\n2. Remove any previously ingested content from those sources if present.\n3. Add an outbound "search this case on <source>" link + attribution in the UI instead.\n4. Document the licensing rationale in DATA_SOURCES_DOCUMENTATION.md.\n5. Ensure robots/ToS compliance for any remaining metadata linking.\n6. Verify no restricted content is served by the API.'
  },
  {
    title: 'Verify the deduplication engine runs in the import flow',
    description: '[Rec] Recommendation. server/utils/deduplication.js and the case_duplicates table exist (#1962) but are not referenced outside the import scripts — the dedup step appears orphaned.',
    type: 'Bug', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Trace whether deduplication.js is invoked during any import path.\n2. Wire it into the orchestrator so cross-source matches populate case_duplicates.\n3. Define the match rules (name+date+location fuzzy, external_id exact).\n4. Add an admin review state for pending duplicates.\n5. Run across a multi-source load and confirm duplicates are flagged, not double-listed.\n6. Add a test around the matching logic with fixtures.'
  },

  // ── Phase 3: Surface & verify ─────────────────────────────────────────────
  {
    title: 'Verify imported cold cases render in the UI (list, map, filters)',
    description: '[Ask] Your ask (verification). Once data loads, confirm ColdCasesPage, the map pins, and filters by case_type/state/decade all display real rows end-to-end.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 8, model: MODEL,
    plan: '1. Load a representative multi-category batch into a test/prod dataset.\n2. Verify ColdCasesPage list + pagination against /api/cold-cases.\n3. Verify map pins and clustering render for geocoded cases.\n4. Verify filters (case_type, state, decade) query correctly.\n5. Fix any field/shape mismatches between API and UI.\n6. Confirm case detail pages render persons/timeline.'
  },
  {
    title: 'Wire AdminImportTool to real import endpoints with per-source status',
    description: '[Rec] Recommendation. src/components/AdminImportTool.jsx exists but is not connected to real import endpoints. Give admins a way to trigger/monitor imports per source.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 7, model: MODEL, impact: 3, effort: 3,
    plan: '1. Add authenticated admin endpoints to trigger an importer and read import_runs status.\n2. Connect AdminImportTool to those endpoints (trigger, last-run, counts, errors).\n3. Show enabled/disabled state per data_source (reflecting restricted sources).\n4. Add confirm + rate-guard so imports cannot be spammed.\n5. Surface the dedup review queue link.\n6. Test the admin flow end-to-end behind auth.'
  },
  {
    title: 'Add automated tests for the import → transform → dedup pipeline',
    description: '[Rec] Recommendation. No tests cover the importers/transform/dedup. Add fixture-based tests so repaired importers do not silently regress to 0 rows again.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Capture small recorded fixtures per source (sample API/feed payloads).\n2. Unit-test each importer\'s transform (payload -> cold_cases row) against fixtures.\n3. Test dedup matching with near-duplicate fixtures.\n4. Add an integration test that runs the orchestrator against a temp DB and asserts row counts > 0.\n5. Wire tests into the jest config and CI/pre-deploy.\n6. Document how to refresh fixtures when a source changes.'
  },

  // ── Phase 4: Hardening ────────────────────────────────────────────────────
  {
    title: 'Split production onto a dedicated database (isolate from dev)',
    description: '[Rec] Recommendation. Production currently uses the same GoDaddy MySQL the dev app points at — no isolation. Provision a dedicated prod DB and migrate.',
    type: 'Chore', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 4, est_hours: 4, model: MODEL, impact: 4, effort: 2,
    plan: '1. Create a dedicated prod MySQL database + user in cPanel.\n2. Export current schema + data and import into the prod DB.\n3. Update the server .env (DB_NAME/DB_USER) on the VPS only.\n4. Point dev .env at a separate dev DB.\n5. Verify /api/health and data endpoints against the new prod DB.\n6. Document the split and backup cadence.'
  },
  {
    title: 'Resolve react-leaflet-cluster peer dependency conflict',
    description: '[Rec] Recommendation. react-leaflet-cluster wants @react-leaflet/core v3 while react-leaflet 4.x pulls v2, forcing --legacy-peer-deps on every install (local + server). Remove the conflict.',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 4, est_hours: 3, model: MODEL, impact: 2, effort: 2,
    plan: '1. Check for a react-leaflet-cluster version compatible with react-leaflet 4 / core v2, or vice-versa.\n2. If none, evaluate replacing the cluster plugin or upgrading react-leaflet.\n3. Update package.json and reinstall without --legacy-peer-deps.\n4. Verify the map clustering still works on MapPage.\n5. Update deploy.sh to drop the --legacy-peer-deps flag once clean.\n6. Confirm a clean install on the VPS.'
  },
  {
    title: 'Add stale-while-revalidate caching for fixed-URL assets in the service worker',
    description: '[Rec] Recommendation. sw.js serves fixed-URL assets (e.g. /logo.svg) cache-first, so the old logo stayed stale after a deploy until the cache version was bumped. Use stale-while-revalidate for these.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 4, est_hours: 3, model: MODEL, impact: 2, effort: 2,
    plan: '1. Identify fixed-URL precached assets (logo.svg, manifest, icons).\n2. Change their strategy from cache-first to stale-while-revalidate (serve cache, refresh in background).\n3. Keep hashed /assets/* immutable cache-first (they are content-addressed).\n4. Confirm navigations stay network-first with offline fallback.\n5. Test that replacing logo.svg updates within one reload without a version bump.\n6. Deploy and verify update behavior.'
  }
]

function assertTasks(tasks) {
  tasks.forEach((t, i) => {
    const missing = []
    if (!t.assignee || !String(t.assignee).trim()) missing.push('assignee')
    if (!t.model || !String(t.model).trim()) missing.push('model')
    if (t.est_hours == null || t.est_hours === '') missing.push('est_hours')
    if (missing.length) throw new Error(`Task #${i + 1} "${t.title}" is missing: ${missing.join(', ')}`)
  })
}

async function main() {
  try {
    assertTasks(TASKS)
    const { id: projectId } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${projectId}: ${PROJECT.name}`)
    let count = 0
    for (const task of TASKS) {
      await api('/pt/tasks', { ...task, project_id: projectId })
      count++
      console.log(`  + [P${task.phase}] ${task.title}`)
    }
    console.log(`Done — project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
