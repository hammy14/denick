#!/usr/bin/env node
/**
 * Project: Dark History America  Content, Data & Branding 12202026 (Site 6)
 * Created via the Project Tracker REST API. est_hours = human estimate;
 * actual_hours intentionally omitted (filled by the work-tasks flow).
 */
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
const MODEL = 'Claude Opus 4.8'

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

const PROJECT = {
  name: 'Dark History America  Content, Data & Branding 12202026',
  description:
    'Full follow-up project for Dark History America: rebrand the site logo across the Denick admin portal; fix security/system issues found in review (open CORS, raw error leakage, no helmet/rate limiting, fragile figures/events association, thin input validation); enhancements (location photos, analytics, tests, ops); a curated set of FREE data resources (one task each for Erico to review and obtain keys/terms); editorial + social content sources; a real media tie-ins feature (TV/film/documentaries per site/event); and multi-war + early-American content expansion (Revolution through Vietnam, scandals, eras, timelines, On This Day).',
  status: 'Active',
  site_id: 6
}

//  Phase 1: Branding & Portal Logo 
const PHASE1 = [
  { title: 'Replace DHA logo in Denick portal Logo tab (site-icon SVG)',
    description: 'Swap the purple "book" site-icon used by the Site Management -> Logo tab with the new Field Archive wax-seal/compass logo so it matches the live site brand.',
    type: 'Enhancement', priority: 'High', shirt_size: 'S', est_hours: 2, phase: 1,
    plan: '1. Export the Field Archive wax-seal logo as a clean 64x64 site-icon SVG.\n2. Replace denick/public/site-icons/darkhistoryamerica.svg.\n3. Verify SiteIcon/SiteSwitcherIcon render it in LogoSettings at 34/52/96/160px.\n4. Check light + dark background previews and the wordmark lockup.\n5. Rebuild/deploy the denick frontend.\n6. Confirm in the portal Logo tab.' },
  { title: 'Propagate new DHA logo + brand across the portal',
    description: 'Replace the distressed site-logo variant, update routes/sites.js id 6 (theme_color #8b5cf6 -> oxblood #6E1414, icon book -> seal glyph), and fix any other DHA icon/logo references in the portal.',
    type: 'Enhancement', priority: 'High', shirt_size: 'S', est_hours: 3, phase: 1,
    plan: '1. Replace denick/public/site-logos/darkhistoryamerica.svg with the new logo variant.\n2. Update routes/sites.js id 6: theme_color -> #6E1414, icon -> seal glyph.\n3. Grep the portal (nav, site switcher, login, schema markup) for DHA logo/icon refs.\n4. Update any hardcoded purple/book references to the new brand.\n5. Rebuild/deploy the denick frontend.\n6. Verify across site switcher, login, and dashboard.' },
  { title: 'Generate favicon / app-icon set from the new logo',
    description: 'Produce favicon and app-icon sizes from the new seal logo for the DHA site and reference them in index.html + manifest.',
    type: 'Enhancement', priority: 'Low', shirt_size: 'XS', est_hours: 1, phase: 1,
    plan: '1. Export the seal logo to favicon.svg + PNG sizes (32/180/192/512).\n2. Add them under darkhistoryamerica/public.\n3. Reference favicon + apple-touch-icon in index.html.\n4. Add/refresh a web manifest with icons + theme color.\n5. Rebuild and verify the browser tab + install icon.' },
]

