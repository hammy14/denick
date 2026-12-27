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
  name: `CardSparky My Cards Feedback + DB Questions ${DATE}`,
  description: 'My Cards UX feedback + a batch of database questions from a walkthrough (idea bucket 367-385). Several bullets were pure answers, resolved during planning (no task): Map Unmapped (370) is the Individual Cards mapping assistant that links unmatched cards to a PriceCharting/SportsCardPro product id. card_price_history (377) is written only when a card price CHANGES (inline price edit via recordPriceHistory, or a price refresh) - NOT on search/view. card_audit_log (378) is real (IndCards): logs every card field edit (card_id, owner, column, old->new, timestamp) and powers the edit history/undo. The tables in 379-385 (card_valuations, card_valuation_history, competitor_listings, competitor_monitoring, competitor_monitoring_log, competitor_price_history, demand_forecast) are NOT referenced in the CardSparky app code - vestigial from an early market-intelligence/competitor build never wired into My Cards; a task documents each (original intent, where/if used, future usefulness) and recommends keep-vs-drop (document only, no drop without approval). Overlap noted with prior My Cards projects #84 (code review, link-without-price, mapping assistant), #81 (Add Cards efficiency) and #120 (Add Cards redesign); new tasks target the remaining gaps. Decisions from approval: surface the link/apply-id flow at the Add Cards no-match moment; button work is an audit + shared-style proposal (not a full site restyle); Purchase Name Product Type is a second view/toggle within the tab (not a new top-level sub-tab); dead tables are documented, not dropped. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  // ── Phase 1: My Cards fixes & quick wins ──
  {
    title: 'All Card Summary: Baseball shows 2 icons — keep only the sport icon',
    description: 'In My Cards > All Card Summary, the Baseball row appears to show two icons. It is the sport icon plus the top-value marker (the trophy at AllCardSummary.jsx:219 renders when isTop). The user wants only the sport icon on the row label, not the trophy sitting next to Baseball. Clarify the two markers: keep the sport icon as the row identity and move/remove the trophy so it does not read as a duplicate Baseball icon.',
    type: 'Bug', status: 'Backlog', priority: 'Medium', shirt_size: 'XS', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL,
    plan: '1. Inspect AllCardSummary.jsx row rendering (sport icon + isTop trophy at ~219).\n2. Confirm the "2 icons" is sport-icon + trophy (not a duplicated sport icon).\n3. Keep the sport icon as the row label; relocate the top-value trophy (e.g. to the value cell or a tooltip) or drop it so the label shows only the sport icon.\n4. Verify across sports that no row shows a doubled/That-confusing icon.\n5. Build (npx vite build), deploy, verify on cardsparky.com.\nDone when: the Baseball row (and all rows) show a single sport icon; the top-value cue no longer reads as a second Baseball icon.',
  },
  {
    title: 'Individual Cards: consolidate 3 exports into one Export dropdown',
    description: 'Individual Cards has three export actions (current-view CSV via exportIndividualCSV, plus full-collection CSV and JSON via exportFullCollection) taking up space in the top toolbar. Replace them with a single "Export" button that opens a dropdown of the three options, to reclaim toolbar space.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Locate the three export buttons/handlers in IndividualCards.jsx (exportIndividualCSV, exportFullCollection CSV/JSON).\n2. Build an "Export" button with a small dropdown menu listing: Current view (CSV), Full collection (CSV), Full collection (JSON).\n3. Wire each menu item to its existing handler; keep auth/fetch behavior intact.\n4. Close-on-outside-click + keyboard accessible.\n5. Build, deploy, verify each option downloads the right file.\nDone when: one Export button opens a menu with all three working export options and the toolbar is less cluttered.',
  },
  {
    title: 'Add Cards: apply a product ID / Find & Link when no price match',
    description: 'On Add Cards, when a card does not match a PriceCharting/SportsCardPro product, give the user a way to apply an id / open the Find & Link ("Search for Card Price") flow right there, instead of adding it unmapped and fixing it later in Individual Cards > Map Unmapped. The link-without-price capability already exists (project #84, tasks 2045/2071); this surfaces it at the no-match moment in Add Cards (per approval).',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Review the Add Cards match flow and the existing Find & Link / link-without-price capability (shared with Individual Cards mapping assistant #2076/#2071).\n2. When a search returns no price match, show an "Apply ID / Find & Link" action that opens the Search-for-Card-Price form for that card.\n3. On link, store the sportscardspro_id/pricecharting_id (by sport) on the card so it prices + qualifies for alerts.\n4. Keep the "add unmapped anyway" path as a fallback.\n5. Build, deploy, verify a no-match card can be linked during Add without leaving the tab.\nDone when: a card with no automatic price match can be linked to a product id directly from Add Cards.',
  },
  {
    title: 'Purchase Name: expandable carrot per purchase with editable cards + Product Type',
    description: 'In My Cards > Purchase Name, for every purchase name except blank, add an expand/collapse carrot that reveals all cards in that purchase with editable fields, and include Product Type as a column/field. Lets the user drill into and edit a purchase group in place.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Review PurchaseNameSummary.jsx row rendering and the per-card edit pattern used in Individual Cards (reuse the inline-edit + save endpoint).\n2. Add an expand/collapse carrot on each non-blank purchase row; lazy-load/filter that purchase\'s cards.\n3. Render the cards with editable fields (reuse the shared edit components) including a Product Type column.\n4. Persist edits via the existing mycards update endpoint; optimistic update + error toast.\n5. Keep the blank-purchase group non-expandable (or handle separately).\n6. Build, deploy, verify expand/edit/save round-trips and Product Type shows + edits.\nDone when: each non-blank purchase expands to its editable cards including Product Type, and edits save.',
  },
  // ── Phase 2: My Cards enhancements ──
  {
    title: 'Purchase Name: second view — analysis by Product Type',
    description: 'Add a second view/toggle within the Purchase Name tab (not a new top-level sub-tab, per approval) that re-groups the collection analysis by Product Type instead of purchase name: counts, value, and the same summary treatment, grouped by Product Type.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Confirm Product Type is available per card (field used in the carrot task) and how the Purchase Name summary aggregates today.\n2. Add a view toggle in the Purchase Name tab: "By Purchase" (current) vs "By Product Type".\n3. Build the Product Type aggregation (count, total value, avg, top card) mirroring the purchase-name summary.\n4. Reuse shared summary components/sorting for consistency.\n5. Build, deploy, verify the toggle switches grouping and totals reconcile with the collection.\nDone when: the Purchase Name tab can toggle to a Product Type grouped analysis with correct totals.',
  },
  {
    title: 'Spike: Add Cards formatting/efficiency recommendations + quick wins',
    description: 'Fresh pass on Add Cards efficiency on top of prior work (#81 2992 efficiency, #120 2513/2514 redesign, #84 2070 guided wizard). Identify formatting/layout/flow improvements that make adding cards faster (keyboard flow, field order, defaults, repeat-last, fewer clicks) and implement the cheap quick wins; log the rest as follow-ups.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. Walk the current Add Cards flow end to end; note friction (tab order, field grouping, required vs optional, repeat entry).\n2. Compare against what prior projects already shipped so recommendations are net-new.\n3. List concrete formatting/efficiency improvements with rough effort.\n4. Implement the trivial quick wins inline (e.g. field order, focus management, defaults).\n5. Write the remaining recommendations as follow-up tasks.\n6. Build/deploy if any quick wins were made.\nDone when: a short recommendations list exists and the trivial quick wins are shipped.',
  },
  {
    title: 'Spike: site-wide button consistency audit + shared-style proposal',
    description: 'The buttons across My Cards (and the site) read like tabs / feel inconsistent. Audit button usage site-wide, catalogue the variants (classes, sizes, colors), and propose a consistent, documented button style/shared component. Per approval this is an audit + proposal with quick wins, not a full site-wide restyle (that would be its own build).',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Inventory button patterns across the app (btn, btn-primary/secondary/cancel/save, tools-nav-btn, tab, etc.).\n2. Identify where buttons are mistaken for tabs and the main inconsistencies (size, color, affordance).\n3. Propose a small, consistent button system (primary/secondary/ghost/danger + sizes) with example CSS and usage rules.\n4. Apply the proposal to a representative area (My Cards) as a quick win + reference.\n5. Write a short doc + follow-up task for the site-wide rollout.\nDone when: a button-style proposal + doc exists and My Cards demonstrates it, with a rollout follow-up listed.',
  },
  // ── Phase 3: reviews & docs ──
  {
    title: 'Spike: full My Cards codebase review (bugs/system issues + efficiency)',
    description: 'Full review of the My Cards stack (src/pages/mycards/*, _shared, the /api/mycards/* endpoints, recordPriceHistory/card_audit_log) for system issues/bugs and efficiency improvements that make every My Cards tab (Add Cards, Individual Cards, All Card Summary, Player Summary, Purchase Name) better for the end user. Builds on #84 (a year-old review) — focus on what has changed/regressed and new opportunities.',
    type: 'Spike', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Inventory the My Cards pages + shared utils + the mycards API endpoints.\n2. Walk the review lenses (owner/auth scoping, error handling, N+1/perf on large collections, breaking changes, data integrity on edits/audit).\n3. Note bugs/system issues and concrete efficiency wins per tab.\n4. Cross-check against prior #84 findings so this is net-new.\n5. Write docs/MYCARDS_REVIEW_<date>.md with prioritized findings + follow-up tasks.\nDone when: a review doc lists real bugs/system issues and efficiency recommendations with priorities.',
  },
  {
    title: 'DB tables reference: document card/competitor/valuation/demand tables + keep-vs-drop',
    description: 'Answer idea bucket 377-385 in one reference doc. For each table state: original intent, whether/where it is used in the CardSparky code today, and whether it could be useful later. Findings from planning: card_price_history (used; price-change snapshots), card_audit_log (used; card edit history/undo). NOT referenced in app code: card_valuations, card_valuation_history, competitor_listings, competitor_monitoring, competitor_monitoring_log, competitor_price_history, demand_forecast (vestigial from an early market-intelligence/competitor build). Per approval: document only, do NOT drop. Give a keep-for-future vs drop recommendation per table with the rationale.',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL, impact: 3, effort: 2,
    plan: '1. For each table, confirm which DB it lives in and its columns (DESCRIBE) and row count.\n2. Grep the codebase for every reference (reads/writes) to establish current usage.\n3. Reconstruct the original intent from table shape + any related dead services (e.g. marketTrendAnalysis, ebayAdvanced) and prior projects.\n4. Assess future usefulness (could a planned feature use it?) vs dead weight.\n5. Write docs/CARDSPARKY_DB_TABLES_REFERENCE_<date>.md: per-table purpose, used-where, keep-vs-drop recommendation (document only; no drops).\nDone when: the doc answers 377-385 with intent, usage, and a keep/drop recommendation per table.',
  },
  {
    title: 'Home page: HTML doc of each sub-tab and how its data flows',
    description: 'Create an HTML reference (like the other docs/*.html) for the CardSparky Home page that outlines what each Home sub-tab does and how its data comes over (source table/endpoint/API). Mirrors idea 376.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL,
    plan: '1. Inventory the Home page sub-tabs and what each renders.\n2. For each, trace the data source (endpoint -> table/external API) and any caching.\n3. Write docs/CARDSPARKY_HOME_TABS_<date>.html with a section per sub-tab: purpose + data flow.\n4. Keep styling consistent with the existing docs/*.html.\n5. Verify it opens cleanly and the data-flow notes match the code.\nDone when: an HTML doc describes every Home sub-tab and its data source.',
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
