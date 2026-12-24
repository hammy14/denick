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
  name: 'CardSparky Home Page Updates 12242026',
  description: 'Targeted tweaks to the Home page sections originally built in project 89 (Home Tab Enhancements). Data-source review (recorded for reference): Market Movers = GET /api/public/movers (Most Collected Sets from CardValue counts; Gainers/Decliners from card_price_history last-two-prices); Community Activity = GET /api/public/community (collectors = COUNT(DISTINCT Owner), Added This Week = CardValue LastUpdated < 7d); Trending Players = same community endpoint, top 8 player Names by card count across all collections (i.e. most-collected, not a trend); New & Recent Sets = GET /api/public/releases (CardValue grouped by Card+Sport+Year, newest first, top 12); Hobby News = the Denick content hub (denick.com/api/content/public/1), which returns 30 items but the Home UI caps display at 6; Recently Viewed = per-user recent_views table via /api/mycards/recent-views. This project: add a sport filter to New & Recent Sets, expand Hobby News (10 most recent inline + View All toggle with pagination + expandable-by-year grouping), remove the Recently Viewed section from Home, and relabel Trending Players to Most Collected Players for accuracy. Public endpoints stay cached, aggregate, and owner-anonymized. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  {
    title: 'New & Recent Sets: add a filter by sport',
    description: 'Add a sport picklist to the Home "New & Recent Sets" card so the list can be filtered by sport. Data comes from GET /api/public/releases (CardValue grouped by Card+Sport+Year). Add an optional, parameterized sport filter to that endpoint and wire a picklist in the UI.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 4, model: MODEL,
    plan: '1. In server.js, extend GET /api/public/releases to accept an optional ?sport= query param, added as a parameterized WHERE Sport = ? (never string-interpolated).\n2. Key the releases cache by sport (or bypass cache when a sport is supplied) so filtered results are not cross-cached.\n3. Update src/hooks/useNewReleases.js to accept a sport argument and include it in the fetch.\n4. In NewReleasesSection (src/pages/HomePage.jsx) add a sport picklist (reuse the shared SPORTS list) with an "All sports" default, refetching on change.\n5. Handle the empty-result state gracefully for a sport with no recent sets.\n6. Build with npx vite build, node --check server.js, deploy, and verify filtering on cardsparky.com.',
  },
  {
    title: 'Hobby News: 10 most recent + View All toggle, pagination, and expandable-by-year',
    description: 'The Home Hobby News card currently shows only the first 6 of 30 items fetched from the Denick content hub. Show the 10 most recent inline, add a "View All" toggle that reveals the full list with pagination, and group the full list by year with expandable/collapsible sections.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. In NewsSection (src/pages/HomePage.jsx) sort news by published_at descending and render the 10 most recent inline (raise the slice from 6 to 10).\n2. Add a "View All" toggle that expands to the full news list.\n3. In the expanded View All, paginate (e.g. 10 per page) with prev/next and a page indicator.\n4. Group the expanded list by year with expandable/collapsible year headers (most recent year open by default).\n5. Keep the existing cleanText() handling and open-in-new-tab link behavior; handle empty/missing dates.\n6. Build with npx vite build, deploy, and verify the inline 10, View All pagination, and year groups on cardsparky.com.',
  },
  {
    title: 'Remove the Recently Viewed section from Home',
    description: 'Remove the Recently Viewed section from the Home page. The per-user recent_views data/endpoint stays (it is still written from the Research page); only the Home display is removed.',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL,
    plan: '1. Locate the Recently Viewed section/component in src/pages/HomePage.jsx (the "Recently Viewed" block fed by /api/mycards/recent-views).\n2. Remove it from the Home render and delete the now-unused component/hook usage.\n3. Leave the POST /api/mycards/recent-views endpoint and recent_views table intact (still used elsewhere).\n4. Remove any now-dead imports/state so the build stays clean.\n5. Build with npx vite build and confirm no unused-variable or lint issues.\n6. Deploy and verify Recently Viewed no longer appears on Home.',
  },
  {
    title: 'Relabel "Trending Players" to "Most Collected Players"',
    description: 'The Home "Trending Players" section is actually the most-collected players (top player Names by card count from /api/public/community), not a price/search trend. Relabel it for accuracy.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'XS', assignee: 'Eric', phase: 1, est_hours: 1, model: MODEL, impact: 2, effort: 1,
    plan: '1. In src/pages/HomePage.jsx change the TrendingPlayersSection heading from "Trending Players" to "Most Collected Players".\n2. Update the DiscoverTabs tab label for that section to match.\n3. Adjust the emoji/icon if desired (keep it simple).\n4. Confirm no other copy references "Trending Players".\n5. Build with npx vite build.\n6. Deploy and verify the new label on cardsparky.com.',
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
