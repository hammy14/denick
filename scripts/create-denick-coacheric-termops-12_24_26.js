#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
const DATE = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }).replace(/\//g, '_')

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const PROJECT = {
  name: `Denick - Add CoachEric Stuff and Terminal Operations Review ${DATE}`,
  description: 'CoachEric (site 9) polish + a Terminal Operations "how it works" guide. (1) Use CoachEric\'s real brand logo SVGs in the portal Logo page. (2) Teach the project-creation + work-tasks steering files about CoachEric/site 9. (3) A branded HTML guide documenting what each Terminal Operations sub-tab does and how it works, with bugs/recommendations embedded, as the basis for a future fix project. Note: the deep-dive Terminal Ops review already exists (task #2554); this guide folds its findings into per-section notes. CoachEric icon slots were already wired to brand/coacheric-icon.svg earlier.',
  status: 'Active', site_id: 3,
}

const TASKS = [
  {
    title: 'Use CoachEric brand logo SVGs on the Site Management Logo page',
    description: 'CoachEric ships real brand SVGs (brand/coacheric-icon.svg = square badge, already wired to the portal icon slots; brand/coacheric-logo-header.svg = horizontal wordmark, not used in Denick yet). The Logo page renders each site\'s square icon at 4 sizes on light/dark plus a text wordmark. Use the real wordmark SVG for sites that have one; keep the text fallback for sites without, so other sites are unchanged.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2,
    model: 'Claude Opus 4.8',
    plan: '1. Copy coacheric/public/brand/coacheric-logo-header.svg to denick/public/site-logos/coacheric.svg.\n2. In LogoSettings.jsx, add a wordmark renderer that loads /site-logos/{slug}.svg and, on load error, falls back to the current styled text name (same graceful pattern as SiteImg).\n3. Keep SiteSwitcherIcon (square badge) for the size previews.\n4. Build + eslint (judge against baseline); verify CoachEric shows its wordmark and other sites still show text.\n5. Deploy to denick.com.',
  },
  {
    title: 'Add CoachEric (site 9) to project-creation and work-tasks steering',
    description: 'Both steering files\' Site IDs tables stop at 6, the workspace auto-detect map lacks coacheric, and work-tasks\' Common Pitfalls site list stops at 6. Add CoachEric / site 9 / coacheric workspace so the flows handle it like a peer. Sync the user-level and denick copies.',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 1.5,
    model: 'Claude Opus 4.8',
    plan: '1. Add "| 9 | CoachEric |" to the Site IDs table in project-creation.md and the pitfalls list in work-tasks.md.\n2. Add "coacheric | 9 | CoachEric" to the workspace auto-detect map in project-creation.md.\n3. Update the work-tasks Common Pitfalls Site ID line to include 9=CoachEric.\n4. Copy both files from the user-level steering dir to the denick workspace copy.\n5. diff-verify both pairs are identical.',
  },
  {
    title: 'Terminal Operations "how it works" HTML guide (with bugs + recommendations)',
    description: 'A branded HTML guide documenting all 9 Terminal Operations sub-tabs (Health Dashboard, Terminal Control, Alerts, System Logs, Performance, Backup, Configuration, Runbooks, Database Monitor): what each does and HOW it works (data source, endpoints, what the controls do). Embed the bugs/recommendations per section plus a consolidated list at the bottom (folding in the existing review #2554), so it doubles as the basis for a future fix project.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5,
    model: 'Claude Opus 4.8',
    plan: '1. Re-read each src/pages/terminal/*.jsx and routes/terminalOps.js (and the existing docs/TERMINAL_OPS_REVIEW_12242026.html).\n2. For each of the 9 sub-tabs: what it does, how it works (data source, API endpoints, controls/actions).\n3. Embed bugs + recommendations in each section, plus a consolidated prioritized list at the bottom.\n4. Build the branded HTML (house style) at docs/TERMINAL_OPS_GUIDE_<date>.html.\n5. Validate HTML well-formedness; keep it read-only (no app code changes).',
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
    const ids = []
    for (const task of TASKS) { const { id } = await api('/pt/tasks', { ...task, project_id: projectId }); ids.push(id); count++ }
    console.log(`Done — project ${projectId} created with ${count} tasks: ${ids.join(', ')}`)
  } catch (err) { console.error('Error:', err.message); process.exit(1) }
}
main()
