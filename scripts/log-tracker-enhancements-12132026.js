#!/usr/bin/env node
/**
 * Retroactively log two completed Project Tracker enhancements (done this
 * session) to a Denick project. Run from the denick repo root with the API up.
 *   PROJECT_ID=37 node scripts/log-tracker-enhancements-12132026.js
 */
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const PROJECT_ID = parseInt(process.env.PROJECT_ID || '37', 10)
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '10m' })

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const COMMON = { project_id: PROJECT_ID, assignee: 'Eric', model: 'Claude Opus 4.8', type: 'Enhancement', status: 'Done' }

const TASKS = [
  {
    ...COMMON,
    title: 'Model dropdown self-syncs with Kiro models',
    description: 'Stop the task model list from drifting from the models available in Kiro. The value was hand-maintained in three places (DB enum + four hardcoded JSX arrays + steering default) which caused a new model to be silently rejected.',
    priority: 'Medium', shirt_size: 'M', phase: 1, est_hours: 4, actual_hours: 0.5,
    plan: '1. Convert tasks.model ENUM to VARCHAR(100) (add to ensureProjectTracker).\n2. Add GET /api/pt/models: curated base list unioned with SELECT DISTINCT model FROM tasks.\n3. Add a useModels() hook in ProjectTracker.jsx and point all four dropdowns at it.\n4. Update project-creation steering to record the session model verbatim and note self-registration.\n5. Validate and test the endpoint end to end.',
    done: 'tasks.model is now VARCHAR(100). New GET /api/pt/models returns Auto + curated base unioned with used values. ProjectTracker.jsx uses a useModels() hook for all four lists. Steering updated. Verified endpoint returns Claude Opus 4.8. New Kiro models now self-register with no schema or code change.'
  },
  {
    ...COMMON,
    title: 'Group tasks by phase in project detail',
    description: 'When opening a project, group its tasks by phase instead of status, since projects are built in phases. Keep a toggle to switch back to status grouping.',
    priority: 'Medium', shirt_size: 'S', phase: 1, est_hours: 3, actual_hours: 0.3,
    plan: '1. Add a groupBy state (default "phase") to ProjectDetail.\n2. Build groups by phase (sorted, No Phase last) with generic key/label/color.\n3. Generalize the group header/collapse rendering off the group key/label/color.\n4. Add a "Group by: Phase | Status" control to the filter bar.\n5. Validate frontend syntax.',
    done: 'ProjectDetail now groups tasks by phase by default (Phase 1, Phase 2, ... then No Phase), collapsible, with a Group by Phase/Status toggle in the filter bar. Frontend validation passed.'
  }
]

async function main() {
  console.log(`Logging ${TASKS.length} completed tasks to project ${PROJECT_ID}`)
  for (const t of TASKS) {
    const { id } = await api('/pt/tasks', t)
    console.log(`  #${id} ${t.title} [${t.status}] est ${t.est_hours}h / actual ${t.actual_hours}h`)
  }
  console.log('Done.')
}
main().catch(e => { console.error('Error:', e.message); process.exit(1) })
