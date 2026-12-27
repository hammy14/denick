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
  name: `Denick - Monitoring and Terminal Operations ${DATE}`,
  description: 'Consolidate Terminal Operations down to what the GoDaddy-hosted setup actually needs. Merge the existing Databases (browser) and Database Monitor (pools/sizes/slow-queries) into one better Site Management > Databases page; fold Runbooks into QRG & Docs; retire the remaining Terminal Operations tabs (Health, Control, Alerts, Logs, Performance, Backup, Configuration) front and back (removing the simulated backup/restore). Leave terminal_* tables in place. Plus an analysis guide for the Monitoring group (how it works + still-needed-on-GoDaddy), since it looks built for local-server monitoring.',
  status: 'Active', site_id: 3,
}

const TASKS = [
  {
    title: 'Merge Databases + Database Monitor into one Site Management > Databases page',
    description: 'Site Management has two overlapping DB screens: Databases (/manage/databases, DatabaseManager — DB/table browser + row preview via /api/databases/*) and the Terminal Database Monitor (/terminal/database, TerminalDatabase — connection pools, DB sizes, slow queries, health via /terminal/database/*). Merge into one efficient page with a monitoring overview + a browser, under /manage/databases. Remove the separate Terminal page/route.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 5,
    model: 'Claude Opus 4.8',
    plan: '1. Read DatabaseManager.jsx and TerminalDatabase.jsx fully; list every endpoint + widget.\n2. Design one page (sub-tabs or stacked sections): "Monitoring" (pools/sizes/slow-queries/health) + "Browse" (databases -> tables -> row preview).\n3. Rebuild /manage/databases as the merged page; reuse both sets of endpoints (/api/databases/*, /terminal/database/*).\n4. Remove the /terminal/database route + nav item; keep the backend endpoints.\n5. Build + eslint (baseline); verify both monitoring and browsing work; deploy.',
  },
  {
    title: 'Fold Runbooks into QRG & Docs',
    description: 'Runbooks (/terminal/runbooks, TerminalRunbooks — ops docs list/create/view/delete/search) is hosting-agnostic, so keep it but move it into QRG & Docs (/manage/qrg, QRGPage) instead of the retired Terminal group. Reuse the /terminal/runbooks backend endpoints. Fix the search route-ordering bug (/runbooks/search shadowed by /runbooks/:id) while moving it.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 3,
    model: 'Claude Opus 4.8',
    plan: '1. Read QRGPage.jsx and TerminalRunbooks.jsx.\n2. Add a Runbooks section/tab to QRGPage reusing the runbooks endpoints.\n3. In terminalOps.js, move the /runbooks/search route ABOVE /runbooks/:id so search works.\n4. Remove the /terminal/runbooks route + nav item + TerminalRunbooks.jsx.\n5. Build + verify create/list/view/search; deploy.',
  },
  {
    title: 'Retire the remaining Terminal Operations tabs (frontend)',
    description: 'Retire Health Dashboard, Terminal Control, Alerts & Notifications, System Logs, Performance Metrics, Backup Status, Configuration — redundant with pm2/nginx/GoDaddy/cPanel and largely simulated. Remove the TERMINAL OPERATIONS nav group (Database Monitor + Runbooks already relocated), their routes/imports, and the page components. No external links reference these (verified).',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 3,
    model: 'Claude Opus 4.8',
    plan: '1. Remove the TERMINAL OPERATIONS group from src/config/nav.js.\n2. Remove the 7 routes + imports in App.jsx (health, control, alerts, logs, performance, backup, config).\n3. Delete those 7 page components + the orphaned TerminalHealthDashboard.jsx.\n4. grep to confirm no dangling references.\n5. Build + eslint; deploy.',
  },
  {
    title: 'Remove retired + simulated Terminal Ops backend endpoints',
    description: 'In routes/terminalOps.js, keep the endpoints the relocated pages still use (/terminal/database/*, /terminal/runbooks/*) and remove the retired ones: logs, performance, instances, backups, security, config, alerts. This includes deleting the SIMULATED backup/restore (restore reported success while doing nothing — a false-DR safety risk). Leave the terminal_* tables in place (data preserved, reversible).',
    type: 'Chore', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 4,
    model: 'Claude Opus 4.8',
    plan: '1. In terminalOps.js, keep /terminal/database/* and /terminal/runbooks/*; remove logs/performance/instances/backups/security/config/alerts routes (incl. the fake backup/restore).\n2. Confirm nothing else calls the removed endpoints (only the retired frontend did).\n3. Do NOT drop terminal_* tables.\n4. node --check + validate-syntax; restart backend; verify Databases + Runbooks still work.\n5. Deploy.',
    impact: 3, effort: 2,
  },
  {
    title: 'Monitoring group: "how it works + still needed on GoDaddy" analysis guide',
    description: 'Same treatment the Terminal Ops guide got, for the Monitoring group (System Metrics, Rank Tracking, Search Console, User Behavior). Document what each does + how it works, and give a "still needed on GoDaddy hosting?" verdict. System Metrics reads the running Denick process in-memory (resets on restart) — looks like a local-server monitor; the other three are manual-entry. Folds in the existing review #2555. Analysis only; retire/keep decided after.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 4,
    model: 'Claude Opus 4.8',
    plan: '1. Re-read src/pages/monitoring/*.jsx + routes/monitoring.js + siteMonitoring.js (and review #2555).\n2. Per tab: what it does, how it works (data source/endpoints/real-vs-manual), and a "needed on GoDaddy?" verdict.\n3. Branded HTML house style at docs/MONITORING_GUIDE_<date>.html with a bottom recommendations table.\n4. Validate HTML; read-only (no app code changes).',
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
    const ids = []
    for (const task of TASKS) { const { id } = await api('/pt/tasks', { ...task, project_id: projectId }); ids.push(id) }
    console.log(`Done — project ${projectId} created with ${ids.length} tasks: ${ids.join(', ')}`)
  } catch (err) { console.error('Error:', err.message); process.exit(1) }
}
main()
