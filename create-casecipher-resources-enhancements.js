#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from any site's workspace.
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

const DATE = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }).replace(/\//g, '_')
const MODEL = 'Claude Opus 4.8'

const PROJECT = {
  name: `CaseCipher Resources Page Enhancements ${DATE}`,
  description:
    'Enhance the public Resources page (/resources) and the per-killer ResourcesList: fix a pagination bug that limits the page to 10 rows and miscounts stats, lock down unauthenticated resource write endpoints, re-brand off-palette type badges, merge the By/Year rows, add Amazon affiliate links to the main page, build a clickable resource detail page, show streaming "where to watch" availability for documentaries (TMDB/JustWatch), research streaming affiliate programs that pay per signup, and extend the central (Denick Admin Portal) affiliate config to carry streaming referral tags.',
  status: 'Active',
  site_id: 2
}

const TASKS = [
  // ── Phase 1: Fixes ────────────────────────────────────────────────
  {
    title: 'Fix Resources pagination — page only loads 10 rows, stats wrong',
    description:
      'ResourcesPage.jsx fetches `${API_URL}/resources` with no limit. The backend GET /resources paginates with limit=10 default, so the page shows at most 10 cards and the stat counters (Total Resources, per-type counts, Verified) and the type-filter dropdown counts are all computed from those 10 rows instead of the real DB totals. Search/filter also only run over the 10 fetched rows.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan:
      '1. Decide approach: fetch all resources for the client-side grid (request a high limit, e.g. ?limit=100 and page through, or add a non-paginated listing path) vs. move filtering/counts server-side.\n' +
      '2. Simplest correct fix: request the full set (loop pages or pass a large limit) so filters/stats operate on the complete dataset; cap sensibly to avoid unbounded payloads.\n' +
      '3. Compute resourceStats from the full dataset, not the current page.\n' +
      '4. Verify the type-filter dropdown counts and "Showing N resource(s)" match DB reality.\n' +
      'Done when: the Resources page shows every resource, and all stat/filter counts equal the DB totals.'
  },
  {
    title: 'Require admin auth on resource create/update/delete endpoints',
    description:
      'server/routes/resources.js mounts POST /, PUT /:id and DELETE /:id with no auth middleware at all — anyone can create, edit, or delete resources via the API unauthenticated. The GET endpoints stay public (resources are public content).',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan:
      '1. Import the existing auth middleware (server/middleware/auth.js) used elsewhere.\n' +
      '2. Apply requireAuth + an admin-role check to POST /, PUT /:id, DELETE /:id; leave all GET routes public.\n' +
      '3. Confirm admin role is derived from the JWT/cookie the same way as other protected routes on the site.\n' +
      '4. Smoke test: unauthenticated write returns 401/403; authenticated admin write still succeeds.\n' +
      'Done when: resource writes reject unauthenticated/non-admin requests and GETs remain open.'
  },
  {
    title: 'Recolor resource type badges to Case Cipher palette',
    description:
      'getTypeBadgeColor in ResourcesPage.jsx uses old pre-rebrand purples (#667eea, #764ba2, #5568d3, etc.) and ResourcesList.jsx uses a different off-brand set (reds/oranges). Map both to the Case Cipher palette tokens so type badges match the rebrand.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'XS',
    assignee: 'Eric', phase: 1, est_hours: 1, model: MODEL, impact: 3, effort: 1,
    plan:
      '1. Replace both getTypeBadgeColor maps with Case Cipher palette values (slate/sage/manila/alert family), using CSS vars where possible.\n' +
      '2. Keep the two components consistent so a given type reads the same color in both places.\n' +
      '3. Check contrast of badge text on each background.\n' +
      'Done when: no legacy purple/red hexes remain in the resource components and badges match the palette.'
  },

  // ── Phase 2: Resource asks ────────────────────────────────────────
  {
    title: 'Combine "By" and "Year" into a single row on resource cards',
    description:
      'On both ResourcesPage.jsx and ResourcesList.jsx the author ("By:") and "Year:" render as two separate <p> elements (two stacked rows). Combine them into one meta row (e.g. "By {author} · {year}"), gracefully handling when only one is present.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'XS',
    assignee: 'Eric', phase: 2, est_hours: 1, model: MODEL,
    plan:
      '1. Replace the two <p> blocks with one meta line showing author and year together, separated by a middot.\n' +
      '2. Handle author-only and year-only cases (no stray separator).\n' +
      '3. Apply the same change in ResourcesList.jsx; adjust CSS (resource-author/resource-year) into one meta style.\n' +
      'Done when: cards show a single By/Year line in both components, with clean output when one field is missing.'
  },
  {
    title: 'Add Amazon affiliate book links to the main Resources page',
    description:
      'ResourcesList.jsx (per-killer) already renders a "Buy on Amazon" affiliate link for book-type resources via amazonLink(), but the main ResourcesPage.jsx does not. Add the same affiliate buy link for book-type cards on the main page, reusing src/config/affiliate.js (central tag from Denick).',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan:
      '1. Import amazonLink from src/config/affiliate.js into ResourcesPage.jsx.\n' +
      '2. For book-type resources, render a "Buy on Amazon" link built from title + author, with rel="noopener noreferrer" and an aria-label (mirror ResourcesList).\n' +
      '3. Ensure loadAffiliateConfig() runs at startup so the central tag is present.\n' +
      '4. Verify the generated URL carries the tag when configured.\n' +
      'Done when: book cards on /resources show a tagged Amazon buy link identical to the per-killer list.'
  },
  {
    title: 'Build resource detail page and make cards clickable (/resources/:id)',
    description:
      'Today resource cards are not clickable and there is no detail route (only a backend GET /resources/:id exists). Add a /resources/:id route and a ResourceDetailPage that shows full resource info. Monetization blocks are type-specific: books show an Amazon buy block; documentaries show a "where to watch" block (built in the TMDB task). All resource types get a detail page.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan:
      '1. Add a lazy /resources/:id route in src/App.jsx and a ResourceDetailPage component (+ CSS).\n' +
      '2. Fetch the resource via GET /api/resources/:id; handle loading, 404, and error states.\n' +
      '3. Make cards in ResourcesPage link to /resources/:id (keep external "View Resource" as a secondary action, not the whole-card click).\n' +
      '4. Render type-specific blocks: book -> Amazon buy block; documentary -> placeholder slot for the where-to-watch block (wired in task 7).\n' +
      '5. Add SEO (useSEO) and the resource title to the page head.\n' +
      'Done when: clicking any resource card opens a working detail page with the right type-specific block.'
  },
  {
    title: 'Show "where to watch" streaming availability for documentaries (TMDB)',
    description:
      'On the resource detail page, for documentary-type resources, show where the title streams using TMDB watch/providers data (powered by JustWatch; free with an API key). Render provider logos/names and link each to the platform, wrapping in an affiliate deep link where a program exists (Amazon Prime Video, Apple, etc. — tags from the central config). DEPENDENCY: requires a free TMDB API token added to the server .env as TMDB_API_TOKEN. TMDB attribution line must be displayed.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 7, model: MODEL,
    plan:
      '1. Add TMDB_API_TOKEN to the server .env (provided by Eric); add a small server proxy route (e.g. GET /api/resources/:id/watch) so the token stays server-side and the browser stays same-origin.\n' +
      '2. Resolve the documentary on TMDB (search by title + year), then call the watch/providers endpoint for US.\n' +
      '3. Return normalized providers (name, logo, type: flatrate/rent/buy); cache server-side to respect rate limits.\n' +
      '4. On ResourceDetailPage, render providers for documentaries; wrap known-program providers in affiliate deep links from the central config, plain links otherwise.\n' +
      '5. Display the required TMDB/JustWatch attribution; handle no-match and no-providers gracefully.\n' +
      'Done when: a documentary detail page lists current US streaming providers with correct links and attribution, and no token is exposed to the browser.'
  },

  // ── Phase 3: Monetization ─────────────────────────────────────────
  {
    title: 'Spike: research streaming affiliate programs that pay per signup',
    description:
      'Research which streaming/documentary affiliate programs currently pay for signups/subscriptions and how, so we know which to join and how payout works. Cover at least: Amazon Associates (Prime Video / free-trial bounties), Apple services partner program, Max, Paramount+, Peacock, Hulu (via CJ/Impact/Partnerize). Note that Netflix has no program. Deliver a short doc: program, network, payout model, approval requirements, and deep-link format.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan:
      '1. For each platform, confirm whether an affiliate/referral program exists and the network it runs on (CJ, Impact, Partnerize, Amazon Associates).\n' +
      '2. Record payout model (per free-trial signup, per subscription, revenue share), approval requirements, and cookie window.\n' +
      '3. Capture the deep-link / tracking-tag format each program uses.\n' +
      '4. Write docs/STREAMING_AFFILIATES.md summarizing recommendations and which to join first.\n' +
      'Done when: a decision-ready doc lists viable programs, payout models, and link formats.'
  },
  {
    title: 'Extend central affiliate config to carry streaming referral tags',
    description:
      'The central affiliate config (Denick Admin Portal -> affiliate_settings for site 2) currently only carries the `amazon` tag; CaseCipher reads it via /api/affiliate/config and src/config/affiliate.js. Extend the pass-through and link builder to support additional streaming referral tags (e.g. primevideo, appletv, max, paramountplus, peacock) so streaming deep links carry the right tag, managed in one place. NOTE: if the Denick Admin Portal UI only exposes a hardcoded Amazon field (not free-form key/value), adding input fields there is a separate small Denick-side change — flag it rather than assume.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL, impact: 4, effort: 2,
    plan:
      '1. Update server/routes/affiliate.js to pass through additional keys from Denick affiliate_settings (not just amazon), with env fallbacks.\n' +
      '2. Extend src/config/affiliate.js to hold the new tags and add a streamingLink(provider, url) builder that appends the right referral tag when present.\n' +
      '3. Wire the where-to-watch providers (task 7) to use streamingLink for known programs.\n' +
      '4. Verify whether the Denick Admin Portal stores affiliate_settings as free-form key/values; if not, note the Denick UI field addition as a follow-up.\n' +
      'Done when: streaming deep links carry central referral tags when configured, with Amazon behavior unchanged.'
  },
  {
    title: 'Enroll in selected streaming/documentary affiliate programs (external)',
    description:
      'Manual work for Eric outside Kiro: based on the Spike results, create the affiliate accounts and get approved (Amazon Associates and the chosen CJ/Impact/Partnerize programs), then provide the referral tags to add to the central affiliate_settings. This is external account creation that cannot be done in code.',
    type: 'Chore', status: 'Manual', priority: 'Medium', shirt_size: 'S',
    assignee: 'Eric', phase: 3, est_hours: 2, model: MODEL,
    plan:
      '1. Sign up for Amazon Associates (if not already) and the affiliate networks identified in the Spike.\n' +
      '2. Complete approval requirements (site details, tax/payout info).\n' +
      '3. Collect each program\'s referral tag / tracking ID.\n' +
      '4. Provide the tags so they can be stored in the central affiliate_settings (Denick Admin Portal).\n' +
      'Done when: the chosen programs are approved and their tags are handed off for central config.'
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
      console.log(`  + task ${id} [P${task.phase}] ${task.title}`)
    }
    console.log(`Done — project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