//  Phase 2: System Issues & Bugs () 
const PHASE2 = [
  { title: 'Sanitize API error responses (stop leaking error.message)',
    description: 'Routes and the global handler return raw error.message to clients (info disclosure). Return a generic client message + error id, log full detail server-side.',
    type: 'Bug', priority: 'High', shirt_size: 'S', est_hours: 3, phase: 2,
    plan: '1. Add a central error handler returning { success:false, error:"<generic>", ref:<id> }.\n2. Log full error + stack server-side with the ref id.\n3. Replace per-route catch blocks that echo error.message.\n4. Keep 4xx validation messages explicit, hide 5xx detail.\n5. Verify no stack/SQL leaks in responses.' },
  { title: 'Restrict CORS to known origins + add helmet security headers',
    description: 'app.use(cors()) is wide open and there are no security headers. Lock CORS to the production domain + dev origins and add helmet.',
    type: 'Bug', priority: 'High', shirt_size: 'S', est_hours: 3, phase: 2,
    plan: '1. Add helmet with sensible defaults (CSP as report-only first).\n2. Configure cors() with an allowlist from env (darkhistoryamerica.com + localhost dev).\n3. Keep preflight working for the auth endpoints.\n4. Document ALLOWED_ORIGINS in .env.example.\n5. Verify headers + that the live site still calls the API.' },
  { title: 'Add rate limiting to auth and write endpoints',
    description: 'No rate limiting exists. Add express-rate-limit to login and state-changing routes to blunt brute force/abuse.',
    type: 'Bug', priority: 'High', shirt_size: 'S', est_hours: 3, phase: 2,
    plan: '1. Add express-rate-limit.\n2. Strict limiter on POST /api/auth/login.\n3. Looser limiter on checkins/sightings/forum POST/PUT.\n4. Make limits env-configurable; trust proxy for correct IPs behind Apache.\n5. Test 429 behavior and headers.' },
  { title: 'Fix fragile figures/events association (join table)',
    description: 'Location detail joins historical_figures to events via description LIKE %name% which mis-associates. Replace with an explicit relationship.',
    type: 'Bug', priority: 'Medium', shirt_size: 'M', est_hours: 5, phase: 2,
    plan: '1. Add an event_figures (and/or location_figures) join table.\n2. Migrate idempotently in the schema setup.\n3. Backfill current associations from curated data, not LIKE.\n4. Update the location-detail query to use the join.\n5. Verify correct figures show per location; no false matches.' },
  { title: 'Add input validation to write routes',
    description: 'Write routes rely on parameterized queries but do little input validation. Add consistent validation/sanitization.',
    type: 'Bug', priority: 'Medium', shirt_size: 'M', est_hours: 5, phase: 2,
    plan: '1. Add shared validators (vStr/vInt/vEnum/vEmail) or zod schemas.\n2. Apply to auth, checkins, sightings, forums, profile routes.\n3. Enforce lengths, enums, numeric ranges; reject with 400.\n4. Normalize/trim strings; cap payload sizes.\n5. Add tests for valid + invalid inputs.' },
]

//  Phase 3: Enhancements () 
const PHASE3 = [
  { title: 'Populate location photos (public-domain image URLs)',
    description: 'photo_url is null across all 248 locations. Source public-domain images (Wikimedia/LOC) and attach URLs (no BLOBs) to enrich cards and detail pages.',
    type: 'Enhancement', priority: 'High', shirt_size: 'L', est_hours: 10, phase: 3,
    plan: '1. Pick image sources (Wikimedia Commons, LOC P&P) with clear PD/CC licensing.\n2. Match images to locations by name/coords; capture attribution.\n3. Store photo_url (+ attribution/source)  URLs only, never BLOBs.\n4. Build an idempotent seed script.\n5. Add graceful fallback art when no photo.\n6. Verify cards/detail render images with credit.' },
  { title: 'Wire analytics into the existing analytics tables',
    description: 'analytics_events/content_performance exist but are unused. Capture pageviews/events and surface basic metrics.',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 6, phase: 3,
    plan: '1. Add a lightweight client beacon for pageviews/searches/location views.\n2. Add a POST /api/analytics/collect endpoint writing to analytics_events.\n3. Respect Do-Not-Track; no PII.\n4. Add aggregate queries (top locations, searches).\n5. Expose a simple admin metrics view.\n6. Verify events land and aggregate.' },
  { title: 'pm2 startup/resurrect hardening + deploy runbook',
    description: 'Backend runs under pm2 with no boot persistence (no sudo). Document and script resurrect, and write a deploy runbook for the self-hosted account.',
    type: 'Enhancement', priority: 'Low', shirt_size: 'S', est_hours: 3, phase: 3,
    plan: '1. pm2 save the current process list.\n2. Document the post-reboot `pm2 resurrect` step.\n3. Write DEPLOY.md: frontend scp, backend scp + pm2 restart, verify.\n4. Note the proxyfix/AllowPerDirProxy requirement.\n5. Verify the runbook end to end.' },
  { title: 'Expand automated test coverage (routes + pages)',
    description: 'Vitest exists with thin coverage. Add API tests for more routes and component tests for key pages to protect new work.',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 6, phase: 3,
    plan: '1. Add route tests (research, maps, events, auth) with a mock pool.\n2. Add page/component tests for state, location detail, media.\n3. Mock fetch/db.\n4. Wire coverage reporting on changed files.\n5. Ensure the suite stays green in CI.' },
]

