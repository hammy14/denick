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
const DATE = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }).replace(/\//g, '_')
const PROJECT = {
  name: `CardSparky Platform Redesign ${DATE}`,
  description: 'Full format/UX redesign of CardSparky, from the walkthrough + mockup (docs/CARDSPARKY_REDESIGN_MOCKUP_12_27_26.html) and the recommendations gathered across projects #132/#136/#137. Goal: collapse ~10 top tabs into 5 primary areas (Dashboard, Collection, Explore, Sell, Learn) behind a persistent global header (global search + live collection value + alerts), make the landing a dashboard, standardize one component system (tiles, matrix tables, 4 button intents + segmented sub-nav so buttons stop looking like tabs), and close the biggest growth gap (SEO: the site is a client-rendered SPA with near-zero crawlability). IA mapping: Dashboard = Home + value/movement hero + alerts; Collection = My Cards (Individual + summaries) + Wishlist + Portfolio/P&L + Set Completion; Explore = Set Explorer + Price Tracking + Market Indexes + Predictive Pricing + Search/Analysis (all customer-facing); Sell = eBay Manager + Marketplace; Learn = Learn Hub. Account/Plans/Community/Tools move to the account menu; the admin-only Research catalog workbench (ADMIN_ONLY_TABS) stays in an admin menu, out of the customer nav. Individual Cards keeps all its editing - the change there is visual only. Phased so each phase ships independently. NOTE: this is a large cross-cutting effort touching nearly every page (higher regression risk than the surgical work) - validate per phase. Several items need decisions/infra (SSR approach, image hosting) and may be partly Manual. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  // ── Phase 1: foundation — component system + global header ──
  {
    title: 'Button + segmented component system (primary/secondary/ghost/danger)',
    description: '[your direction] Define one button system in the shared stylesheet: .btn base + intent modifiers (.btn--primary, .btn--secondary, .btn--ghost, .btn--danger) + size (.btn--sm), and a distinct .segmented / .tabs control so sub-navigation never looks like a button (the core "buttons look like tabs" complaint). Documented in docs/CARDSPARKY_BUTTON_AUDIT_12_27_26.md.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Add the .btn/.btn--* + .segmented classes to the shared CSS with tokens (color, radius, height, focus ring).\n2. Build a tiny reference page/story showing every intent + size + the segmented control.\n3. Map the legacy classes (btn-save->primary, btn-cancel->secondary/ghost, btn-remove/void->danger) in the doc.\n4. Keep it CSS-var based so dark mode is a token swap later.\n5. Build, deploy, verify the reference renders.\nDone when: the button/segmented system exists in shared CSS with a reference and a documented migration map.',
  },
  {
    title: 'Migrate call sites to the new button/segmented system',
    description: '[rec] Mechanical, site-wide swap of the legacy button classes (btn-save 48x, btn-cancel 67x, and the long tail of one-offs) to the new .btn--* intents, and convert tab-like button rows to .segmented. Remove dead button classes. Biggest single consistency win.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 12, model: MODEL, impact: 4, effort: 4,
    plan: '1. Inventory call sites per the audit (grep btn-save/btn-cancel/one-offs).\n2. Swap to .btn + intent per the migration map; convert toolbar/tab rows to .segmented.\n3. Delete the dead one-off button classes once unused.\n4. Spot-check key pages (My Cards, Portfolio, eBay, Account) for regressions.\n5. Build, deploy, visual pass.\nDone when: call sites use the new system, one-off classes are gone, and no page regressed.',
  },
  {
    title: 'Global header: logo, live collection value, alerts bell, account menu',
    description: '[your direction] A persistent top bar on every signed-in screen: logo, a live collection-value chip (value + today/30d movement), an alerts bell with unread dot, an Upgrade affordance, and an account menu (Plans, Community, Tools, Settings, Admin for admins). This surfaces the collector\'s #1 question everywhere and starts de-cluttering the primary nav.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 14, model: MODEL,
    plan: '1. Build the header shell (sticky) using the new component system.\n2. Value chip from /api/mycards/summary (+ a movement figure from card_price_history where available).\n3. Account menu consolidating Plans/Community/Tools/Settings (+ Admin group for admins only).\n4. Wire the alerts bell to the unified alerts dropdown (separate task).\n5. Make it responsive (collapses on mobile).\n6. Build, deploy, verify on desktop + mobile widths.\nDone when: a persistent header shows live value + alerts + account menu across the app.',
  },
  {
    title: 'Global command-palette search (cards, sets, players, tools)',
    description: '[your direction] An always-present search in the header that jumps to any card, set, player, or tool/page (command-palette style, Cmd/Ctrl+K). Card sites are search-first; today you must navigate to Discover.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Build a command-palette overlay (keyboard + click), opened from the header search or Cmd/Ctrl+K.\n2. Index destinations: the user\'s cards (CardValue), sets (Set DBs), players, and app pages/tools.\n3. Debounced search with grouped results + keyboard nav.\n4. Route on select (incl. deep links to card detail once that ships).\n5. Build, deploy, verify.\nDone when: a global search jumps to cards/sets/players/tools from anywhere.',
  },
  {
    title: 'Unified alerts dropdown in the header',
    description: '[rec] One notifications surface in the header bell combining the Wishlist price-drop alerts and the Portfolio Investment Alerts (armed + triggered), replacing the two separate places. Impact: clarity + engagement; Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Aggregate armed + triggered alerts (wishlist_notifications + wishlist alert_enabled items) into one feed endpoint/shape.\n2. Render a header dropdown: triggers first, then armed/watching, with mark-read + deep links.\n3. Unread count drives the bell dot.\n4. Keep the Collection views as the management home; the bell is the quick view.\n5. Build, deploy, verify.\nDone when: the bell shows a unified, actionable alerts list with unread state.',
  },
  // ── Phase 2: information architecture ──
  {
    title: 'Collapse the primary nav to 5 areas + move secondary tabs into menus',
    description: '[your direction] Reduce the ~10 top tabs to Dashboard / Collection / Explore / Sell / Learn. Move Account, Plans/Upgrades, Community, Tools into the header account menu; keep the admin-only Research workbench (ADMIN_ONLY_TABS) in an admin menu, out of the customer nav. Preserve routes/deep-links with redirects.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL,
    plan: '1. Define the 5 primary areas + the account/admin menu contents in the nav config (AuthContext tabs/groups).\n2. Re-point existing tab keys into their new area/menu; keep role gating (admin Research) intact.\n3. Add redirects so old tab routes/bookmarks land in the right place.\n4. Update the mobile nav.\n5. Build, deploy, verify every old destination is still reachable.\nDone when: the top nav shows 5 areas, secondary items live in menus, and nothing is orphaned.',
  },
  {
    title: 'Merge the Collection area (Cards + Wishlist + Portfolio/P&L + Set Completion)',
    description: '[your direction] Bring everything "mine" under one Collection area with a segmented sub-nav: Cards (My Cards incl. Individual + the summary tabs), Wishlist, Portfolio & P/L, Set Completion. Individual Cards keeps all editing - visual/nav change only.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 14, model: MODEL,
    plan: '1. Create the Collection shell with a segmented sub-nav for the four sections (+ the existing My Cards sub-tabs under Cards).\n2. Move Wishlist, Portfolio/P&L, Set Completion under it (reuse existing components/endpoints).\n3. Fold Deal Finder in as a Wishlist action (already done) and Investment Alerts under Portfolio.\n4. Preserve routes with redirects.\n5. Build, deploy, verify each section works and totals reconcile.\nDone when: Cards/Wishlist/Portfolio/Set Completion live under one Collection area, fully functional.',
  },
  {
    title: 'Dashboard landing (value hero, movers, alerts, quick actions, activity)',
    description: '[your direction] Replace the current Home with a dashboard-first landing matching the mockup: collection value hero + sparkline, top movers (30d), price alerts, KPI strip, quick actions, recent activity, collection-by-sport. Keep the existing Home discovery sections (news/community/releases) accessible.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 12, model: MODEL,
    plan: '1. Build the dashboard grid (hero value + sparkline from card_price_history, movers, alerts, KPIs).\n2. Quick actions (Add, Refresh, Find deals, List on eBay, Export) using the component system.\n3. Recent activity feed + collection-by-sport.\n4. Fold the existing discovery sections (Market Movers/Community/Trending/New Releases/News) into a Discover strip or Explore.\n5. Build, deploy, verify data is live and owner-scoped.\nDone when: the landing is a dashboard showing value/movement/alerts/actions, with discovery still reachable.',
  },
  {
    title: 'Explore area: rename/regroup the customer-facing research tools',
    description: '[your direction] Group the customer-facing discovery/analytics under an "Explore" area (Set Explorer, Price Tracking, Market Indexes, Predictive Pricing, Search/Advanced, Analysis). Explicitly NOT the admin "Research" workbench, which stays admin-only - this removes the naming collision.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 4, model: MODEL,
    plan: '1. Create the Explore area + segmented sub-nav over the existing Discover/analysis pages.\n2. Keep the admin Research workbench separate (admin menu).\n3. Redirect old Discover routes.\n4. Build, deploy, verify.\nDone when: customer research tools live under Explore and admin Research is clearly separate.',
  },
  // ── Phase 3: growth / SEO ──
  {
    title: 'Card detail page per canonical URL',
    description: '[rec/gap] A real page for each card at a canonical URL: price-history chart (card_price_history), market/comps, grade tiers, and actions (add to collection/wishlist, list on eBay, share). This is the natural hub + share target and the unit SEO is built on. Impact: very high; Effort: high.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 3, est_hours: 16, model: MODEL, impact: 5, effort: 4,
    plan: '1. Define the canonical URL scheme (sport/set/card-slug or id) + route.\n2. Build the detail view: identity, images, price-history chart, grade tiers, comps, actions.\n3. Reuse CardPriceSearch/price endpoints + the collection/wishlist mutate actions.\n4. Wire the global search + tables to deep-link here.\n5. Build, deploy, verify a card renders with real data and actions.\nDone when: cards have shareable canonical pages with price history + actions.',
  },
  {
    title: 'SSR/prerender public pages + JSON-LD + sitemap',
    description: '[rec/gap] The app is a client-rendered SPA, so public pages (card/set/player/Learn) are near-invisible to search. Extend the Learn Hub prerender approach to render real HTML for public pages at build time (or SSR), emit JSON-LD, and generate a sitemap. The single biggest organic-growth lever. Impact: very high; Effort: high. May need an infra decision (prerender vs SSR given the Apache/static hosting).',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 3, est_hours: 16, model: MODEL, impact: 5, effort: 4,
    plan: '1. Decide SSR vs build-time prerender given the current API-only Node + Apache static hosting (prerender likely simplest; mirrors scripts/prerender-learn.js).\n2. Prerender card/set/player + Learn pages to static HTML with title/meta/canonical.\n3. Emit JSON-LD (Product/Article as appropriate) + generate sitemap.xml.\n4. Respect www->non-www canonical (already 301).\n5. Verify with Lighthouse/Rich Results on representative pages.\nDone when: public pages serve crawlable HTML + JSON-LD and a sitemap lists them.',
  },
  {
    title: 'Set & player crawlable landing pages',
    description: '[rec] Canonical, crawlable landing pages for sets and players (checklist, completion, notable cards, links to card detail) - SEO surface + navigation hubs. Builds on the card detail + SSR work. Impact: high; Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 8, model: MODEL, impact: 4, effort: 3,
    plan: '1. Define set/player URL scheme + routes.\n2. Build the landing views from the Set DBs (checklist, size, notable cards) linking to card detail.\n3. Include in prerender + sitemap + JSON-LD.\n4. Cross-link from Set Explorer and card detail.\n5. Build, deploy, verify.\nDone when: sets and players have crawlable canonical pages linked into the hub.',
  },
  // ── Phase 4: mobile / onboarding / a11y ──
  {
    title: 'Mobile-first responsive layouts across Collection',
    description: '[your direction] Most collecting happens on a phone, but the summary/Individual Cards tables are horizontal-scroll. Add responsive list/card layouts for small screens (extend the MobileWishlist pattern) across the Collection area. Impact: high; Effort: high.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 4, est_hours: 16, model: MODEL,
    plan: '1. Audit each Collection view on mobile widths.\n2. Replace horizontal-scroll tables with stacked card/list rows under a breakpoint (keep the matrix on desktop).\n3. Keep inline edit + key actions reachable on touch.\n4. Responsive header/nav behavior.\n5. Build, deploy, verify on real mobile widths.\nDone when: Collection is usable and clean on a phone, not a scrolled-off table.',
  },
  {
    title: 'First-run onboarding + empty states',
    description: '[rec] The app is dense; new users hit a wall. Add a short first-run flow (connect/set goals, add first card) and friendly empty states on each major view with a clear next action. Impact: medium-high (activation); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 8, model: MODEL, impact: 3, effort: 3,
    plan: '1. Design a lightweight first-run checklist (add first card, set a wishlist alert, explore).\n2. Add contextual empty states with a primary action per major view.\n3. Dismiss/complete state persisted per user.\n4. Build, deploy, verify as a fresh account.\nDone when: a new user has guided empty states + a first-run path.',
  },
  {
    title: 'Accessibility pass site-wide',
    description: '[rec] Extend the My Cards WCAG work (#1997) across the redesigned surfaces: semantic structure, focus management (header/menus/command palette/modals), contrast, keyboard access, ARIA on interactive widgets. Also helps SEO. Impact: medium; Effort: medium.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 8, model: MODEL, impact: 3, effort: 3,
    plan: '1. Audit the new header, nav, command palette, dashboard, and Collection with axe/Lighthouse.\n2. Fix focus order, roles, labels, contrast, keyboard traps.\n3. Re-audit to confirm.\n4. Build, deploy.\nDone when: the redesigned surfaces pass an a11y audit with no criticals.',
  },
  {
    title: 'Dark mode',
    description: '[rec] The CSS is already variable-based, so dark mode is mostly a token set + a toggle (persisted). Low effort, high perceived polish. Impact: medium; Effort: small.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'S', assignee: 'Eric', phase: 4, est_hours: 4, model: MODEL, impact: 3, effort: 2,
    plan: '1. Add a dark token set to the CSS variables.\n2. Add a theme toggle in the account menu, persisted (localStorage + prefers-color-scheme default).\n3. Audit contrast on key surfaces in dark.\n4. Build, deploy, verify toggle + persistence.\nDone when: a dark theme toggles cleanly and persists.',
  },
  {
    title: 'Card image uploader',
    description: '[rec] Publishing to eBay requires public HTTPS image URLs, and images make the tiles/detail pages feel like a real card platform. Add an uploader that stores images and returns public URLs. Impact: medium-high (unblocks listing + visuals); Effort: medium. May need a storage decision (host/CDN/S3-compatible).',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 8, model: MODEL, impact: 4, effort: 3,
    plan: '1. Decide storage (host public dir vs object storage/CDN) - confirm with the user.\n2. Add an upload endpoint + a picker in Add/Edit card and the listing form.\n3. Store the public URL on the card; use it in tiles/detail and eBay listing.\n4. Validate type/size; enforce alt text.\n5. Build, deploy, verify upload -> render -> eBay listing uses it.\nDone when: a card image can be uploaded and used in tiles, detail, and eBay listings.',
  },
  // ── Phase 5: engagement / perf / cleanup ──
  {
    title: 'Notifications center + weekly collection digest email',
    description: '[rec] A full notifications center (page) plus an opt-in weekly email ("your collection moved +$X; 2 wishlist cards hit target"). Reuses the existing newsletter plumbing. Impact: medium (retention); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 5, est_hours: 8, model: MODEL, impact: 3, effort: 3,
    plan: '1. Build a notifications center page (history of alerts/triggers/activity) from the unified alert feed.\n2. Add a weekly digest job summarizing value change + alert hits, sent via the newsletter pipeline.\n3. Preferences (opt-in/out, cadence).\n4. Build, deploy, verify a digest renders for a test account.\nDone when: users have a notifications center and can opt into a weekly digest.',
  },
  {
    title: 'Perf: throttle KPI-snapshot writes + profile large-collection views',
    description: '[rec] The Individual Cards list writes a KPI snapshot (recordKpiSnapshot) on every list fetch - write amplification for users who page/filter a lot (flagged in docs/MYCARDS_REVIEW_12_27_26.md). Throttle to once/day per (owner,sport) or move to the refresh action, and profile the big summary views. Impact: medium; Effort: small.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 5, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Gate recordKpiSnapshot to once/day per (owner,sport) or move it to explicit refresh.\n2. Profile All Card/Player/Purchase summaries on a large collection; confirm server-side aggregation stays efficient.\n3. Build, deploy, verify snapshot volume drops and views stay correct.\nDone when: list fetches no longer write a snapshot each time and large views stay fast.',
  },
  {
    title: 'Trust signals: price freshness + source everywhere',
    description: '[rec] Extend the honest "as of / source" labeling already added to Predictive Pricing and Market Indexes to every value display (My Cards value, Portfolio, card detail): show when a price was last refreshed and from which source. Impact: medium (trust); Effort: small.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'S', assignee: 'Eric', phase: 5, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Standardize a "as of <date> - <source>" label component.\n2. Apply to card value, Portfolio totals, card detail, summaries (using price_checked_at + mapped source).\n3. Build, deploy, verify labels reflect real timestamps/sources.\nDone when: value displays consistently show freshness + source.',
  },
  {
    title: 'Prune phase6 setup scripts so dropped vestigial tables cannot return',
    description: '[rec] The 8 empty vestigial tables were dropped (card_valuations, card_valuation_history, competitor_listings, competitor_monitoring, competitor_monitoring_log, competitor_price_history, demand_forecast, demand_forecasts). The Denick phase6 setup scripts (create-phase6-tables.js, run-phase6-migration.js, verify-phase6-complete.js) still create/expect them. Remove those entries so a re-run cannot recreate the dead tables. Impact: low (hygiene); Effort: tiny.',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'XS', assignee: 'Eric', phase: 5, est_hours: 1.5, model: MODEL, impact: 2, effort: 1,
    plan: '1. Remove the 8 dropped tables from create-phase6-tables.js and run-phase6-migration.js, and from verify-phase6-complete.js expectations.\n2. Confirm no runtime code referenced them (already verified).\n3. Commit in the Denick repo.\nDone when: the phase6 scripts no longer recreate/expect the dropped tables.',
  },
]
function assertTasks(tasks) { tasks.forEach((t, i) => { const m = []; if (!t.assignee) m.push('assignee'); if (!t.model) m.push('model'); if (t.est_hours == null) m.push('est_hours'); if (m.length) throw new Error(`Task #${i + 1} "${t.title}" missing: ${m.join(', ')}`) }) }
async function main() {
  try {
    assertTasks(TASKS)
    const { id } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${id}: ${PROJECT.name}`)
    let n = 0, h = 0
    for (const t of TASKS) { await api('/pt/tasks', { ...t, project_id: id }); n++; h += Number(t.est_hours) || 0; console.log(`  + P${t.phase} ${t.title}`) }
    console.log(`Done - ${n} tasks, ${h}h human est`)
  } catch (e) { console.error('Error:', e.message); process.exit(1) }
}
main()
