#!/usr/bin/env node
/**
 * #project-creation - Denick: Project Tracker Enhancements 12202026
 * Creates the project + 12 tasks via the Project Tracker REST API.
 * Run from the Denick workspace:  node scripts/create-denick-project-tracker-enhancements-12202026.js
 */
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend.
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const MODEL = 'Claude Opus 4.8'
const PROJECT = {
  name: 'Denick Project Tracker Enhancements 12202026',
  description: 'Fixes and enhancements to the Project Tracker: group Projects by Open/Closed and Tasks by Status (collapsible), fix the empty Project column and the broken Analysis/Weekly Digest site filter, normalize assignees to Eric, add a persistent per-site Idea Bucket that converts to a #project-creation prompt, use real site logos in the AI Project picker, and performance/review improvements for Analysis, Roadmap, Release and Weekly Digest.',
  status: 'Active',
  site_id: 3,
}

// status 'Backlog' = approved, ready-to-work (not raw Ideas). assignee Eric, est_hours = human estimate, actual_hours left empty.
const T = (o) => ({ type: 'Enhancement', status: 'Backlog', assignee: 'Eric', model: MODEL, ...o })

const TASKS = [
  // ── Phase 1: Fixes ──
  T({ phase: 1, sort_order: 1, type: 'Bug', priority: 'Critical', shirt_size: 'S', est_hours: 3,
    title: 'Fix Analysis & Weekly Digest site filter (malformed URL)',
    description: 'Analysis is stuck on "Loading..." and Weekly Digest shows "Could not load" because Main passes siteParam as the bare site id, producing /pt/analysis3 and /pt/weekly-digest3 (404). Backend expects ?site_id=.',
    plan: '1. In ProjectTracker Main, pass siteParam={activeSite ? `?site_id=${activeSite.id}` : ``} to both <Analysis> and <WeeklyDigest>.\n2. Confirm Analysis builds `${API}/analysis?site_id=3` and WeeklyDigest `${API}/weekly-digest?site_id=3`.\n3. Verify backend /pt/analysis and /pt/weekly-digest read req.query.site_id.\n4. Replace the permanent "Loading..."/null states with a visible error message on fetch failure.\n5. Test both tabs for a single site and for All Sites.\n6. Regression-check the Analysis All-Sites toggle.' }),
  T({ phase: 1, sort_order: 2, type: 'Bug', priority: 'High', shirt_size: 'S', est_hours: 3,
    title: 'Fix empty Project column in the Tasks table',
    description: 'The Tasks table looks up the project name against the site-filtered projects list, so tasks whose project is not in the active site render "-". GET /pt/tasks returns no project name to fall back on.',
    plan: '1. In GET /pt/tasks, JOIN projects p ON p.id = t.project_id and SELECT t.*, p.name AS project_name.\n2. In the Tasks table, render t.project_name (fall back to the existing projects.find lookup).\n3. Confirm the column fills for tasks across all sites, not just the active one.\n4. Verify the Ideas tab project display still works.\n5. Confirm tasks.project_id is indexed.\n6. Test with a task whose project belongs to a different site.' }),
  T({ phase: 1, sort_order: 3, type: 'Chore', priority: 'Medium', shirt_size: 'XS', est_hours: 1,
    title: 'Normalize task assignees to "Eric"',
    description: 'Reassign the typo/blank assignees to Eric: 637 "Erico", 18 "Erich", and the 251 empty/NULL assignees.',
    plan: '1. Write a one-off migration script using denick .env + mysql2.\n2. Run UPDATE tasks SET assignee=\'Eric\' WHERE assignee IN (\'Erico\',\'Erich\') OR assignee IS NULL OR assignee=\'\'.\n3. Log the affected row count.\n4. Verify with SELECT assignee, COUNT(*) GROUP BY assignee.\n5. Confirm the Tasks UI shows Eric throughout.' }),

  // ── Phase 2: Projects & Tasks grouping ──
  T({ phase: 2, sort_order: 4, priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Group Projects by Open vs Closed (collapsible, Closed collapsed)',
    description: 'Replace the flat Projects list with two collapsible groups: Open (Active/In Progress/On Hold) and Closed (Completed/Cancelled). Closed collapsed by default.',
    plan: '1. Partition the visible projects into Open (Active, In Progress, On Hold) and Closed (Completed, Cancelled).\n2. Render each as a collapsible section with a header, count, and chevron.\n3. Default the Closed group to collapsed; persist collapse state in localStorage.\n4. Keep the status filter working within the groups.\n5. Preserve row actions and the inline project-detail expander.\n6. Match the app\'s section styling.' }),
  T({ phase: 2, sort_order: 5, priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Group Tasks by Status with a collapsed "Closed" group',
    description: 'Group the Tasks table by status; merge Done+Cancelled into a single "Closed" group that is collapsed by default. Other status groups stay expanded.',
    plan: '1. Group the visible tasks by status.\n2. Merge Done + Cancelled into one "Closed" group.\n3. Render collapsible group headers with counts; default only "Closed" collapsed, others open.\n4. Persist collapse state in localStorage.\n5. Keep filters, bulk-select and row actions working across groups.\n6. Order groups: Idea, Backlog, In Progress, Blocked, Manual, In Review, Closed.' }),
  T({ phase: 2, sort_order: 6, priority: 'Medium', shirt_size: 'S', est_hours: 3,
    title: 'Use real site logos in the "+ AI Project" site picker',
    description: 'The AI Project modal\'s site dropdown shows the emoji icon, not the brand logo. Swap it for a custom picker that renders the real /site-logos images (same source as Site Management), falling back to the icon.',
    plan: '1. Replace the native <select> in AIProjectModal with a custom accessible dropdown.\n2. Render each option with its logo via resolveSiteIconSrc / the /site-logos set, plus the site name.\n3. Preserve keyboard navigation and the selected state; default to the active site.\n4. Fall back to the emoji if a logo is missing.\n5. Verify the logos match Site Management.\n6. Confirm prompt generation is unaffected.' }),

  // ── Phase 3: Per-site Idea Bucket ──
  T({ phase: 3, sort_order: 7, priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Idea Bucket - backend (per-site, persistent)',
    description: 'New, persistent per-site bucket of raw ideas, separate from the existing Idea-task importer. Backs the save-and-resume AI Project flow.',
    plan: '1. Create table idea_bucket_items (id, site_id, text, sort_order, created_at) in tex7275_ProjectTracker.\n2. Add requireAuth routes: GET /pt/idea-bucket?site_id=, POST (add one or many lines), PUT /:id (edit), DELETE /:id, DELETE /pt/idea-bucket?site_id= (clear).\n3. Validate input and scope strictly by site_id.\n4. Return items ordered by sort_order.\n5. Add an idempotent ensureTable migration.\n6. Smoke-test the CRUD with a signed token.' }),
  T({ phase: 3, sort_order: 8, priority: 'High', shirt_size: 'L', est_hours: 9,
    title: 'Idea Bucket - UI + AI prompt + save/resume in AI Project',
    description: 'Ideas tab gets a per-site Idea Bucket: paste one idea per line to import, add/delete items over time (persisted), then "Generate AI prompt" to produce the #project-creation prompt. The AI Project modal loads/saves the site\'s bucket so you can close and come back.',
    plan: '1. Add an "Idea Bucket" panel in the Ideas tab, tied to the active site.\n2. Textarea import (one idea per line) -> POST to the bucket API.\n3. List bucket items with inline add and delete; persist every change via the API.\n4. "Generate AI prompt" builds the #project-creation prompt (site + title + bullets) from the bucket.\n5. Wire the AI Project modal to load and save the active site\'s bucket so progress survives close/reopen.\n6. Leave the existing Bulk-Import-to-Idea-tasks flow intact.' }),

  // ── Phase 4: Performance & review recommendations ──
  T({ phase: 4, sort_order: 9, priority: 'Medium', shirt_size: 'M', est_hours: 6, impact: 4, effort: 2,
    title: 'Analysis performance: lazy all-sites load + caching',
    description: 'Analysis fetches all-sites aggregates on every load regardless of view, which is slow. Load all-sites data only when that view is selected, add loading/error states, and cache the aggregation server-side.',
    plan: '1. Fetch the all-sites analysis only when the user toggles the All Sites view (lazy).\n2. Add per-section loading skeletons; replace the permanent "Loading..." with an error state.\n3. Add a short (~60s) server-side cache to /pt/analysis.\n4. Confirm indexes on tasks.project_id and tasks.status.\n5. Measure load time before/after.\n6. Verify both Current Site and All Sites views.' }),
  T({ phase: 4, sort_order: 10, priority: 'Medium', shirt_size: 'M', est_hours: 5, impact: 3, effort: 3,
    title: 'Roadmap: server-side site scoping + loading states',
    description: 'Roadmap loads all releases and all tasks then filters client-side (slow at ~1,800 tasks). Scope the fetches to the active site and add loading/empty states.',
    plan: '1. Pass site_id to the releases/tasks fetches (or add a scoped roadmap endpoint).\n2. Stop loading all tasks client-side.\n3. Add loading and empty states to cards and timeline views.\n4. Keep the cards/timeline toggle and progress math.\n5. Verify counts and percentages match.\n6. Test with a large dataset.' }),
  T({ phase: 4, sort_order: 11, priority: 'Low', shirt_size: 'M', est_hours: 6, impact: 2, effort: 3,
    title: 'Release enhancements: notes, scoping, validation',
    description: 'Add a release-notes (markdown) field, server-side site scoping for the releases list, version-format validation and a duplicate guard, and a delete confirmation.',
    plan: '1. Add a release_notes (markdown) column + migration and a field in the Release editor.\n2. Scope GET /releases by site server-side.\n3. Validate version format and guard against duplicates per project.\n4. Add a delete confirmation.\n5. Surface notes in the roadmap/detail views.\n6. Test release CRUD end-to-end.' }),
  T({ phase: 4, sort_order: 12, priority: 'Low', shirt_size: 'S', est_hours: 2, impact: 2, effort: 1,
    title: 'Weekly Digest polish: empty state + date range',
    description: 'After the site-filter fix, add a friendly empty state, an optional date-range selector (7/14/30 days), and distinguish a load error from a genuinely empty week.',
    plan: '1. Add a friendly empty state when there is no activity.\n2. Add an optional date-range selector (last 7/14/30 days) passed to the API.\n3. Distinguish fetch error vs empty week in the UI.\n4. Confirm site_id accuracy in the digest query.\n5. Test across sites and ranges.' }),
]

async function main() {
  try {
    const { id: projectId } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${projectId}: ${PROJECT.name}`)
    let n = 0
    for (const task of TASKS) {
      await api('/pt/tasks', { ...task, project_id: projectId })
      n++
      console.log(`  + [P${task.phase}] ${task.title}`)
    }
    console.log(`Done - project ${projectId} created with ${n} tasks.`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
