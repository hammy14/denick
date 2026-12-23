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
  name: 'CardSparky My Cards Enhancements 12232026',
  description: 'Targeted polish and one feature gap for the Collect > My Cards section, sourced from the site-1 Idea Bucket (ids 176-185). A full-lens code review of My Cards was already completed under project 84 (My Cards Code Review 103126), which closed the IDOR auth gap, stack-overflow risk, and dead endpoints; a fresh delta review for this project found the sub-tabs and summaries well-built, so this project is scoped to concrete UI/UX fixes rather than another broad review. Phase 1 covers quick idea-bucket asks: remove the non-functional sub-tabs scrollbar (global CSS, affects all sections intentionally), put the Player Summary sport picklist and search on one row, redesign the cluttered Add Cards top button row, tighten vertical spacing between Add Cards sections, and remove leftover debug console.log. Phase 2 closes a real feature gap: manual Wishlist entries currently save to card_wishlist without a PriceCharting catalog link and therefore miss price alerts. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  { title: 'Remove non-functional sub-tabs scrollbar (wrap instead)', description: 'The My Cards sub-tabs row shows a horizontal scrollbar that does nothing. Change the global .sub-tabs rule in src/styles/global.css from overflow-x: auto to flex-wrap so the tabs wrap instead of scrolling. This is a global rule, so it affects every section that uses .sub-tabs (not just My Cards) - intended. Idea 184.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL, plan: '1. Locate the .sub-tabs rule in src/styles/global.css (around line 319).\n2. Replace overflow-x: auto with flex-wrap: wrap and verify gap/row spacing.\n3. Check the sub-tab row in all sections that use .sub-tabs (not only My Cards) for wrap behavior.\n4. Confirm no horizontal scrollbar remains at narrow and wide widths.\n5. Build with npx vite build.\n6. Deploy and verify on cardsparky.com.' },
  { title: 'Player Summary: put Sport picklist and Search on one row', description: 'On the Player Summary sub-tab the Sport picklist and the Search input sit on separate rows. Place them on the same row with a responsive layout that stacks on narrow screens. Idea 179.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL, plan: '1. Open src/pages/mycards/PlayerSummary.jsx and find the sport picklist and search markup.\n2. Wrap both controls in a single flex row with a sensible gap.\n3. Add responsive stacking for narrow viewports.\n4. Verify alignment and label spacing.\n5. Build with npx vite build.\n6. Deploy and verify on cardsparky.com.' },
  { title: 'Add Cards: redesign cluttered top button row', description: 'The Add Cards top row (opp-header: Wizard, quantity stepper, Add, price search, Duplicate Last, Single/Bulk toggle) is cluttered and needs a cleaner, grouped layout. Idea 182.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, plan: '1. Review the .opp-header button row in src/pages/mycards/AddCards.jsx (around lines 423-555).\n2. Group related controls (mode toggle, quantity, primary actions) with clear visual hierarchy.\n3. Reduce crowding with consistent spacing and align to design tokens.\n4. Make the row responsive so controls wrap cleanly on narrow screens.\n5. Preserve all existing handlers and behavior.\n6. Build with npx vite build, deploy, and verify on cardsparky.com.' },
  { title: 'Add Cards: reduce vertical gap between sections', description: 'Reduce the vertical spacing between the stacked sections on the Add Cards sub-tab so the form is more compact. Idea 183.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL, plan: '1. Identify the section containers and their vertical margins/padding in src/pages/mycards/AddCards.jsx and related styles.\n2. Reduce inter-section spacing using design tokens where available.\n3. Verify the form stays readable and groupings remain clear.\n4. Check narrow and wide viewports.\n5. Build with npx vite build.\n6. Deploy and verify on cardsparky.com.' },
  { title: 'Add Cards: remove leftover debug console.log', description: 'Add Cards contains leftover debug console.log statements (around lines 486-540). Remove the debug logging; keep console.error for genuine error reporting.', type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'XS', assignee: 'Eric', phase: 1, est_hours: 1, model: MODEL, impact: 2, effort: 1, plan: '1. Locate the debug console.log calls in src/pages/mycards/AddCards.jsx (around lines 486-540).\n2. Remove the debug logging statements.\n3. Keep console.error calls used for real error reporting.\n4. Grep the file to confirm no stray console.log remains.\n5. Build with npx vite build.\n6. Deploy and verify on cardsparky.com.' },
  { title: 'Wishlist: link manual entries to the PriceCharting catalog', description: 'Clicking Add a Card in the Wishlist supports a search mode (GET /api/pricecharting/search) and a manual mode. Manual entries save to card_wishlist without a PriceCharting catalog id, so they never get price alerts. Add an optional catalog link step for manual entries so they can participate in price alerts. Idea 185.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, plan: '1. Review the manual-entry path in src/components/Wishlist.jsx and the POST /api/wishlist handler writing to card_wishlist.\n2. Add an optional step to match a manual entry to a PriceCharting product (reuse the existing search endpoint).\n3. Store the catalog id on the wishlist row when matched.\n4. Ensure matched manual entries are picked up by the existing price-alert path.\n5. Handle the no-match case gracefully (save as before, no alerts).\n6. Build with npx vite build, deploy, and verify on cardsparky.com.' },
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
