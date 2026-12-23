#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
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
  name: 'CardSparky Discover Group Review 12222026',
  description: 'Review-driven fixes and improvements for the Discover group (Set Explorer, Advanced Search, Analysis: Cross-Sport Analytics / Price Tracking / Set Completion, and Custom Reports). Fixes two confirmed bugs (the short-vs-full DB pool-key mismatch that makes Cross-Sport and Set Completion error for every sport; the Advanced Search tab that crashes because it is rendered without its required props), closes a security hole (an unauthenticated public SELECT-SQL endpoint plus internal DB names shown on a public page), reformats the Set Explorer sport bar to remove the horizontal scrollbar, builds the Price Tracking page from existing price history, and replaces the raw-SQL Custom Reports with a guided report builder. Site: CardSparky.',
  status: 'Active',
  site_id: 1
}

const TASKS = [
  // ---- Phase 1: Bugs & Security ----
  {
    title: 'Fix Cross-Sport / Set Completion "errors for all sports" (pool-key mismatch)',
    description: 'GET /api/analysis/crosssport, /priceinfo, and /cardlist use hardcoded short DB names (pools["Baseball"]) but pools are keyed by full names (pools["tex7275_Baseball"]), so every sport resolves to undefined and returns "Not configured" / error. Cross-Sport Analytics and Set Completion are both broken by this. Use the full DB names from the shared sports config and dedupe the three copied maps into one.',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 4, model: MODEL,
    plan: '1. Locate the three hardcoded short-name sport maps in /api/analysis/crosssport, /priceinfo, /cardlist.\n2. Replace them with the full DB names from the shared sports config (SPORT_MAP).\n3. Dedupe into a single shared map used by all three endpoints.\n4. Exclude non-catalog DBs (Auth, IndCards, ProjectTracker, PitchPassport).\n5. Verify each sport resolves a real pool and returns counts, not errors.\n6. Smoke-test crosssport, priceinfo, and cardlist return data for all sports.'
  },
  {
    title: 'Build a working Advanced Search page (fix no-props crash)',
    description: 'The Advanced Search tab renders the reusable AdvancedSearch widget with no props, so fields.map runs on undefined and the page crashes / shows nothing. Turn it into a real standalone page: a cross-catalog multi-criteria search with a backend endpoint and a results table. Keep the saved-preset feature.',
    type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'L',
    assignee: 'Eric', phase: 1, est_hours: 10, model: MODEL,
    plan: '1. Replace the standalone widget render with a real AdvancedSearchPage.\n2. Define search fields (sport, year, brand, player, card number, rookie, price range).\n3. Add a backend cross-catalog search endpoint over the set/card catalog.\n4. Render a paginated results table.\n5. Keep saved-preset support from the existing widget.\n6. Handle loading/empty/error states.\n7. Build and smoke-test real searches.'
  },
  {
    title: 'Secure the public SQL endpoint /api/:db/query',
    description: 'The /api/:db/query endpoint accepts arbitrary SELECT SQL and is unauthenticated, reachable by anyone (Custom Reports uses it). It is SELECT-only with stacked-statement/DDL guards, but still allows arbitrary reads, schema enumeration, and expensive queries from a public page. Gate it and add limits; the guided report builder (Phase 4) will remove the client SQL path entirely.',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'M',
    assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Confirm all callers of /api/:db/query.\n2. Gate it behind requireAuth (consider admin-only) and keep the SELECT-only denylist.\n3. Add row-limit, statement timeout, and basic rate limiting.\n4. Confirm anonymous access now returns 401.\n5. Keep Custom Reports working for authed users pending the guided builder.\n6. Regression-test allowed vs blocked queries.'
  },
  {
    title: 'Custom Reports: hide internal DB/table names (Sport-only picker)',
    description: 'The Custom Reports Sport picker shows "{label} ({db})" and the editor prints "Database: tex7275_X, Table: Y" - internal names exposed on a public site. Show only the Sport; keep the sport-to-db/table mapping internal.',
    type: 'Change Request', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL,
    plan: '1. Remove the (db) suffix from the Sport picker option labels.\n2. Remove the "Database / Table" hint from the SQL label.\n3. Keep the sport-to-db/table mapping server-side / internal only.\n4. Verify no internal DB or table name renders anywhere on the page.\n5. Build and visually confirm.'
  },
  // ---- Phase 2: Set Explorer ----
  {
    title: 'Reformat Set Explorer sport bar (remove horizontal scrollbar)',
    description: 'The sport chips sit in a single flex row with overflow-x:auto, producing a horizontal scrollbar. Let the chips wrap onto multiple lines and group them by category so there is no scrollbar.',
    type: 'Change Request', status: 'Backlog', priority: 'High', shirt_size: 'S',
    assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan: '1. Replace overflow-x:auto with flex-wrap so chips wrap.\n2. Group chips by category with small category labels.\n3. Keep active-state styling using shared tokens.\n4. Verify no horizontal scrollbar at mobile and desktop widths.\n5. Build and visually confirm.'
  },
  {
    title: 'Set Explorer UX polish',
    description: 'Improve the Set Explorer experience: category labels on the sport bar, set counts, remember the last-selected sport, and better empty/missing-catalog states.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL, impact: 4, effort: 3,
    plan: '1. Add category section labels to the sport bar.\n2. Show set counts per sport or category.\n3. Persist the last-selected sport in localStorage.\n4. Improve the empty and missing-catalog states.\n5. Move ad-hoc inline styles toward shared classes.\n6. Build and review.'
  },
  // ---- Phase 3: Analysis ----
  {
    title: 'Build the Price Tracking page (replace Coming Soon)',
    description: 'Price Tracking is a hardcoded Coming Soon placeholder. Build a real value-over-time page using card_price_history and the existing /api/analysis/price-history endpoint. Let the user pick a sport/set/card and chart value over time. Keep it distinct from Portfolio price history.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L',
    assignee: 'Eric', phase: 3, est_hours: 9, model: MODEL,
    plan: '1. Replace the Coming Soon placeholder with a real Price Tracking page.\n2. Use card_price_history and /api/analysis/price-history for the time series.\n3. Let the user pick a sport/set/card to chart.\n4. Render a line chart with a date-range selector.\n5. Handle empty price history gracefully.\n6. Keep scope distinct from Portfolio price history.\n7. Build and smoke-test.'
  },
  {
    title: 'Cross-Sport Analytics enhancements',
    description: 'On top of the pool-key fix, improve Cross-Sport Analytics: cache the aggregation briefly, add a chart, and exclude non-catalog databases from the sport list.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M',
    assignee: 'Eric', phase: 3, est_hours: 4, model: MODEL, impact: 3, effort: 3,
    plan: '1. Cache the crosssport aggregation briefly to cut DB load.\n2. Add a bar chart of sets/value by sport.\n3. Exclude non-catalog DBs from the sport list.\n4. Reuse the shared sport map from the Phase 1 fix.\n5. Verify totals still match the table.\n6. Build and review.'
  },
  {
    title: 'Clarify Set Completion scope and naming',
    description: 'The Analysis "Set Completion" (catalog data completeness: PriceInfo% / CardList%) is easily confused with Portfolio "My Set Completion" (the user\'s own collection). Relabel and add a short subtitle that explains the data source.',
    type: 'Change Request', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 3, est_hours: 2, model: MODEL, impact: 2, effort: 2,
    plan: '1. Relabel to distinguish catalog completeness from Portfolio My Set Completion.\n2. Add a short subtitle explaining the data source.\n3. Keep the existing metrics intact.\n4. Optionally cross-link to Portfolio.\n5. Build and visually confirm.'
  },
  // ---- Phase 4: Custom Reports ----
  {
    title: 'Replace raw-SQL Custom Reports with a guided report builder',
    description: 'Replace the raw-SQL textarea with a guided builder: pick sport, report type/preset, columns, and filters. Add a safe server endpoint that builds parameterized queries server-side so no client SQL is sent, which also removes the need for the public /api/:db/query path.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L',
    assignee: 'Eric', phase: 4, est_hours: 10, model: MODEL, impact: 4, effort: 4,
    plan: '1. Design a guided builder UI: sport, report type/preset, column picker, filters.\n2. Add a safe server report endpoint that builds parameterized queries server-side.\n3. Map the existing preset queries into builder templates.\n4. Keep CSV export of results.\n5. Remove the raw SQL textarea and the client SQL path.\n6. Ensure it no longer depends on the public /api/:db/query endpoint.\n7. Build and test each preset.'
  },
  {
    title: 'Custom Reports formatting and consistency polish',
    description: 'Align Custom Reports visually with the other Analysis tabs: replace ad-hoc inline styles with shared classes/tokens, improve the results table readability, and make loading/empty/error states consistent.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'S',
    assignee: 'Eric', phase: 4, est_hours: 2, model: MODEL, impact: 2, effort: 2,
    plan: '1. Replace ad-hoc inline styles with shared classes/tokens.\n2. Align the layout with the other Analysis tabs.\n3. Improve results table readability (sticky header, number formatting).\n4. Make loading/empty/error states consistent.\n5. Build and review.'
  },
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
    }
    console.log(`Done - project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}
main()