//  Phase 4: Free Data Resources (  1 each, review/obtain) 
const RESOURCES = [
  { t: 'NPS API (National Park Service)', p: 'Medium', provides: 'Parks, battlefields, historic sites, events, alerts, and images for sites across the NPS system.', url: 'https://www.nps.gov/subjects/developer/' },
  { t: 'American Battlefield Trust data/maps', p: 'Medium', provides: 'Battle summaries, troop movement maps, casualties, and preservation data for Civil War/Revolution/1812 battles.', url: 'https://www.battlefields.org' },
  { t: 'Library of Congress APIs + Prints & Photographs', p: 'Medium', provides: 'loc.gov JSON API and the Prints & Photographs catalog  public-domain historical images and records.', url: 'https://www.loc.gov/apis/' },
  { t: 'Chronicling America (historic newspapers)', p: 'Medium', provides: 'LOC historic newspaper pages/OCR API  period reporting on events, public domain.', url: 'https://chroniclingamerica.loc.gov/about/api/' },
  { t: 'DPLA (Digital Public Library of America)', p: 'Medium', provides: 'Aggregated metadata/images from thousands of US archives and libraries via one API.', url: 'https://pro.dp.la/developers' },
  { t: 'Smithsonian Open Access API', p: 'Medium', provides: '4.5M+ CC0 images and records across Smithsonian museums.', url: 'https://www.si.edu/openaccess/devtools' },
  { t: 'National Archives (NARA) Catalog API', p: 'Medium', provides: 'Federal records, photos, and documents (e.g., war records) via the NARA Catalog API.', url: 'https://www.archives.gov/developer' },
  { t: 'Wikidata / Wikipedia (MediaWiki API)', p: 'Medium', provides: 'Structured facts, coordinates, summaries, and cross-links for places, people, and events.', url: 'https://www.mediawiki.org/wiki/API:Main_page' },
  { t: 'Wikimedia Commons (public-domain images)', p: 'Medium', provides: 'Freely licensed images for location/figure photos (ties to the photo-population task).', url: 'https://commons.wikimedia.org/wiki/Commons:API' },
  { t: 'Historical Marker Database (HMdb.org)', p: 'Medium', provides: 'Crowdsourced historical markers with text, coords, and photos (review usage terms).', url: 'https://www.hmdb.org' },
  { t: 'National Register of Historic Places dataset', p: 'Medium', provides: 'NPS/ArcGIS NRHP listings  authoritative historic-site records and geometries.', url: 'https://www.nps.gov/subjects/nationalregister/data-downloads.htm' },
  { t: 'USGS GNIS (Geographic Names)', p: 'Low', provides: 'Authoritative US place names and coordinates to validate/standardize location geodata.', url: 'https://www.usgs.gov/tools/geographic-names-information-system-gnis' },
  { t: 'NPS Civil War Soldiers & Sailors System (CWSS)', p: 'Medium', provides: 'Soldiers, regiments, battles, cemeteries, and prisoner records from the Civil War.', url: 'https://www.nps.gov/civilwar/soldiers-and-sailors-database.htm' },
  { t: 'Project Gutenberg / Internet Archive', p: 'Low', provides: 'Public-domain books, memoirs, and primary texts for historical context and quotes.', url: 'https://archive.org/developers/' },
  { t: 'OpenStreetMap Nominatim (geocoding)', p: 'Low', provides: 'Free geocoding/reverse-geocoding to turn addresses into coordinates (respect usage policy).', url: 'https://nominatim.org/release-docs/latest/api/Overview/' },
]
const PHASE4 = RESOURCES.map(r => ({
  title: `Research free resource: ${r.t}`,
  description: `Review ${r.t} for use in Dark History America. ${r.provides} Determine access (key/signup), license/attribution terms, rate limits, and coverage, then decide if/how to integrate. Source: ${r.url}`,
  type: 'Change Request', priority: r.p, shirt_size: 'S', est_hours: 2, phase: 4,
  plan: `1. Visit ${r.url} and review what data/images it provides for DHA.\n2. Create an account / obtain an API key if required.\n3. Read the license + attribution + rate-limit terms; confirm reuse is allowed.\n4. Note the specific endpoints/datasets useful for our locations/figures/events.\n5. Record key + terms in the project notes/.env.example as a placeholder.\n6. Flag it approved-for-integration (or not) and hand off to a build task.`
}))

