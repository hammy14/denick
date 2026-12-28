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
  name: `CardSparky Card Catalog & Set Ownership ${DATE}`,
  description: 'Build the card-level catalog (per-sport Cards tables, Baseball/2019 Topps set 64488 is the pilot: 700 cards) and tie it to user collections (IndCards.CardValue), so pricing runs once per catalog card and set completion is exact. Design locked with the user: (1) CardValue gets catalog_card_id -> Cards.id + set_id (nullable, DUAL-MODE: linked cards derive identity + grade-tier price from Cards, unlinked cards keep local fields so the existing ~43k cards never break); (2) card checklist + pricing come from SportsCardsPro (sports) / PriceCharting (non-sports), routed by the SPORTS_CARDPRO split exactly like the current price search; (3) Cards stores current price (SCP/PC) AND eBay prices (avg/median/count); (4) every <Sport>Sets table gets a catalog_status "cards done" flag; (5) a set_source_map persists each set\'s SportsCardsPro console / TCDB id / Beckett URL so naming drift is a one-time confirm; (6) the Set-card Importer writes to a staging table + editable review grid before committing to Cards (nothing writes Cards directly); (7) Individual Cards keeps its on-demand per-card price checks unchanged. Scale: don\'t build the universe (~500k+ set rows across sports) - demand-driven backfill of the ~2,845 sets users actually own, expanding on new mappings. Admin tools (Set Catalog Sync, Set-card Importer) live in Admin -> Research. Community "set ownership" stats are DEFERRED until there is a real multi-user base (today all 43k cards are owner=Eric). Pricing stays on the per-sport Cards tables + card_price_history; no separate pricing DB. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  // ── Phase 1: source access + set-level catalog ──
  {
    title: 'Spike: source-access feasibility (SCP/PC card lists + TCDB/Beckett set lists)',
    description: '[rec] Confirm what each source can actually give us before building on it. PRIMARY card checklist + pricing = SportsCardsPro (sports) / PriceCharting (non-sports), routed by the SPORTS_CARDPRO list exactly like the existing price search — verify the "products in a set/console" retrieval, its pagination/result caps, and API quota impact. SET-LEVEL discovery = Beckett + TCDB public set listings (no clean APIs -> light cached scrape; confirm retrievability, naming-drift, and ToS/rate limits). Write findings; this gates Phases 2-3.',
    type: 'Spike', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL, impact: 5, effort: 3,
    plan: '1. Via the existing SCP/PC integration, test pulling all products for a known set (e.g. 2019 Topps) — pagination, caps, base-vs-parallel, fields returned, calls consumed.\n2. Test TCDB + Beckett public SET-list pages for a sport+year — retrievability, naming vs our <Sport>Sets, ToS/rate.\n3. Document routing (SCP for sports, PC for non-sports) and quota/caching strategy.\n4. Write docs/CARD_CATALOG_SOURCES_<date>.md with go/no-go per source + the reconcile approach.\nDone when: a findings doc states, per source, what we can pull, limits, and the recommended pipeline.',
  },
  {
    title: 'Data model: set_source_map + catalog_status flag on every <Sport>Sets table',
    description: '[your ask] Add a catalog_status flag ("none/base/full/verified" — i.e. which sets have had their cards done) to EVERY sport Sets table (BaseballSets, BKSets, …, Soccer Sets), so coverage is tracked per set. Add a set_source_map (per sport) mapping a Sets row to its SportsCardsPro console / PriceCharting id / TCDB id / Beckett URL, so naming drift is resolved once and persisted.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. ALTER each <Sport>Sets table: add catalog_status VARCHAR default "none" + cards_done_at DATETIME NULL (idempotent ADD COLUMN .catch).\n2. Create set_source_map (sport, set_id, scp_console, pc_id, tcdb_id, beckett_url, confirmed_by, updated_at) — per sport DB or one shared map keyed by (sport,set_id).\n3. Backfill set_source_map where ids are already derivable.\n4. Verify columns exist across all sport DBs.\nDone when: every <Sport>Sets has catalog_status and a set_source_map exists.',
  },
  {
    title: 'Set Catalog Sync (Admin>Research): keep the master set list current',
    description: '[your ask] Admin tool in Research that reconciles the set lists from Beckett + TCDB + SportsCardsPro/PriceCharting against <Sport>Sets via set_source_map, and surfaces a diff (new sets to add / sets missing from a source / naming conflicts to confirm / catalog coverage). Confirming an item updates <Sport>Sets + the source map. Keeps the set universe accurate as new products release.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 12, model: MODEL,
    plan: '1. Per sport+year, pull set lists from the sources proven in the spike.\n2. Reconcile vs <Sport>Sets using set_source_map (year + normalized name); classify new / missing / conflict / matched.\n3. Build the diff dashboard in Research with confirm/merge actions.\n4. On confirm: upsert <Sport>Sets + write set_source_map; show catalog_status coverage.\n5. Cache source pulls; throttle; admin-only (role-gated).\nDone when: an admin can review new/changed sets across 3 sources and update the catalog with one confirm, drift resolved via the map.',
  },
  // ── Phase 2: Set-card Importer (card-level) ──
  {
    title: 'card_import_staging holding table + batch model',
    description: '[your ask] A staging table the importer writes to (never Cards directly). Tagged by import_batch_id per set/run, holding the pulled card rows + reconciliation state, so the review grid can be edited and only approved rows commit to Cards.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan: '1. Create card_import_staging (batch_id, sport, set_id, number, name, team, card_type, variation, scp_id, pc_id, prices JSON, source_flags, include TINYINT, status).\n2. Batch metadata (who/when/set/source/counts).\n3. Indexes on (batch_id), (set_id).\nDone when: staging exists and an import can populate a batch without touching Cards.',
  },
  {
    title: 'Set-card Importer backend (SCP/PC routed by sport)',
    description: '[your ask] Given a set, resolve its SportsCardsPro console (sports) or PriceCharting id (non-sports) via set_source_map, pull all products (paginated, de-duped), and write them to card_import_staging with base-vs-parallel detection and reconciliation flags. Routing mirrors the price search (SPORTS_CARDPRO split).',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 14, model: MODEL,
    plan: '1. Resolve set -> SCP/PC source id (from set_source_map; prompt to map if missing).\n2. Page through the products for that set; normalize number/name/variation; flag base vs parallel/insert.\n3. Optional TCDB cross-check for completeness (flag cards present in one source only).\n4. Write rows to card_import_staging under a new batch; throttle + respect quota.\n5. Return batch summary (pulled / matched / gaps).\nDone when: importing a set fills a staging batch from the correct source with reconciliation flags.',
  },
  {
    title: 'Set-card Importer review/edit grid + commit to Cards (Admin>Research)',
    description: '[your ask] The editable holding grid: edit any field, include/exclude rows, add cards a source missed, see reconciliation flags (in SCP/PC, in TCDB, mismatch). Commit upserts approved rows into the per-sport Cards table (key set_id+Number+Variation) and flips the set catalog_status. Nothing reaches Cards until you approve.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 12, model: MODEL,
    plan: '1. Build the grid in Research over card_import_staging (inline edit, include/exclude, add row, bulk base-only toggle).\n2. Show reconciliation state per row.\n3. Commit: idempotent upsert into Cards (set_id, Number, Variation), set_id stamped; update <Sport>Sets.catalog_status + cards_done_at.\n4. Keep the batch for audit/rollback; re-import updates staging, not Cards.\nDone when: an admin can curate a staged set and commit it to Cards, with the set marked done.',
  },
  {
    title: 'Demand-driven backfill over the ~2,845 owned sets',
    description: '[your ask] Run the importer across the sets users actually own first (~2,845 distinct across 15 sports from CardValue), not the ~500k-row set universe. Auto-queue a set for import when a user maps a card into an uncovered set. Keeps rows + API usage bounded to what is collected.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL,
    plan: '1. Derive the distinct owned sets from CardValue (Sport+Year+Card).\n2. Queue + run imports for those sets (admin-paced, throttled).\n3. Hook the add/map-card flow to enqueue a set whose catalog_status is "none".\n4. Progress view of coverage by sport.\nDone when: owned sets are catalogued and new mappings auto-queue their set.',
  },
  // ── Phase 3: catalog pricing + tie into collections ──
  {
    title: 'Cards pricing: current SCP/PC price + eBay prices on the catalog',
    description: '[your ask #8] Make Cards the single place pricing lives: store current price from SportsCardsPro/PriceCharting (routed by sport) AND eBay prices (active-listing avg/median/count). Add eBay price columns to Cards; build a per-set refresh that updates the catalog once (not per owned copy), writing a card_price_history point.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 7, model: MODEL,
    plan: '1. Add eBay columns to Cards (ebay_avg_price, ebay_median_price, ebay_active_count, ebay_checked_at) alongside the existing SCP/PC tier columns.\n2. Per-set refresh job: update SCP/PC current prices (routed) + eBay active-listing stats for each catalog card; write card_price_history.\n3. Throttle + schedule; reuse the existing price + eBay-search services.\nDone when: Cards holds current SCP/PC + eBay prices and a per-set refresh updates them once for all owners.',
  },
  {
    title: 'CardValue <-> Cards link: add catalog_card_id + set_id, backfill',
    description: '[your ask] Add catalog_card_id (-> Cards.id) + set_id to CardValue (nullable, additive). Backfill by matching existing CardValue.sportscardspro_id/pricecharting_id -> Cards where the catalog is populated, linking existing cards automatically without breaking anything.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. ALTER CardValue: add catalog_card_id INT NULL, set_id INT NULL (+ index).\n2. Backfill: UPDATE join CardValue -> Cards on sportscardspro_id/pricecharting_id per sport; set catalog_card_id + set_id.\n3. Report link coverage.\nDone when: CardValue has the FK columns and existing cards are linked where the catalog exists.',
  },
  {
    title: 'Dual-mode value resolution (linked catalog price by grade / local fallback)',
    description: '[your ask] Compute an owned card\'s value from the catalog when linked (pick the Cards price tier matching the owner\'s Grade), and from the card\'s own stored fields when unlinked. This keeps the ~43k existing cards working (local mode) while linked cards derive price from Cards.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. Value resolver: if catalog_card_id -> Cards tier by Grade (loose/grade9/psa10/…); else local UngradedPrice.\n2. Apply in portfolio/pnl/mycards value reads.\n3. Verify linked + unlinked cards both value correctly; no regression for local-only cards.\nDone when: value resolves from catalog for linked cards and from local fields otherwise.',
  },
  {
    title: 'Add-card flow uses the catalog (search Cards -> store link)',
    description: '[your ask] When adding a card, search the sport\'s Cards catalog, pick the exact card (incl. the right parallel), and store catalog_card_id + set_id on the new CardValue row plus the copy-specific fields (grade, cost, qty, serial). Falls back to the current manual path when the set isn\'t catalogued yet (which also enqueues it for import).',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. Add a catalog search step to Add Cards (search Cards by sport/set/number/name).\n2. On pick: store catalog_card_id + set_id + ids + copy fields.\n3. If the set is uncatalogued, keep the existing manual add and enqueue the set (Phase 2 hook).\n4. Build, deploy, verify a catalog-linked add.\nDone when: adding a card can bind it to a catalog card, with manual fallback intact.',
  },
  {
    title: 'Preserve Individual Cards on-demand price checks (unchanged)',
    description: '[your ask #7] Keep all existing Individual Cards functionality, especially the on-demand per-card price lookup/refresh, exactly as-is. Catalog pricing is ADDITIVE — the per-card live check must still work so you can check a specific card\'s price on demand.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan: '1. Confirm the Individual Cards per-card price lookup/refresh + Find & Link flows are untouched by the catalog changes.\n2. Ensure a linked card can still be re-checked on demand (and optionally update the catalog from that check).\n3. Regression-test the Individual Cards tab end to end.\nDone when: Individual Cards works exactly as before, with on-demand price checks intact.',
  },
  {
    title: 'Catalog-driven bulk price refresh wired to value + nightly cache',
    description: '[your ask] Switch the bulk/scheduled price refresh to run on Cards (per set) instead of per owned copy; portfolio/dashboard values derive from the catalog, with a nightly per-user cached total for fast reads. card_price_history retained. (One update covers every owner of a card.)',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 8, model: MODEL,
    plan: '1. Point the scheduled refresh at Cards per set (from Phase 3 pricing task).\n2. Derive owner values via the dual-mode resolver; cache a per-user portfolio total nightly.\n3. Keep per-card on-demand refresh (Individual Cards) working alongside.\n4. Verify a single catalog price update flows to all owners\' values.\nDone when: bulk pricing runs on the catalog and all owners\' values reflect it, with a per-user cache.',
  },
  {
    title: '(Future) Trim duplicated catalog fields on CardValue once coverage is high',
    description: '[rec] Once most cards are catalog-linked, retire the now-duplicated catalog metadata columns on CardValue (read them via the Cards join). NOT executed now — kept as a tracked future cleanup so the cutover stays safe and the local fallback remains until coverage justifies trimming.',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL, impact: 2, effort: 2,
    plan: '1. Measure catalog-link coverage.\n2. Identify CardValue columns fully derivable from Cards for linked rows.\n3. Plan a safe migration (only when coverage is high; keep local fields for unlinked).\n4. Defer execution.\nDone when: a concrete trim plan exists; execution deferred until coverage threshold met.',
  },
  // ── Phase 4: collector value (single-user now) ──
  {
    title: 'Card-level set completion (owned vs catalog)',
    description: '[your ask] Using the catalog link, show exact per-set completion for the signed-in collector: distinct owned cards vs the catalog set size (Cards count / <Sport>Sets TotalCards). Upgrades the current set-name-based Set Completion to true card-level.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 6, model: MODEL,
    plan: '1. Per set, count distinct owned catalog_card_ids vs the set card count.\n2. Surface in Collection/Portfolio Set Completion.\n3. Fall back to the set-name count for uncatalogued sets.\nDone when: set completion is exact (card-level) for catalogued sets.',
  },
  {
    title: 'Missing-card list + one-click add to Wishlist',
    description: '[your ask] For a set the collector is working on, list the cards they do NOT own (catalog cards minus owned catalog_card_ids) and let them add any to their Wishlist in one click (auto want-list).',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 5, model: MODEL,
    plan: '1. Compute missing = catalog cards for the set minus owned.\n2. Render a missing-cards list with Add-to-Wishlist per card (reuse wishlist add + catalog ids).\n3. Verify adds land in Wishlist mapped for price alerts.\nDone when: a collector can see and wishlist the cards missing from a set.',
  },
  {
    title: '"Closest to finishing" view',
    description: '[your ask] A Dashboard/Collection view ranking the sets the collector is closest to completing (e.g. within 1-5 cards), to guide what to chase next.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 4, est_hours: 3, model: MODEL,
    plan: '1. Rank catalogued sets by remaining-to-complete.\n2. Surface on Dashboard/Collection with a link to the missing-card list.\nDone when: the collector sees their nearest-to-complete sets.',
  },
  // ── Phase 5: deferred community ownership ──
  {
    title: '(Deferred) set_ownership_stats nightly aggregate',
    description: '[rec - DEFERRED until multi-user] A nightly aggregate across ALL owners (per set: collectors, owned copies, distinct cards, avg completion). Low value today (all 43k cards are owner=Eric); build when there is a real user base. Tracked here so it is not lost.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 5, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Nightly job: aggregate CardValue by set across all owners into set_ownership_stats (IndCards).\n2. Index for cheap reads.\n3. DEFER until the user base justifies it.\nDone when: the aggregate exists and refreshes nightly (built when multi-user).',
  },
  {
    title: '(Deferred) Set-ownership community feature',
    description: '[rec - DEFERRED until multi-user] Surface community ownership on set pages + Dashboard ("N collectors own this set", "you vs community avg completion"), from set_ownership_stats. Also feeds the redesign SEO set/card pages. Deferred until there are enough collectors to be meaningful.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 5, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. API over set_ownership_stats.\n2. Set page + Dashboard "you vs community" modules.\n3. DEFER until multi-user.\nDone when: community ownership shows on set/dashboard (built when multi-user).',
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
