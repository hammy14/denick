#!/usr/bin/env node
/**
 * Project creation: Dark History America Enhancements 12182026
 * Site 6 (Dark History America). Created via Project Tracker REST API.
 * est_hours = human estimate; actual_hours intentionally omitted.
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
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const MODEL = 'Claude Opus 4.8'

const PROJECT = {
  name: 'Dark History America Enhancements 12182026',
  description:
    'Full-codebase enhancement pass for Dark History America (Express + MySQL backend on 5007, React 19 + Vite frontend on 5176). ' +
    'Fixes blocking bugs found in review (placeholder Mapbox token, hardcoded localhost API URLs, JWT user-id bug on the Achievements page, debug-placeholder homepage), ' +
    'migrates mapping from Mapbox to MapLibre GL (no token, no per-load billing, free dark basemap), ' +
    'populates empty tables (events, historical_figures, hauntings, site_aliases) with source-cited content, ' +
    'expands location coverage to all 50 states (text/URL data only — no BLOBs — ~5-10 MB total), ' +
    'and adds enhancements: color-system consolidation + WCAG contrast, consistent loading/error states, per-page SEO, auth guards, and vitest coverage.',
  status: 'Active',
  site_id: 6
}

const TASKS = [
  // ── Phase 1: Foundation / Blocking Bugs ──
  {
    title: 'Migrate MapViewer from Mapbox to MapLibre GL',
    description:
      'Replace mapbox-gl with maplibre-gl in MapViewer.jsx and remove the placeholder Mapbox token dependency. ' +
      'Wire a free dark basemap (OpenFreeMap keyless, or MapTiler/Stadia free tier via env var) and consume the existing ' +
      'viewport/clustering + optimized GeoJSON backend endpoints. Fixes the broken map (token ends in ".placeholder").',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Add maplibre-gl, remove mapbox-gl from package.json and imports.\n' +
      '2. Swap mapboxgl.Map/sources/layers to MapLibre equivalents in MapViewer.jsx; drop accessToken line.\n' +
      '3. Configure a dark basemap style (OpenFreeMap keyless default; optional MapTiler key via VITE_MAP_STYLE_URL).\n' +
      '4. Re-wire clustering to /api/maps/viewport and /api/maps/optimized-geojson.\n' +
      '5. Update MapViewer.css selectors (.mapboxgl-* -> .maplibregl-*).\n' +
      '6. Verify markers, popups, cluster expansion, and zoom behavior in dev.'
  },
  {
    title: 'Centralize frontend API base URL (remove hardcoded localhost)',
    description:
      'AchievementsPage, MonetizationPage, and UserDashboard hardcode http://localhost:5007, which breaks in production. ' +
      'Introduce a single API client that uses a relative /api base (works via Vite proxy in dev and same-origin in prod) ' +
      'with an optional VITE_API_URL override, and migrate all fetch calls to it.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Create src/lib/api.js exposing apiFetch(path, opts) with base = import.meta.env.VITE_API_URL || "".\n' +
      '2. Add a helper that attaches the Bearer token from localStorage when present.\n' +
      '3. Replace all hardcoded http://localhost:5007 calls with apiFetch.\n' +
      '4. Normalize remaining relative /api calls to the same client.\n' +
      '5. Document VITE_API_URL in .env.example.\n' +
      '6. Smoke-test each affected page against the running backend.'
  },
  {
    title: 'Fix AchievementsPage JWT user-id bug',
    description:
      'AchievementsPage calls /api/badges/:id and /api/streaks/:id with token.split(".")[0], which is the JWT header segment, ' +
      'not a user id. Resolve the real user id (decode the JWT payload or use a /me endpoint) and pass it correctly.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Add a decodeUserId helper (parse JWT payload safely) or reuse /api/user/me.\n' +
      '2. Replace token.split(".")[0] in the badges and streaks fetches with the real user id.\n' +
      '3. Guard against missing/expired token (redirect to login or hide section).\n' +
      '4. Confirm backend route param expectations match.\n' +
      '5. Verify badges and streak render for a logged-in test user.'
  },
  {
    title: 'Replace debug-placeholder homepage with real dashboard',
    description:
      'The "/" route (DashboardPage) renders JSON.stringify(event) as raw list items and depends on the empty events table, ' +
      'so the landing page shows "No events found". Build a proper landing dashboard (featured locations, states, recent ' +
      'hauntings, search entry) with real loading/empty states.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Design a landing layout: hero, featured locations, browse-by-state, recent sightings, search CTA.\n' +
      '2. Fetch from existing endpoints (locations, research/stats, map) via the central API client.\n' +
      '3. Render cards using theme CSS variables (no inline JSON dumps).\n' +
      '4. Add loading skeletons and a friendly empty state.\n' +
      '5. Keep events as a secondary section once data is seeded (Phase 2).\n' +
      '6. Verify responsive layout and dark/light themes.'
  },

  // ── Phase 2: Data Population ──
  {
    title: 'Seed historical events with cited sources',
    description:
      'Populate the empty events table with historical events (battles, disasters, notable incidents) tied to existing ' +
      'locations via location_id, each with a cited public source. Feeds the homepage and location/timeline views.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Build a scripts/seed-events.js following existing seed-script patterns.\n' +
      '2. Curate events per major location (date, type, casualties, significance, description).\n' +
      '3. Attach a cited source per event (site_sources with source_class).\n' +
      '4. Prefer official/archival sources (NPS, state historical societies) for facts.\n' +
      '5. Insert idempotently (skip if title+location exists).\n' +
      '6. Verify /api/events returns populated rows and the homepage renders them.'
  },
  {
    title: 'Seed historical_figures table',
    description:
      'Populate historical_figures (generals, notable civilians, figures tied to hauntings/events) with era, role, ' +
      'biography, dates, significance, and cited sources.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Build scripts/seed-figures.js.\n' +
      '2. Curate figures mapped to existing locations/events where relevant.\n' +
      '3. Populate era, role, biography, birth/death dates, significance.\n' +
      '4. Cite a public source per figure.\n' +
      '5. Insert idempotently by name.\n' +
      '6. Expose/verify via a figures endpoint or location join.'
  },
  {
    title: 'Seed location hauntings and site_aliases',
    description:
      'Populate the empty hauntings table (location-level paranormal reports) and site_aliases (alternate names like ' +
      'Sharpsburg/Antietam). Tag folklore as low confidence per the source/confidence design.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Build scripts/seed-hauntings-aliases.js.\n' +
      '2. For documented sites, add hauntings rows with type, description, credibility.\n' +
      '3. Tag folklore content as source_class=folklore and low confidence.\n' +
      '4. Add known alternate names to site_aliases.\n' +
      '5. Update site_confidence counts where sources change.\n' +
      '6. Verify location detail pages surface hauntings and aliases.'
  },
  {
    title: 'Expand location coverage to all 50 states (storage-aware)',
    description:
      'Current coverage is 21 states, heavily Civil War / VA-weighted, while SEO claims all 50 states. Add iconic ' +
      'dark-history sites across the remaining states (e.g., Salem MA, Alcatraz CA, Eastern State Penitentiary PA). ' +
      'Keep data as text + photo_url references only (no BLOBs); target footprint stays ~5-10 MB.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L',
    assignee: 'Eric', phase: 2, est_hours: 10, model: MODEL,
    plan: '1. Inventory current state coverage; list gaps to reach all 50 states.\n' +
      '2. Curate several iconic/dark-history locations per missing state with cited sources.\n' +
      '3. Build scripts/seed-sites-50-states.js reusing existing seed patterns and slug/source/confidence fields.\n' +
      '4. Enforce photos as photo_url (CDN) references, never BLOBs.\n' +
      '5. Insert idempotently by slug; populate site_sources + site_confidence.\n' +
      '6. Estimate and log table sizes post-seed; confirm total stays within ~5-10 MB.'
  },

  // ── Phase 3: Enhancements ──
  {
    title: 'Consolidate color system + WCAG contrast pass',
    description:
      'Three color sources exist (ThemeContext tokens, brand-colors.css, tailwind-brand-config.js). Consolidate to one ' +
      'source of truth and fix low-contrast tokens (e.g., textMuted on parchment) to meet WCAG AA. Keep the existing palette.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL,
    plan: '1. Pick ThemeContext tokens as the single source of truth.\n' +
      '2. Audit contrast ratios for text/background pairs in light and dark.\n' +
      '3. Adjust failing tokens (e.g., textMuted) to >=4.5:1 for body text.\n' +
      '4. Reduce brand-colors.css / tailwind config to generated/derived values or remove duplication.\n' +
      '5. Verify no visual regressions across pages and themes.\n' +
      '6. Document the color token reference.'
  },
  {
    title: 'Add consistent loading/empty/error states + error boundary',
    description:
      'Fetch-driven pages handle loading/error inconsistently. Add shared Loading, Empty, and Error components and a ' +
      'top-level React error boundary so failed fetches degrade gracefully instead of blank screens.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL,
    plan: '1. Create shared Loading/Empty/Error UI components using theme variables.\n' +
      '2. Add a top-level ErrorBoundary wrapping the router.\n' +
      '3. Refactor pages to use the shared states consistently.\n' +
      '4. Standardize fetch error messages via the central API client.\n' +
      '5. Test offline/backend-down scenarios.\n' +
      '6. Verify no raw JSON or blank screens remain.'
  },
  {
    title: 'Per-page dynamic SEO meta + sitemap',
    description:
      'Only global Helmet meta exists today. Add per-page titles/descriptions/canonical and Open Graph for location, ' +
      'state, campaign, and article pages, plus a generated sitemap.xml.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL,
    plan: '1. Add a reusable Seo component wrapping Helmet with per-page props.\n' +
      '2. Set dynamic title/description/canonical on location, state, campaign, article pages.\n' +
      '3. Add JSON-LD where relevant (Place/Event schema).\n' +
      '4. Generate sitemap.xml from locations/states/articles (backend route or build step).\n' +
      '5. Correct the "all 50 states" copy to match real coverage.\n' +
      '6. Validate with a meta/SEO checker.'
  },
  {
    title: 'Add protected routes / auth guard',
    description:
      'Pages needing a token (dashboard, achievements) silently no-op when unauthenticated. Add a route guard that ' +
      'redirects unauthenticated users to login and standardizes authenticated-only sections.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 3, est_hours: 4, model: MODEL,
    plan: '1. Add a RequireAuth wrapper checking a valid token.\n' +
      '2. Redirect unauthenticated users to /login with a return path.\n' +
      '3. Wrap dashboard, achievements, and other gated routes.\n' +
      '4. Handle token expiry (decode exp) with a clean logout.\n' +
      '5. Verify guarded and public routes behave correctly.'
  },

  // ── Phase 4: Testing / Polish ──
  {
    title: 'Add vitest coverage for routes and key pages',
    description:
      'vitest is configured but coverage is thin. Add backend route tests (locations, auth, maps, research) and frontend ' +
      'tests for key pages/components to protect the fixes above.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 4, est_hours: 6, model: MODEL,
    plan: '1. Add API tests for core routes (happy path + error cases).\n' +
      '2. Add component tests for the new homepage, API client, and auth guard.\n' +
      '3. Mock fetch/db where appropriate.\n' +
      '4. Wire npm run test:coverage into the workflow.\n' +
      '5. Target meaningful coverage on changed files.\n' +
      '6. Document how to run the suite.'
  }
]

async function main() {
  try {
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
