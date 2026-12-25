#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })
const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}
const MODEL = 'Claude Opus 4.8'
const PROJECT = {
  name: 'CardSparky Platform Review & Fixes 12242026',
  description: 'Mixed review/fix project from a broad walkthrough. Scoped to NEW items only - duplicates were dropped during planning: Admin review (project 122/86), Admin Research formatting (122/2523), Advanced removal (122/2522), Home Market Movers/Community/Trending data sources + New&Recent sport filter + Hobby News + Recently Viewed (project 126) are all already done. Data-source answers are recorded in 126. This project covers: a real Portfolio dashboard bug (loads after the Express 5 fix but shows "no cards" despite cards in My Cards), Wishlist catalog routing (SportsCardPro vs PriceCharting by sport like My Cards), relocations the user requested (Data Export -> Individual Cards; Certificate Verification + Counterfeit Detection -> Learn Hub/Grading; Release Calendar -> its own new sub-tab), investigation spikes (Deal Finder logic, login/auth review incl. Denick admin portal visibility, Learn Hub CardSparky-vs-CardVaultIndex comparison, Google Analytics/AdSense audit), and infra/tech-debt (www->non-www 301, finish GA4 conversion tracking in the dashboard, Express 5 regression sweep). Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  // ── Phase 1: fixes & placements ──
  {
    title: 'Fix Portfolio dashboard showing "no cards" despite cards in My Cards',
    description: 'After the Express 5 owner-forcing fix the Portfolio dashboard now loads, but it reports "No cards yet" even though the signed-in user has cards in My Cards. The portfolio data source is not reflecting the user collection. Investigate /api/portfolio/dashboard and /api/pnl/dashboard: confirm which table/owner they read vs My Cards (CardValue), and fix so the dashboard reflects the owner\'s real cards.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Trace /api/portfolio/dashboard and /api/pnl/dashboard handlers and the tables/owner filter they use.\n2. Compare against how My Cards (CardValue, owner from token) returns the same user\'s cards.\n3. Identify the mismatch (wrong table, owner casing, or an empty portfolio-specific table not sourced from CardValue).\n4. Fix the query/source so the dashboard aggregates the owner\'s actual cards.\n5. Verify with a signed-in account that has cards: dashboard shows totals, not the empty state.\n6. node --check, deploy, and confirm on cardsparky.com.',
  },
  {
    title: 'Wishlist: auto-route catalog search to SportsCardPro vs PriceCharting by sport',
    description: 'The Wishlist search only queries PriceCharting, but My Cards / Individual Cards split by the SPORTS_CARDPRO list (sports -> SportsCardPro, TCG/other -> PriceCharting). Mirror that split so Wishlist search hits the correct catalog automatically by sport (no manual toggle, like My Cards). Store the matching sportscardspro_id or pricecharting_id accordingly.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Review the My Cards split logic (SPORTS_CARDPRO in src/constants/cardFields.js) and the Wishlist search path (GET /api/pricecharting/search).\n2. Add/confirm a SportsCardPro search endpoint and choose the catalog by the entry sport.\n3. In the Wishlist add/search UI, route the query to the correct catalog based on the selected sport.\n4. Store the right id column (sportscardspro_id vs pricecharting_id) so price refresh/alerts use the correct source.\n5. Handle the no-sport / ambiguous case with a sensible default.\n6. Build, deploy, and verify a sports card resolves via SportsCardPro and a TCG card via PriceCharting.',
  },
  {
    title: 'Move Data Export into Individual Cards',
    description: 'Relocate the Tools > Data Export feature so it lives under My Cards > Individual Cards (export the user collection where the cards are). Remove it from the Tools tab after moving.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Review src/pages/tools/ToolsDataExport.jsx and what it exports.\n2. Add an Export action within the Individual Cards view (respecting current filters where sensible).\n3. Reuse the existing export logic/endpoint; keep CSV/format parity.\n4. Remove the Data Export tab from ToolsPage.\n5. Verify export works from Individual Cards for the signed-in owner.\n6. Build, deploy, verify.',
  },
  {
    title: 'Move Certificate Verification under Learn Hub > Grading (verify cert field renders)',
    description: 'Per request, surface Certificate Verification under Learn Hub > Grading. Also verify the cert-number input renders correctly (user reported the field "not there"; it exists in ToolsCertVerify.jsx, so confirm rendering/CSS). Decide move vs dual entry during build (default: move, leaving a Grading entry point).',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Confirm ToolsCertVerify renders the grader select + cert-number input (check CSS/layout for the reported missing field).\n2. Add a Certificate Verification entry under Learn Hub > Grading that renders the cert verify component.\n3. Remove/relink the Tools cert tab per the move decision.\n4. Keep the PSA live-lookup + deep-link behavior intact.\n5. Build, deploy, verify the field shows and a lookup works.\n6. Confirm no duplicate/broken nav entries.',
  },
  {
    title: 'Move Counterfeit Detection under Learn Hub > Grading + make tip cards real content',
    description: 'Relocate Counterfeit Detection to Learn Hub > Grading. The three tip cards (Visual Inspection, Documentation Check, Buyer Protection) are static headings+lists with no interaction (that is why "nothing happens" on click) - turn them into real, expandable guidance or link them to proper Learn Hub articles.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Move the Counterfeit Detection section from ToolsPage into Learn Hub > Grading.\n2. Convert Visual Inspection / Documentation Check / Buyer Protection from static cards into expandable guidance (or dedicated Learn Hub articles) with real, actionable detail.\n3. Cross-link to Certificate Verification where relevant.\n4. Remove the Tools counterfeit tab after moving.\n5. Keep styles scoped; no global .badge conflicts.\n6. Build, deploy, verify the content expands/links and nothing is a dead click.',
  },
  {
    title: 'Release Calendar: new sub-tab + seed data + document the (admin-curated) source',
    description: 'Make Release Calendar its own new sub-tab (proposed under Learn Hub). It currently shows nothing because it is an admin-curated table (release_calendar) with no rows - there is no free release-calendar API (decided in #116). Seed an initial set, document that it is admin-maintained, and decide whether to wire an external source later.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 4, model: MODEL,
    plan: '1. Add Release Calendar as a dedicated sub-tab (default placement under Learn Hub; confirm during build).\n2. Confirm the data path: GET /api/release-calendar reads the admin-curated release_calendar table; POST is admin-only.\n3. Seed an initial set of upcoming releases so the view is not empty.\n4. Add a short "admin-maintained" note and an admin add/edit affordance.\n5. Note the option to integrate an external source later (none free today).\n6. Build, deploy, verify the sub-tab shows seeded releases.',
  },
  // ── Phase 2: investigations (spikes) ──
  {
    title: 'Spike: document Deal Finder eBay-from-wishlist logic + improvements',
    description: 'Deal Finder searches eBay based on wishlist items. Document exactly how it builds queries and scores deals, then propose concrete improvements (better query building, price baselines, filtering).',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Trace src/pages/tools/ToolsDealFinder.jsx and its backend (routes/deals.js) end to end.\n2. Document how wishlist items become eBay queries and how "deals" are determined.\n3. Identify gaps (query precision, price baseline/source, condition/grade handling, de-duping).\n4. Propose improvements with rough effort.\n5. Write the findings to a short doc and list follow-up tasks.\n6. No code changes in this spike unless trivial.',
  },
  {
    title: 'Spike: full login/auth code review + confirm CoachEric users appear in Denick Admin Portal',
    description: 'Full review of the CardSparky login/auth flow for system issues (token signing/verification, session handling, Express 5 interactions, admin gating). Also confirm whether all CardSparky (CoachEric) users are visible in the Denick Admin Portal, and if not, why.',
    type: 'Spike', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Review /api/auth/login, signToken/verifyToken, the /api auth middleware, requireAuth/requireAdmin, and token TTL/rotation.\n2. Check for Express 5 interactions and any owner/role edge cases.\n3. Confirm where users live (tex7275_Auth.users) and whether the Denick Admin Portal reads/joins that data.\n4. Identify why some/all CoachEric users may not show in the Denick portal and how to surface them.\n5. Write findings + any security fixes as follow-up tasks.\n6. Flag anything requiring rotation/config as Manual.',
  },
  {
    title: 'Spike: compare Learn Hub in CardSparky vs CardVaultIndex, recommend how to unify',
    description: 'Full comparison of the Learn Hub implementations: CardSparky (modular LearnHub components, registry, progress, knowledge checks, learning paths) vs CardVaultIndex (single LearningHub.jsx page). Document differences, which is better where, and how to bring both to parity.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Inventory CardSparky Learn Hub (src/components/LearnHub/*) - structure, content model, progress, SEO.\n2. Inventory CardVaultIndex Learn Hub (src/pages/LearningHub.jsx + styles).\n3. Compare: content depth, navigation, progress tracking, reusability, SEO, maintainability.\n4. Call out which approach wins on each dimension.\n5. Recommend a unification path (shared component/registry vs per-site) and effort.\n6. Write findings to a doc; list follow-up tasks per site.',
  },
  {
    title: 'Spike: Google Analytics + AdSense components audit (what is needed vs built)',
    description: 'Audit everything required for Google Analytics (GA4 via GTM) and Google AdSense to be correctly set up, and compare against what is already built. Produce a checklist of gaps.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. List the GA4/GTM pieces (container snippet, consent, page_view on SPA nav, event tags, Key events/conversions) and mark what exists (GTM-PDMLDM7J, G-C7S8KPE7GJ) vs missing.\n2. List AdSense requirements (account/approval, ads.txt, site verification, ad unit components, policy/consent, placement) and what exists.\n3. Note privacy/consent (CMP) needs if ads run in applicable regions.\n4. Produce a gap checklist with owners (code vs dashboard).\n5. Recommend the minimal correct setup.\n6. Write findings to a doc; list follow-up tasks.',
  },
  // ── Phase 3: infra & tech debt ──
  {
    title: 'Add www -> non-www 301 redirect at the host',
    description: 'www.cardsparky.com and cardsparky.com both serve the app with separate sessions/localStorage and split analytics. Make cardsparky.com canonical and 301-redirect the www host to it (host/Apache/nginx config).',
    type: 'Chore', status: 'Manual', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 2, model: MODEL,
    plan: '1. Choose cardsparky.com as canonical.\n2. Add a 301 redirect from www.cardsparky.com to cardsparky.com at the host (Apache .htaccess / cPanel domain redirect / nginx).\n3. Confirm HTTPS is preserved and the API proxy still resolves.\n4. Update the GA4 data stream URL to the canonical host.\n5. Verify www requests 301 to non-www and sessions/analytics no longer split.\n6. MANUAL: requires host/DNS panel access.',
  },
  {
    title: 'Finish GA4 conversion tracking in the GTM/GA4 dashboard',
    description: 'GA4 (GTM-PDMLDM7J, G-C7S8KPE7GJ) is live and receiving page_view. Confirm the custom events (add_to_wishlist, become_seller, begin_checkout, etc.) reach GA4 Realtime and mark the relevant ones as Key events/conversions. Verify in Chrome (Firefox blocks GA).',
    type: 'Chore', status: 'Manual', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 2, model: MODEL,
    plan: '1. In Chrome, confirm the GA4 Conversion Events tag fires (Network /g/collect en=add_to_wishlist, etc.) or in GTM Preview.\n2. Fix the GTM trigger (regex "Use regex matching") and Publish if events are not forwarding.\n3. In GA4 Admin > Key events, mark conversions (plan_request, newsletter_subscribe, become_seller, begin_checkout).\n4. Confirm events appear in GA4 Realtime.\n5. MANUAL: GTM/GA4 dashboard work (no code).',
  },
  {
    title: 'Express 5 (4->5) regression sweep across the backend',
    description: 'We fixed a site-wide Express 5 regression where req.query became read-only and silently dropped the force-owner-from-token writes (every owner-scoped GET 400d). Sweep for other Express 5 breaking changes.',
    type: 'Chore', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL, impact: 4, effort: 3,
    plan: '1. Grep for other req.query mutations and any code that assumed a mutable query.\n2. Check removed/renamed Express 4 APIs: res.sendfile, app.del, req.param(), app.param quirks.\n3. Check routing changes: "*" wildcard routes and path-to-regexp v8 syntax (named params, optional segments).\n4. Check res.redirect/res.status edge cases and body-parser defaults under Express 5.\n5. Fix each finding or log a follow-up task.\n6. node --check, deploy, and smoke-test the touched routes.',
  },
]
function assertTasks(tasks) { tasks.forEach((t, i) => { const m = []; if (!t.assignee) m.push('assignee'); if (!t.model) m.push('model'); if (t.est_hours == null) m.push('est_hours'); if (m.length) throw new Error(`Task #${i + 1} "${t.title}" missing: ${m.join(', ')}`) }) }
async function main() {
  try {
    assertTasks(TASKS)
    const { id } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${id}: ${PROJECT.name}`)
    let n = 0
    for (const t of TASKS) { await api('/pt/tasks', { ...t, project_id: id }); n++ }
    console.log(`Done - ${n} tasks`)
  } catch (e) { console.error('Error:', e.message); process.exit(1) }
}
main()
