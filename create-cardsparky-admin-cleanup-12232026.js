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
  name: 'CardSparky Admin Section Cleanup 12232026',
  description: 'Cleanup of the admin-only Admin nav group (Research + Advanced). The Admin Research code review was already completed under project 86 (Research - Code Review, Bugs & Efficiency), so this project does not re-review those data tools; it covers the two Admin areas 86 did not: the Advanced (Phase8) page and the Research landing-page formatting. The Advanced page is a 100 percent mock: all auctions/AI/products data is hardcoded in a Simulate fetching data useEffect, every button is dead, and it never calls the backend; its backend routes (phase8.js, phase7.js) are not even mounted in server.js. It is removed here rather than built - the only salvageable ideas (auctions, best-offer) belong in the Marketplace project, not a resurrected Advanced tab. The Research landing page is retightened (less white space via a research-scoped grid instead of the shared .home-grid, Recently Viewed and Favorites removed, sport icons shrunk to the label height). Finally this project absorbs the one open security task from 86 (2079, committed secrets): the repo is currently clean (real .env files are untracked and absent from git history; .gitignore is correct), so the remaining work is verification, precautionary key rotation, and documenting secret handling. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  {
    title: 'Remove non-functional "Advanced" (Phase8) mock tab + orphaned routes',
    description: 'The Advanced tab (phase8) renders Phase8AdvancedPage, which is entirely mock: auctions, AI features, and products are hardcoded in a "Simulate fetching data" useEffect, every button has no handler, and nothing calls the backend. It is admin-only. Remove the tab, its component/styles, its config references, and the already-unmounted backend routes. Salvageable concepts (auctions, best-offer) are tracked separately for the Marketplace project and are not built here.',
    type: 'Chore', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Delete src/pages/Phase8AdvancedPage.jsx and src/pages/Phase8AdvancedPage.css.\n2. In src/App.jsx remove the Phase8AdvancedPage import and the activeTab === "phase8" render block.\n3. In src/context/AuthContext.jsx remove all phase8 references: the ALL_TABS entry, the TAB_MIN_TIER phase8 key, the ADMIN_ONLY_TABS member, the Advanced entry in the NAV_GROUPS Admin group (leaving research), and phase8 in both DEFAULT_ROLE_TABS arrays.\n4. Confirm routes/phase8.js and routes/phase7.js are not imported/mounted in server.js, then delete them as dead code.\n5. Grep the repo for residual phase8/Phase8/phase7 references and clean any stragglers.\n6. Run npx vite build and node --check server.js, deploy, and verify the Admin group now shows only Research.',
  },
  {
    title: 'Redesign Admin Research landing layout (spacing, icons, remove Recently/Favorites)',
    description: 'The Admin Research landing (ResearchPage) wastes vertical space: it uses the shared .home-grid (minmax 300px) which is too wide for the sport cards, the sport icon is 1.8rem (taller than the ~1rem label), and it shows Recently Viewed and Favorites blocks the user does not want. Tighten the layout with a research-scoped grid (do not touch global .home-grid, which Home also uses), remove both the Recently Viewed and Favorites sections, and shrink the icon to the label height.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. In src/pages/research/ResearchPage.jsx replace the shared .home-grid usage with a new research-scoped grid class (e.g. research-sport-grid) using a smaller minmax (~180-200px) and tighter gap to cut white space.\n2. Remove the Recently Viewed section and the Favorites section from the render.\n3. Remove the favorite star button from the SportCard subcomponent and simplify it.\n4. Shrink the sport icon from 1.8rem to about the label line-height (~1.1rem) so the icon matches the wording height.\n5. Keep calling addRecent on sport select so server-side recent-views tracking is preserved; drop the now-unused favorites wiring from this page.\n6. Add the scoped grid CSS, run npx vite build, deploy, and verify Home is unaffected.',
  },
  {
    title: 'Verify no committed secrets, rotate as precaution, document handling (from #86 task 2079)',
    description: 'Absorbs the one open task from project 86 (2079, "Committed secrets in .env / .env.production"). Current state verified clean: the real .env, .env.production, and .env.development are untracked and do not appear in full git history (only .example templates are committed), and .gitignore already excludes the real files. Remaining work is to formally verify, rotate any secret that may have been exposed outside git as a precaution, and document the secret-handling rule so this does not recur. Supersede 86/2079.',
    type: 'Chore', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL, impact: 4, effort: 2,
    plan: '1. Verify .env, .env.production, .env.development are untracked (git ls-files) and absent from full history (git log --all --full-history -- <file>).\n2. Confirm .gitignore excludes .env and .env.* while allowing .env.example and .env.production.example.\n3. Audit the committed .example files to ensure they hold only placeholders, never real values.\n4. MANUAL: rotate any secret that may have been shared outside git (DB password, JWT_SECRET, PriceCharting/eBay/PSA keys) in each provider dashboard and update the server-only .env.\n5. Write SECRETS_HANDLING.md: secrets live in the server .env only, how to rotate, and the never-commit rule.\n6. Mark project 86 task 2079 superseded/closed referencing this task.',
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
