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
  name: `CardSparky eBay Manager + Cross-Tool Cleanup ${DATE}`,
  description: 'eBay Manager overhaul plus a batch of cross-tool cleanup and data-source items from a full walkthrough (idea bucket 330-366). Scoped to NEW work and real bugs - several asks were pure data-source questions answered during planning (no task): Wishlist Refresh Prices pulls live from SportsCardsPro (sportscardspro_id) or PriceCharting (pricecharting_id) by sport; Portfolio Benchmarking, Market Indexes, Predictive Pricing, and Discover Price Tracking all read IndCards.card_price_history (card_id, owner, ungraded_price, recorded_at) snapshots plus set-level price_history. Review found the real causes of the eBay "Failed to fetch" errors: Inventory and Orders managers never send the required owner param (backend 400s even when eBay is connected); the Listings Templates tab calls /api/ebay/listings/templates which was deliberately removed (eBay has no template/draft API); eBay GET handlers return a raw 500 instead of a clean not-connected state. Decisions from approval: keep as ONE phased project; rebuild Templates as DB-backed local reusable listing templates that feed Create Listing/Drafts; remove the Tools Card Database tab (redundant with Set Explorer); merge Deal Finder into Wishlist; the production OAuth round-trip verification is Manual. Phases: P1 fix broken eBay tabs, P2 eBay review + listing completeness + pricing/promotions spikes, P3 modern UI across eBay sub-tabs, P4 Tools + Wishlist, P5 Portfolio + Discover + Account. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  // ── Phase 1: eBay Manager — fix what's broken ──
  {
    title: 'Fix eBay Inventory "Failed to fetch" — send owner to inventory + stats',
    description: 'InventoryManager.jsx fetches /api/ebay/inventory and /api/ebay/inventory/stats with NO owner query param, but the backend resolveEbayUser() requires owner and returns 400, so the tab shows "Failed to fetch inventory/statistics" even when eBay is connected. Pass the signed-in owner on every inventory call. Confirm what the stats panel shows (item counts, low-stock) and that Refresh pulls the connected seller\'s eBay inventory (not CardSparky My Cards).',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. In InventoryManager.jsx, resolve the current owner (same source used by Pricing/Dashboard) and append ?owner= to /inventory, /inventory/stats, and the item CRUD calls.\n2. Verify the backend returns data for a connected seller.\n3. Add a clear empty state when the seller has no eBay inventory.\n4. Confirm Statistics shows total items, quantity, and low-stock; Refresh re-pulls eBay inventory.\n5. Build (npx vite build), deploy, test on cardsparky.com with a connected account.\nDone when: Inventory loads, Statistics and Refresh succeed (no "Failed to fetch") for a connected seller, and an empty state shows otherwise.',
  },
  {
    title: 'Fix eBay Orders "Failed to fetch statistics" — send owner to orders + stats',
    description: 'OrderManager.jsx fetches /api/ebay/orders and /api/ebay/orders/stats/30 with no owner param, so the backend 400s and the tab shows "Failed to fetch statistics". Order stats = order counts by status and top buyers over the last 30 days, from the connected seller\'s eBay orders (Fulfillment API). Pass owner on all order calls.',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. In OrderManager.jsx, append ?owner= to /orders, /orders/stats/30, order detail, and fulfillment calls.\n2. Verify order list + stats return for a connected seller.\n3. Add an empty/not-connected state.\n4. Confirm the data source (eBay Fulfillment API via EbayOrderService) in a short note.\n5. Build, deploy, verify on cardsparky.com.\nDone when: Orders and Order Statistics load without "Failed to fetch" for a connected seller.',
  },
  {
    title: 'Rebuild Listings Templates as DB-backed reusable listing templates',
    description: 'The Templates tab calls /api/ebay/listings/templates, which was deliberately removed (eBay has no server-side template/draft resource) - hence "Failed to fetch templates". Per approval, rebuild Templates as LOCAL reusable listing presets stored in our MySQL (IndCards), that pre-fill the Create Listing form and can seed a Draft. This answers 355/356: data lives in our DB and works in conjunction with Create Listing/Drafts.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 7, model: MODEL,
    plan: '1. Create ebay_listing_templates (owner, name, title_pattern, description, condition, category, aspects JSON, price, quantity, created/updated) in IndCards; idempotent create.\n2. Implement owner-scoped CRUD: GET/POST/PUT/DELETE /api/ebay/listings/templates (with owner).\n3. Rewire ListingManager Templates view to the new endpoints (pass owner).\n4. Add "Use template" -> prefills the Create Listing form; and save-as-template from a draft/listing.\n5. Ensure template fields cover trading-card needs (ties to the Create Listing form task).\n6. Build, deploy, verify create/list/use/delete round-trips.\nDone when: Templates loads (no error), a template can be created, used to prefill Create Listing, and deleted; data persists in ebay_listing_templates.',
  },
  {
    title: 'Harden eBay GET handlers to return a clean "not connected" state',
    description: 'The eBay inventory/orders/stats GET handlers catch errors as res.status(500).json({error}) even when the cause is EBAY_NOT_CONNECTED / EBAY_SELLER_NOT_READY, so the UI shows a scary "Failed to fetch" instead of a "connect your eBay account" prompt (the draft-publish handler already does this correctly with a 409 + connectUrl). Make the GET handlers surface the connection state cleanly.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. In the inventory/orders/stats handlers, detect err.code EBAY_NOT_CONNECTED / EBAY_SELLER_NOT_READY and return 409 with { code, connectUrl } like the publish handler.\n2. In the frontend managers, render a "Connect your eBay account" CTA on that code instead of a generic error.\n3. Keep genuine 500s for unexpected errors.\n4. Build, deploy, verify a disconnected account shows the connect prompt, not "Failed to fetch".\nDone when: a not-connected seller sees a connect CTA across Inventory/Orders/Dashboard rather than an error.',
  },
  // ── Phase 2: eBay Manager — review, wiring, listing completeness ──
  {
    title: 'Spike: full eBay Manager codebase review (system issues + selling-API completeness)',
    description: 'Full review of the eBay Manager stack (server.js inline /api/ebay/* routes + src/services/ebay*.js + the 6 frontend components) for system issues, and confirm all APIs needed to SELL trading cards on eBay are present (OAuth scopes, Inventory, Offer, Publish, Fulfillment, Taxonomy/category, image requirements, policies). Produce findings + prioritized follow-ups.',
    type: 'Spike', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 5, effort: 3,
    plan: '1. Map every /api/ebay/* route, the service it calls, and its eBay API dependency.\n2. Check OAuth scopes vs what selling needs (sell.inventory, sell.account, sell.fulfillment).\n3. Verify the inventory->offer->publish flow, category/taxonomy lookup, and image URL requirement.\n4. Note gaps (missing policies, fulfillment, returns, business policies) and any dead/duplicated code.\n5. Walk the review lenses (auth, error handling, owner scoping, breaking changes).\n6. Write docs/EBAY_MANAGER_REVIEW_<date>.md with findings and follow-up tasks.\nDone when: a review doc exists listing concrete system issues and the selling-API gap checklist.',
  },
  {
    title: 'Verify eBay Manager end-to-end wiring incl. production OAuth round-trip',
    description: 'Confirm the whole eBay Manager works against the live eBay seller account: OAuth connect/disconnect/status, list/push a card, inventory/orders read, pricing/promotions persist. This completes the still-unfinished task 2366 (production OAuth round-trip + write-backs). Marked Manual because it needs a one-time live eBay seller login.',
    type: 'Spike', status: 'Manual', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Run the production OAuth login flow and confirm /api/ebay/oauth/status shows connected.\n2. Push a test card listing through inventory->offer->publish; confirm it appears on eBay.\n3. Read back inventory + orders for the connected account.\n4. Verify pricing rule + promotion persistence.\n5. Record any RuName/scope/policy config needed in the eBay developer portal.\nDone when: a live round-trip (connect -> list -> read -> withdraw) is confirmed and any config steps are documented. MANUAL: requires live eBay seller login.',
  },
  {
    title: 'Complete the Create Listing form for trading cards (graded/raw, grader, grade, cert)',
    description: 'The user expected grading fields in the manual Create Listing form. When listing from a card, buildCardListingFields maps GradingCompany/Grade/etc., but the manual form likely lacks explicit trading-card fields. Add graded-vs-raw, grading company, grade, cert number, and card aspects (sport, year, set, player, parallel, rookie) so a correct eBay listing can be built without starting from a card.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Review the Create Listing form fields vs buildCardListingFields (src/services/cardToEbay.js) and eBay trading-card item aspects/category.\n2. Add graded/raw toggle; when graded, show grader + grade + cert number.\n3. Add card aspect fields (sport, year, set, player/character, card number, parallel, rookie).\n4. Map these into the draft aspects + title so publish produces a valid eBay trading-card listing.\n5. Keep prefill-from-card and prefill-from-template working.\n6. Build, deploy, verify a graded and a raw listing both publish (or validate) correctly.\nDone when: the Create Listing form captures graded/raw + grading + card aspects and feeds them into the draft/publish flow.',
  },
  {
    title: 'Spike: eBay Pricing Rules — storage + whether they apply on eBay',
    description: 'Answer 364: where a new price rule is stored and whether it actually does anything on eBay. Rules persist to MySQL (per task 2363). Determine if any job applies them (a repricer) or if they are local-only metadata, and recommend how to make them effective (scheduled repricing via the eBay Offer update API).',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Trace POST /api/ebay/pricing/rules and the table it writes.\n2. Search for any job/cron that reads rules and updates eBay offers.\n3. Document the current behavior (stored vs applied).\n4. Recommend a repricing approach (apply rules to active offers on a schedule) with effort.\n5. Write findings + a follow-up task if we want rules to take effect on eBay.\nDone when: a short note states where rules live and whether/how they affect eBay, with a recommendation.',
  },
  {
    title: 'Spike: eBay Promotions — storage + whether they push to eBay',
    description: 'Answer 366: where promotions are stored and whether they push back to eBay. Promotions persist to MySQL (task 2363). Determine if they are sent to the eBay Marketing API (promotions/markdowns) or local-only, and recommend how to make them real.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Trace POST /api/ebay/pricing/promotions and its table.\n2. Check for any eBay Marketing API integration (promotion create/markdown).\n3. Document current behavior (stored vs pushed).\n4. Recommend the Marketing API path to actually run promotions on eBay, with effort + scope caveats.\n5. Write findings + a follow-up task if desired.\nDone when: a short note states where promotions live and whether/how they reach eBay, with a recommendation.',
  },
  // ── Phase 3: eBay Manager — modern UI ──
  {
    title: 'Modernize eBay Dashboard "eBay Overview" header',
    description: 'Request 346: the Dashboard header (eBay Overview) needs a more modern look. Keep the existing connection gating and stats; restyle the header/summary cards to the current design system.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan: '1. Restyle the eBay Overview header and summary cards (spacing, type, color tokens) in EbayDashboard.jsx.\n2. Keep the "eBay not connected" and low-stock states.\n3. Ensure responsive layout.\n4. Build, deploy, verify.\nDone when: the Dashboard header looks modern and consistent, with states intact.',
  },
  {
    title: 'Modernize eBay Inventory tab (remove title, sleek Add Item/Statistics/Refresh)',
    description: 'Requests 348: remove the redundant "eBay Inventory Manager" h1 (the sub-tab already says Inventory), and modernize the Add Item / Statistics / Refresh controls (smaller, sleeker toolbar).',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan: '1. Remove the "eBay Inventory Manager" heading in InventoryManager.jsx.\n2. Convert Add Item / Statistics / Refresh into a compact modern toolbar.\n3. Keep actions wired (incl. the owner fix).\n4. Build, deploy, verify.\nDone when: the title is gone and the toolbar is modern and sized down.',
  },
  {
    title: 'Modernize eBay Listings tab (remove title, modern Drafts/Templates/+New)',
    description: 'Requests 351/352: remove the "eBay Listing Manager" h1 and modernize the Drafts / Templates / + New Listing controls (they are too big). Note: "+ New Listing" and "Create Listing" are the same action (the create view) - make that clear in the UI.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan: '1. Remove the "eBay Listing Manager" heading in ListingManager.jsx.\n2. Modernize the Drafts/Templates/+New toolbar (smaller, consistent).\n3. Make +New Listing clearly the same as Create Listing (single entry point).\n4. Build, deploy, verify.\nDone when: title removed, controls modern/compact, create entry unambiguous.',
  },
  {
    title: 'Modernize eBay Orders tab (remove title, modern Statistics/Refresh)',
    description: 'Requests 358/359: remove the "eBay Order Manager" h1 and modernize the Statistics / Refresh controls.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan: '1. Remove the "eBay Order Manager" heading in OrderManager.jsx.\n2. Modernize the Statistics/Refresh toolbar.\n3. Keep actions wired (incl. the owner fix).\n4. Build, deploy, verify.\nDone when: title removed and toolbar modernized.',
  },
  {
    title: 'Modernize eBay Pricing & Promotions tabs (remove titles + redundant labels)',
    description: 'Requests 362/363/365: remove the "eBay Pricing & Promotion Manager" h1, remove the redundant "Price Rules" label next to the + New Rule button, and remove the redundant "Promotions" label next to the New Promotion button; modernize both toolbars.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 4, model: MODEL,
    plan: '1. Remove the manager h1 in PricingManager.jsx.\n2. Remove the redundant "Price Rules" and "Promotions" section labels next to the +New buttons.\n3. Modernize both toolbars/cards.\n4. Keep rule/promotion CRUD wired.\n5. Build, deploy, verify.\nDone when: titles/redundant labels gone and both sections look modern.',
  },
  // ── Phase 4: Tools & Wishlist ──
  {
    title: 'Remove Tools > Card Database tab (redundant with Set Explorer)',
    description: 'Request 330: Card Database duplicates Set Explorer - remove the tab. Take out the nav entry and the page; redirect any lingering route/links to Set Explorer so nothing 404s.',
    type: 'Change Request', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 4, est_hours: 3, model: MODEL,
    plan: '1. Remove the Card Database tab from the Tools nav/tab list.\n2. Remove or retire the Card Database page component.\n3. Redirect its route to Set Explorer (avoid dead links/bookmarks).\n4. Check for internal links pointing at Card Database and repoint them.\n5. Build, deploy, verify the tab is gone and old links land on Set Explorer.\nDone when: Card Database no longer appears and its route redirects to Set Explorer.',
  },
  {
    title: 'Merge Deal Finder into Wishlist',
    description: 'Request 331: Deal Finder scans the Wishlist against eBay, so it belongs with the Wishlist. Add it as a "Find Deals" button/section within Wishlist and retire the standalone Tools > Deal Finder tab. Reuse the existing /api/tools/deal-finder logic and the affiliate-tracked eBay links.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 5, model: MODEL,
    plan: '1. Add a "Find Deals" action/section in the Wishlist view that calls /api/tools/deal-finder for the owner.\n2. Render results inline (reuse the deal-card UI + ebayAffiliateUrl links).\n3. Remove the Deal Finder tab from Tools (redirect route to Wishlist).\n4. Keep the empty/hint states (add cards to wishlist).\n5. Build, deploy, verify deals show within Wishlist and the Tools tab is gone.\nDone when: Deal Finder runs inside Wishlist and the standalone Tools tab is retired.',
  },
  {
    title: 'Wishlist: modernize the totals summary row (colors + sizing)',
    description: 'Request 332: the Wishlist "total cards / current value / etc." row has dated colors and oversized cards. Restyle it to a compact modern summary strip using the design-system tokens.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 4, est_hours: 3, model: MODEL,
    plan: '1. Locate the Wishlist summary row component.\n2. Restyle to a compact modern stat strip (smaller cards, muted palette, consistent tokens).\n3. Ensure responsive wrap.\n4. Build, deploy, verify.\nDone when: the summary row is smaller, modern, and color-consistent.',
  },
  {
    title: 'Wishlist: convert card grid to a compact matrix/table',
    description: 'Request 333: switch the Wishlist from big cards to a matrix/table for a cleaner, denser view. Columns like card, sport, target vs current price, delta, alert toggle, actions. Keep price refresh and alert controls accessible per row.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 6, model: MODEL,
    plan: '1. Design the matrix columns (card, sport, target, current, delta%, alert, actions).\n2. Replace the card grid with a responsive table/matrix.\n3. Keep per-row refresh-price and alert toggle wired.\n4. Preserve sorting/filtering; add sensible defaults.\n5. Make it responsive (stack on mobile).\n6. Build, deploy, verify parity with the old card view.\nDone when: Wishlist renders as a clean matrix with all per-card actions intact.',
  },
  {
    title: 'Fix Investment Alerts not firing/surfacing + document the price-drop check',
    description: 'Request 338: alerts are enabled on a card but nothing shows. Alerts live in the Wishlist alert engine (routes/wishlist.js): a crossing fires when alert_enabled && current <= target && (prev == null || prev > target), or on a percent drop (alert_pct), evaluated during price refresh (interactively or via scripts/wishlist-price-refresh.mjs on a cron). Likely causes: the refresh cron is not scheduled (prices never update, so no crossing), the card was already below target when the alert was set (no transition to "cross"), or crossings are recorded but not surfaced in the UI. Diagnose and fix so a real price drop produces a visible alert.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 6, model: MODEL,
    plan: '1. Confirm whether scripts/wishlist-price-refresh.mjs is scheduled (LaunchAgent/cron) and actually writing card_price_history + refreshing current_price.\n2. Review the crossing logic; handle the "already below target" case (alert on state, not only on transition) if that matches user intent.\n3. Trace where a fired alert is stored and whether the UI/notifications surface it; wire a visible Investment Alerts list/badge.\n4. Test: set an alert, simulate a price at/under target, confirm an alert appears.\n5. Document the check (source table, trigger, schedule) for the user.\n6. Build, deploy, verify end to end.\nDone when: enabling an alert and hitting the target produces a visible alert, and the mechanism is documented.',
  },
  // ── Phase 5: Portfolio, Discover & Account ──
  {
    title: 'Portfolio Dashboard: modernize the Total Cards summary row (colors + sizing)',
    description: 'Request 335: the Portfolio Dashboard "Total Cards" row has dated colors and oversized cards - clean it up to match the modern design system (compact stat strip), consistent with the Wishlist summary restyle.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 5, est_hours: 3, model: MODEL,
    plan: '1. Locate the Portfolio Dashboard summary/Total Cards row.\n2. Restyle to a compact modern stat strip with consistent tokens.\n3. Keep the real figures (from the CardValue-based dashboard) intact.\n4. Build, deploy, verify.\nDone when: the Total Cards row is smaller, modern, and color-consistent.',
  },
  {
    title: 'My Set Completion Analysis: convert cards to a matrix',
    description: 'Request 336: switch My Set Completion Analysis from cards to a matrix for a denser, cleaner view (set, owned/total, completion %, missing, actions). Keep the real completion figures.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 5, est_hours: 5, model: MODEL,
    plan: '1. Design matrix columns (set, sport, owned/total, completion %, value, View Set).\n2. Replace the card layout with a responsive table/matrix.\n3. Preserve the real set-completion computation and View Set action.\n4. Add sort by completion/value.\n5. Build, deploy, verify.\nDone when: Set Completion renders as a matrix with accurate figures and working actions.',
  },
  {
    title: 'Market Indexes: improvements on the price-snapshot data',
    description: 'Request 339 (improvements). Data source is confirmed: IndCards.card_price_history snapshots (+ set-level price_history). Propose and build improvements: more/standard indexes (by sport, by era, by grade tier), better handling of sparse snapshots, clearer trend windows, and labeling of methodology.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 5, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Review the current Market Indexes computation and its card_price_history inputs.\n2. Add index segments (sport / era / grade tier) and a documented methodology.\n3. Handle sparse/gappy snapshots (interpolation or min-sample guard).\n4. Add selectable trend windows (30/90/365d).\n5. Build, deploy, verify indexes render with real snapshot data.\nDone when: Market Indexes show segmented, documented indexes driven by real snapshots.',
  },
  {
    title: 'Predictive Pricing: improvements on the trend model',
    description: 'Request 340 (improvements). Data source confirmed: IndCards.card_price_history. Improve the prediction: better trend/regression, a confidence indicator, coverage of more of the user\'s mapped cards, and a clear "based on N snapshots over M days" note so it is honest about data sufficiency.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 5, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Review the current Predictive Pricing computation (trend from card_price_history).\n2. Improve the model (e.g. linear/robust trend) and add a confidence/low-data flag.\n3. Expand coverage to the user\'s mapped cards with enough history.\n4. Surface "based on N snapshots / M days" transparency.\n5. Build, deploy, verify predictions render with real data and honest low-data states.\nDone when: Predictive Pricing shows improved, confidence-labeled estimates from real snapshots.',
  },
  {
    title: 'Account: rename "Premium" to "Plans/Upgrades"',
    description: 'Request 343: rename the Account > Premium tab/label to "Plans/Upgrades" across nav, headings, and any route label. Copy/behavior otherwise unchanged.',
    type: 'Change Request', status: 'Backlog', priority: 'Low', shirt_size: 'XS', assignee: 'Eric', phase: 5, est_hours: 1.5, model: MODEL,
    plan: '1. Find the "Premium" nav item, tab label, and headings under Account.\n2. Rename to "Plans/Upgrades" (keep route stable or redirect if the path changes).\n3. Grep for other user-facing "Premium" tab references and update consistently.\n4. Build, deploy, verify the tab reads "Plans/Upgrades".\nDone when: the Account tab shows "Plans/Upgrades" with no leftover "Premium" label.',
  },
  {
    title: 'Verify Discover Analysis admin-gating + document Price Tracking source',
    description: 'Requests 341/342. Confirm whether Discover > Analysis is admin-only (and make the gating explicit/correct if not), and document that Discover > Price Tracking reads owner-scoped IndCards.card_price_history. Small verification + doc, with a fix only if the gating is wrong.',
    type: 'Spike', status: 'Backlog', priority: 'Low', shirt_size: 'S', assignee: 'Eric', phase: 5, est_hours: 2, model: MODEL, impact: 2, effort: 1,
    plan: '1. Locate the Discover Analysis page and check any role/admin gating.\n2. Decide intended visibility (admin-only vs all) and make the gate explicit if needed.\n3. Confirm Price Tracking reads card_price_history (owner-scoped) and note it.\n4. If gating is wrong, fix it; otherwise document the current, correct behavior.\n5. Build/deploy only if a code change was needed.\nDone when: the Analysis visibility is confirmed/correct and the Price Tracking source is documented.',
  },
]
function assertTasks(tasks) { tasks.forEach((t, i) => { const m = []; if (!t.assignee) m.push('assignee'); if (!t.model) m.push('model'); if (t.est_hours == null) m.push('est_hours'); if (m.length) throw new Error(`Task #${i + 1} "${t.title}" missing: ${m.join(', ')}`) }) }
async function main() {
  try {
    assertTasks(TASKS)
    const { id } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${id}: ${PROJECT.name}`)
    let n = 0
    for (const t of TASKS) { await api('/pt/tasks', { ...t, project_id: id }); n++; console.log(`  + task ${n}: ${t.title}`) }
    console.log(`Done - ${n} tasks`)
  } catch (e) { console.error('Error:', e.message); process.exit(1) }
}
main()
