#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from ANY site's workspace.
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
  name: 'Dark History America Data-Source Integrations 12232026',
  description:
    'Integrate the 15 free data sources evaluated in docs/DATA_SOURCES.md (Project 111, Phase 4 research tasks 2394-2408) into Dark History America. One task per resource so each integration can be researched deeper and tracked to Done independently, plus two foundation tasks (a shared ingestion utility and API-key acquisition). All imports must honor the compliance checklist: keys in environment variables (never the repo), write provenance to photo_attribution/photo_source, site_sources, or media.source, ingest only public-domain/CC0/compatible-license assets, throttle and cache external calls, and never call an external API on a user-facing request path. Known gaps this project closes: 208 locations and 47 historical figures currently have no photo. Four resources (American Battlefield Trust, HMdb, NPS CWSS, Project Gutenberg/Internet Archive) forbid data ingestion under their terms, so those tasks add cited outbound links and curated quotes only and are flagged with a Link-out: title prefix and the Chore type.',
  status: 'Active',
  site_id: 6
}

const TASKS = [
  // ---------- Phase 1: Foundation ----------
  {
    title: 'Build shared external-source ingestion utility',
    description:
      'Create a reusable backend/script helper that every source integration uses: read API keys from environment variables, enforce per-source rate limiting (token bucket / min-interval), cache responses to disk to avoid refetching, send a descriptive User-Agent, gate each item by license (accept only public-domain / CC0 / compatible), and write provenance consistently (photo_attribution + photo_source for images, media.source / site_sources for records). Supports the keyed and throttled sources that follow (NPS, Smithsonian, LOC, Chronicling America, NARA, Wikidata/Wikimedia, Nominatim).',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL, impact: 4, effort: 3,
    plan: '1. Add lib/ingest.js with a throttle(minIntervalMs) helper and an on-disk JSON cache keyed by request URL.\n2. Add a fetchJson(url, {userAgent, throttleKey}) wrapper with retry/backoff on 429/5xx and graceful failure that logs and skips rather than throwing.\n3. Add a license gate helper that classifies an item (public_domain|cc0|cc-by|cc-by-sa|restricted) and returns whether it is safe to ingest.\n4. Add writeImageProvenance(table, id, {url, credit, source}) and addSource(locationId, {name, url, class, notes}) helpers that update photo_attribution/photo_source and insert into site_sources.\n5. Read keys from process.env (NPS_API_KEY, SMITHSONIAN_API_KEY, DPLA_API_KEY); fail clearly if a required key is missing.\n6. Add a small vitest unit test for the throttle, cache, and license-gate helpers; run npm run test:run.'
  },
  {
    title: 'Acquire and store API keys (api.data.gov, DPLA)',
    description:
      'Human/manual prerequisite: obtain the free API keys the integrations require and store them in the server .env (never the repo). NPS and Smithsonian both authenticate via a single free api.data.gov key; DPLA issues a key on request. This is a Manual task because signup/approval happens outside Kiro.',
    type: 'Chore', status: 'Manual', priority: 'High', shirt_size: 'XS',
    assignee: 'Eric', phase: 1, est_hours: 1, model: MODEL, impact: 4, effort: 1,
    plan: '1. Sign up for a free api.data.gov key at https://api.data.gov/signup/ (works for both NPS and Smithsonian Open Access).\n2. Request a DPLA API key per https://pro.dp.la/developers/policies (HTTP POST with an email on the v2 API).\n3. Add NPS_API_KEY, SMITHSONIAN_API_KEY, and DPLA_API_KEY to the server .env on the VPS and local .env.\n4. Confirm keys are NOT committed to the repo (.env is gitignored).\n5. Smoke-test each key with a single curl request and record the observed rate limit.\n6. Mark Done once keys are in place so the keyed integration tasks can proceed.'
  },

  // ---------- Phase 2: Imagery backfill ----------
  {
    title: 'Smithsonian Open Access: CC0 image backfill (res 2399)',
    description:
      'Backfill missing figure portraits and site imagery from the Smithsonian Open Access API (api.si.edu/openaccess/api/v1.0), which serves 4.5M+ CC0 assets. CC0 is the lowest-risk license (no attribution legally required) so this is the first image source. Source: https://www.si.edu/openaccess/devtools',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Using the shared ingestion utility and SMITHSONIAN_API_KEY, query Open Access by figure/site name, restricting to CC0 media.\n2. For historical_figures with no photo_url (47 rows), match a portrait and pick the best image URL.\n3. For locations with no photo_url where relevant, match object/photo imagery.\n4. Write photo_url, set photo_attribution = "Smithsonian Open Access (CC0)", photo_source = object URL.\n5. Make the script idempotent (skip rows that already have a photo) and dry-run first to review matches.\n6. Run against live DB, report counts, and spot-check 5 records in the UI (onError image fallback already exists).'
  },
  {
    title: 'NPS API: operational fields and official images (res 2394)',
    description:
      'Enrich NPS-managed battlefields and historic sites from the NPS Data API (developer.nps.gov/api/v1) with authoritative operational fields and official images. Match on official_designation / name and the nps_related flag. Source: https://www.nps.gov/subjects/developer/',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL,
    plan: '1. Using the shared utility and NPS_API_KEY, fetch park/site records and index by NPS unit name.\n2. Match DHA locations where nps_related = true or official_designation/name aligns with an NPS unit.\n3. Backfill hours_open, admission_cost, website_url, phone, managing_body where currently null (do not overwrite curated values).\n4. For locations without a photo, pull an NPS image and store the image credit into photo_attribution and URL into photo_source.\n5. Respect the api.data.gov hourly limit via the throttle; cache responses.\n6. Dry-run, review the match report, then apply to live DB and verify a few sites (e.g. Gettysburg, Antietam).'
  },
  {
    title: 'Library of Congress Prints & Photographs: images (res 2396)',
    description:
      'Pull public-domain period photography (Civil War photographs, figure portraits) from the LOC JSON API and Prints & Photographs catalog (append ?fo=json). Ingest only rights-cleared public-domain items. Source: https://www.loc.gov/apis/',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Query loc.gov / P&P with ?fo=json for figures and sites still missing imagery after the Smithsonian/NPS passes.\n2. Read each item rights/rights_advisory and ingest only items marked no known restrictions / public domain.\n3. Select the best available image URL (prefer stable service URLs).\n4. Write photo_url, photo_attribution = "Library of Congress, Prints & Photographs Division", photo_source = item URL.\n5. Throttle politely (LOC blocks aggressive clients) and cache; make idempotent.\n6. Dry-run, review, apply to live DB, and report counts.'
  },
  {
    title: 'Wikimedia Commons: persist exact per-file attribution (res 2402)',
    description:
      'The photo pipeline already uses Wikimedia images, but attribution is generic. Use the MediaWiki imageinfo API (prop=imageinfo, iiprop=extmetadata) to read the exact per-file license and author and store precise attribution, ensuring CC BY-SA share-alike obligations are met. Source: https://commons.wikimedia.org/wiki/Commons:API',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. For every location/figure whose photo_source points at upload.wikimedia.org, resolve the Commons file title.\n2. Call the MediaWiki API imageinfo with extmetadata to get LicenseShortName, Artist, and Credit.\n3. Build an exact attribution string (author + license) and update photo_attribution.\n4. Flag any file whose license is not free (restricted) for manual review rather than silently keeping it.\n5. Send a descriptive User-Agent per Wikimedia policy; throttle and cache.\n6. Run against live DB, report how many attributions were tightened, spot-check in the UI.'
  },

  // ---------- Phase 3: Context & records enrichment ----------
  {
    title: 'Wikidata / MediaWiki: facts, coordinates, summaries (res 2401)',
    description:
      'Use Wikidata (CC0 facts) and the MediaWiki API to enrich places, people, and events with coordinates, short summaries, and cross-links. Validate existing coordinates and fill short descriptions. Source: https://www.mediawiki.org/wiki/API:Main_page',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. Resolve Wikidata QIDs for locations and figures by name (and existing Wikipedia links where present).\n2. Pull coordinate (P625), inception/dates, and the short description; compare coordinates to stored lat/long and flag large discrepancies.\n3. Backfill short summaries where a description is thin, keeping curated text intact.\n4. Record provenance (Wikidata is CC0; note the source) and keep a descriptive User-Agent.\n5. Produce a discrepancy report for human review rather than auto-overwriting coordinates.\n6. Apply safe updates to live DB and summarize changes.'
  },
  {
    title: 'Chronicling America: newspaper clippings for events (res 2397)',
    description:
      'Surface contemporaneous newspaper coverage for events via the Chronicling America API (public-domain digitized newspapers). Attach a cited "period coverage" link to event timeline entries, especially for the On This Day feature. Source: https://chroniclingamerica.loc.gov/about/api/',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. For dated events, query Chronicling America by date range and place/keywords.\n2. Pick the most relevant page result and capture its stable public URL and the contributing institution.\n3. Store the citation (title + URL) in site_sources or as a media row (media_type other, source Chronicling America) linked to the event/location.\n4. Surface the link on the event timeline and On This Day module as "Period coverage".\n5. Throttle and cache; link out to the page rather than rehosting images.\n6. Verify a few events render the clipping link and report coverage counts.'
  },
  {
    title: 'NARA Catalog: war records as cited media links (res 2400)',
    description:
      'Pull war-record documents and official photographs from the National Archives Catalog API v2 (catalog.archives.gov/api/v2) and attach them as cited media links on era and figure pages. Most federal records are public domain; check per-record restrictions. Source: https://www.archives.gov/developer',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. Query the NARA Catalog API for records tied to WWI/WWII/Vietnam eras and specific figures/sites.\n2. Filter to public-domain / unrestricted records (check use restrictions per record).\n3. Insert matched items as media rows (source NARA, info_url = catalog URL) and link via media_links to the location/event.\n4. For images that are site/figure photos, also honor the image-provenance path.\n5. Throttle politely; cache; make idempotent.\n6. Apply to live DB and verify links appear on relevant era/figure pages.'
  },

  // ---------- Phase 4: Data quality (backend) ----------
  {
    title: 'USGS GNIS: coordinate and place-name validation (res 2405)',
    description:
      'Load the USGS GNIS dataset (public-domain authoritative US place names and coordinates) as a lookup to validate and standardize locations.latitude/longitude, city, and county, and to catch typos in seeded coordinates. Backend data-quality utility, not user-facing. Source: https://www.usgs.gov/tools/geographic-names-information-system-gnis',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 4, est_hours: 6, model: MODEL,
    plan: '1. Download the relevant GNIS national/state data files from USGS.\n2. Load into a temporary lookup table (feature name, state, county, lat, long).\n3. For each DHA location, find the nearest/matching GNIS feature and compute coordinate and county deltas.\n4. Produce a report of locations whose coordinates or county look wrong (beyond a tolerance).\n5. Apply safe corrections (e.g. fill missing county) and leave larger discrepancies for human review.\n6. Document the process and store the lookup load script under scripts/.'
  },
  {
    title: 'NRHP dataset: authoritative record reconciliation (res 2404)',
    description:
      'Reconcile DHA sites against the National Register of Historic Places dataset (NPS/ArcGIS, public domain) to validate official_designation, nps_related, names, and boundaries, and to add authoritative metadata. Periodic reference import, not a live dependency. Source: https://www.nps.gov/subjects/nationalregister/data-downloads.htm',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 4, est_hours: 6, model: MODEL,
    plan: '1. Obtain the NRHP data download or query the NPS/ArcGIS feature service.\n2. Load listings (reference number, name, state, county, coordinates) into a lookup table.\n3. Match DHA locations by name + state + proximity.\n4. Backfill/validate official_designation and nps_related; add NRHP reference numbers where matched.\n5. Report unmatched or conflicting rows for human review.\n6. Apply safe updates to live DB and record the source.'
  },
  {
    title: 'Nominatim: offline throttled coordinate backfill (res 2408)',
    description:
      'Fill residual missing coordinates using OpenStreetMap Nominatim, strictly offline (not on any user request path), single-threaded, at <=1 request/second with a descriptive User-Agent, results cached. ODbL requires attribution/share-alike. Prefer GNIS for US places; use Nominatim only for gaps. Source: https://nominatim.org/release-docs/latest/api/Overview/',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 4, est_hours: 3, model: MODEL,
    plan: '1. Identify locations still missing valid coordinates after the GNIS pass.\n2. Build an address/place query string per location.\n3. Call nominatim.openstreetmap.org at <=1 req/sec, single thread, with a descriptive User-Agent and on-disk cache (per the usage policy).\n4. Store resulting coordinates and record OSM/ODbL attribution in site_sources notes.\n5. Never wire this into a user-facing endpoint; it is a one-time offline script.\n6. Run, report how many coordinates were filled, and verify on the map.'
  },
  {
    title: 'DPLA: cross-archive discovery tool (res 2398)',
    description:
      'Build a small discovery helper over the DPLA API (api.dp.la/v2/items, key required) to find images/records across thousands of US archives for sites/figures that lack assets elsewhere. Metadata is CC0 but underlying objects carry provider rights, so this surfaces candidates for human selection rather than auto-ingesting. Source: https://pro.dp.la/developers',
    type: 'Spike', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 4, est_hours: 4, model: MODEL,
    plan: '1. Using DPLA_API_KEY, query api.dp.la/v2/items by subject/place for sites/figures still missing assets.\n2. For each candidate, capture provider, rights statement, thumbnail, and object URL.\n3. Output a review list (CSV/JSON) ranked by rights permissiveness.\n4. Do not auto-ingest; a human picks items, which then go through the standard provenance path.\n5. Respect reasonable-use limits; cache.\n6. Document findings and whether DPLA closed any remaining asset gaps.'
  },

  // ---------- Phase 5: Link-out / manual references (no ingestion) ----------
  {
    title: 'Link-out: American Battlefield Trust cited references (res 2395)',
    description:
      'American Battlefield Trust content (battle summaries, animated maps, casualty data) is copyrighted and has no open API, so it must not be ingested. Add cited outbound "Learn more" links on relevant battlefield detail pages instead. Source: https://www.battlefields.org',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 5, est_hours: 3, model: MODEL,
    plan: '1. Map DHA Civil War / Revolution / 1812 battlefields to their American Battlefield Trust page URLs.\n2. Store each as a site_sources row (source_name American Battlefield Trust, source_class official/tourism, URL).\n3. Surface a cited "Learn more at the American Battlefield Trust" outbound link on the location detail page.\n4. Do not copy any ABT text, maps, or images.\n5. Verify links open correctly and are clearly attributed.\n6. Report how many battlefields now carry an ABT reference.'
  },
  {
    title: 'Link-out: Historical Marker Database references (res 2403)',
    description:
      'HMdb.org has no official API and its marker text and photos are contributor-copyrighted, so content must not be ingested. Add cited outbound links to the relevant HMdb marker pages where useful. Source: https://www.hmdb.org',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 5, est_hours: 3, model: MODEL,
    plan: '1. For sites with a known HMdb marker, capture the marker page URL (manual lookup).\n2. Store each as a site_sources row (source_name HMdb.org, source_class tourism, URL).\n3. Surface an outbound "Historical marker on HMdb" link on the detail page.\n4. Do not copy marker transcriptions or contributor photos.\n5. Verify links and attribution.\n6. Report coverage.'
  },
  {
    title: 'Link-out: NPS CWSS links on Civil War pages (res 2406)',
    description:
      'The NPS Civil War Soldiers and Sailors System is a searchable web database with no API. Add cited outbound links to CWSS from Civil War battlefield and figure pages so visitors can research soldiers, regiments, and cemeteries. Source: https://www.nps.gov/civilwar/soldiers-and-sailors-database.htm',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 5, est_hours: 3, model: MODEL,
    plan: '1. Identify Civil War era battlefields and figures that would benefit from a CWSS research link.\n2. Store the CWSS URL as a site_sources row (source_name NPS CWSS, source_class official).\n3. Surface a "Research soldiers and regiments (NPS CWSS)" outbound link on those pages.\n4. Do not scrape the CWSS database.\n5. Verify links open to the correct resource.\n6. Report how many pages now link to CWSS.'
  },
  {
    title: 'Link-out: Project Gutenberg / Internet Archive reading and quotes (res 2407)',
    description:
      'Use public-domain memoirs and primary texts for curated, attributed pull-quotes and "further reading" links on era/site pages, linking to the source text rather than rehosting. Internet Archive items may carry their own rights, so check per item. Source: https://archive.org/developers/',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 5, est_hours: 4, model: MODEL,
    plan: '1. Identify relevant public-domain texts (Gutenberg; Internet Archive public-domain items) for key eras/sites/figures.\n2. For each, capture the stable source URL and confirm public-domain status.\n3. Add curated, attributed pull-quotes and "Further reading" links, stored as media rows (media_type book, source Project Gutenberg / Internet Archive) or site_sources.\n4. Link to the source text; do not rehost full works.\n5. Keep quotes short and clearly attributed.\n6. Verify rendering on era/site pages and report what was added.'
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
      const { id } = await api('/pt/tasks', { ...task, project_id: projectId })
      count++
      console.log(`  +#${id} [P${task.phase}] ${task.title}`)
    }
    console.log(`Done - project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