//  Phase 5: Editorial & Media () 
const PHASE5 = [
  { title: 'Compile news/blog content-source list (feeds)',
    description: 'Curate a vetted list of history/dark-history outlets and RSS feeds to source and reference articles and blog posts.',
    type: 'Change Request', priority: 'Medium', shirt_size: 'S', est_hours: 3, phase: 5,
    plan: '1. List outlets: Smithsonian Magazine, HistoryNet, American Battlefield Trust blog, Atlas Obscura, NPS news, National Geographic History, LOC blog, state historical societies.\n2. Capture each feed URL + content focus + reuse/attribution rules.\n3. Note which allow excerpting vs link-only.\n4. Record in a content-sources doc.\n5. Recommend a handful for a future ingestion/curation feature.' },
  { title: 'Build social-post source kit (On-This-Day + imagery + prompts)',
    description: 'Assemble reusable material for social posts: on-this-day events from our DB, public-domain imagery sources, and post templates/prompts.',
    type: 'Change Request', priority: 'Medium', shirt_size: 'S', est_hours: 3, phase: 5,
    plan: '1. Define on-this-day queries from the events table.\n2. List PD imagery sources with licensing (Wikimedia/LOC/Smithsonian).\n3. Draft post templates for X/Instagram/Facebook with attribution format.\n4. Note hashtags and cadence.\n5. Document the kit for the social workflow.' },
  { title: 'Media tie-ins feature: schema + UI (TV/film/documentaries per site/event)',
    description: 'Add a real feature so each location/event can list related TV shows, films, and documentaries with where-to-watch links.',
    type: 'Enhancement', priority: 'High', shirt_size: 'L', est_hours: 12, phase: 5,
    plan: '1. Add a media table (title, type, year, synopsis, provider/links, source) + join to locations/events.\n2. Migrate idempotently in schema setup.\n3. Add API endpoints to fetch media per location/event.\n4. Build a "Watch & Learn" UI section on location/event pages.\n5. Add attribution and external-link handling.\n6. Add tests + verify.' },
  { title: 'Seed media tie-ins with curated titles',
    description: 'Populate the media feature with real, relevant titles mapped to sites/events (Ken Burns\' The Civil War, Gettysburg 1993, Glory, Lincoln, Andersonville, Death and the Civil War, etc.).',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 6, phase: 5,
    plan: '1. Curate films/docs/series per major battle, site, and era.\n2. Map each to the right location(s)/event(s).\n3. Capture year, type, short synopsis, and a reputable info/watch link.\n4. Build an idempotent seed script.\n5. Verify the Watch & Learn sections populate correctly.' },
]

//  Phase 6: Content Expansion () 
const PHASE6 = [
  { title: 'American wars taxonomy + sites (Revolution -> Vietnam)',
    description: 'Expand beyond the Civil War to a full American-wars taxonomy and seed representative sites/battles/events for each era.',
    type: 'Enhancement', priority: 'High', shirt_size: 'XL', est_hours: 20, phase: 6,
    plan: '1. Add a "war/conflict" taxonomy (Revolution, 1812, Mexican-American, Civil War, Spanish-American, WWI, WWII, Korea, Vietnam).\n2. Extend schema/era enums as needed.\n3. Curate representative sites/battles/memorials per conflict with cited sources.\n4. Build idempotent seed scripts per conflict.\n5. Add browse/filter by war; keep data text/URL only.\n6. Verify coverage + sources per conflict.' },
  { title: 'Early-American scandals / dark chapters category',
    description: 'Add a "scandals & dark chapters" category spanning early American history (Salem, BurrHamilton duel, Teapot Dome, Credit Mobilier, etc.) with sources.',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'L', est_hours: 10, phase: 6,
    plan: '1. Define a scandals/dark-chapters category and tagging.\n2. Curate entries across eras with dates, people, places, outcomes.\n3. Attach cited sources and confidence.\n4. Seed idempotently; link to locations/figures where relevant.\n5. Add a browse view; verify.' },
  { title: 'Historical figures expansion (beyond Civil War)',
    description: 'Broaden historical_figures to cover Revolution through modern eras and non-military figures (reformers, outlaws, victims, leaders).',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'L', est_hours: 8, phase: 6,
    plan: '1. Identify figure gaps across eras/conflicts.\n2. Curate figures with role, era, dates, significance, sources.\n3. Link figures to events/locations via the new join table.\n4. Seed idempotently by name.\n5. Verify figures surface on relevant pages.' },
  { title: 'Per-era/war timelines + "Browse by Era" taxonomy',
    description: 'Add timelines per conflict/era and an era-based browse experience tying events, sites, and figures together.',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'L', est_hours: 10, phase: 6,
    plan: '1. Define era taxonomy + date ranges.\n2. Add timeline API (events grouped by era/conflict).\n3. Build a Browse-by-Era page and a timeline UI component.\n4. Cross-link timeline entries to sites/figures.\n5. Add SEO + tests; verify.' },
  { title: '"On This Day in Dark History" daily feature',
    description: 'Surface a daily on-this-day module driven by the events table (and expandable with new eras) for the homepage and social.',
    type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 6, phase: 6,
    plan: '1. Add an API returning events matching the current month/day.\n2. Build a homepage "On This Day" module with graceful empty state.\n3. Reuse for the social-post kit.\n4. Cache the daily result.\n5. Add tests; verify across dates.' },
]

const TASKS = [...PHASE1, ...PHASE2, ...PHASE3, ...PHASE4, ...PHASE5, ...PHASE6].map(t => ({
  status: 'Backlog', assignee: 'Erico', model: MODEL, ...t
}))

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
    console.log(`Done  project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
