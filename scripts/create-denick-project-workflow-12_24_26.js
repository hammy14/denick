#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'

dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing from /Users/endimac/denick/.env')

const token = jwt.sign(
  { id: 1, role: 'admin', name: 'Kiro' },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
)

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const PROJECT = {
  name: 'Denick Project Workflow and Ideas Prompt Enhancements 12_24_26',
  description: 'Improve the project-creation and work-tasks steering workflows around a simple one-project-per-request contract, make task execution site-aware and recoverable, and update the Ideas Copy AI Prompt without losing Idea Bucket data or history.',
  status: 'Active',
  site_id: 3
}

const TASKS = [
  {
    title: 'Protect Idea Bucket Data During Save and Prompt Copy',
    description: 'System issue: the AI Project save flow can delete and recreate the entire site bucket, losing lifecycle status, impact, effort, navigation context, and asked history. The copy flow can also mark Declined items as Asked and report success after a clipboard failure. Make these operations non-destructive, site-scoped, and failure-safe.',
    type: 'Bug',
    status: 'Backlog',
    priority: 'Critical',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 1,
    est_hours: 6,
    model: 'GPT 5.6 Sol',
    plan: '1. Trace AIProjectModal saveToBucket, IdeaBucket copyPrompt, and the Idea Bucket API mutations.\n2. Replace delete-and-recreate saving with non-destructive updates that preserve status, scores, navigation metadata, timestamps, and history.\n3. Scope mark-asked requests to the active site and selected item IDs, and reject IDs that do not belong to that site.\n4. Exclude Declined and Asked records from prompt candidates unless the user explicitly restores or selects them.\n5. Update item status only after clipboard copying and the API request both succeed; show an error and retain state on failure.\n6. Verify existing bucket records retain all metadata through save, copy, retry, and failure cases.'
  },
  {
    title: 'Persist Reliable Work-Task Timing and Recovery State',
    description: 'System issue: work-tasks uses an in-memory start timestamp that cannot survive a new Kiro session, while the fallback permits guessed actual time. Persist execution timing and status transitions so actual_hours remains measured and resumable.',
    type: 'Bug',
    status: 'Backlog',
    priority: 'High',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 1,
    est_hours: 8,
    model: 'GPT 5.6 Sol',
    plan: '1. Define timing behavior for start, interruption, resume, blocked, manual, failed, and completed transitions.\n2. Add an idempotent tracker migration for the minimum persisted timing state needed to resume without counting idle or blocked time.\n3. Extend the progress API to validate task existence, apply valid transitions, and update accumulated measured time safely.\n4. Return enough timing state for a later session to resume the task without inventing a start time.\n5. Update work-tasks steering to use persisted timing and prohibit estimated or guessed actual_hours values.\n6. Test same-session completion, cross-session resume, blocked time, repeated requests, missing task IDs, and invalid timestamps.'
  },
  {
    title: 'Harden Project Creation for One-Project Requests',
    description: 'User request: simplify project-creation around one prompt, one site, one project, and one approval. Add clear scope handling, concise questions, appropriately sized plans, final duplicate protection, and retry-safe creation reporting.',
    type: 'Change Request',
    status: 'Backlog',
    priority: 'High',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 2,
    est_hours: 8,
    model: 'GPT 5.6 Sol',
    plan: '1. Add a one-prompt-one-project contract and a structured Site, Project, Mode, and Requests input example.\n2. Require an explicit site in multi-root contexts and recommend separate projects when request bullets cover unrelated areas.\n3. Require all blocking questions in one response with recommended defaults, and limit unrelated recommendation tasks.\n4. Scale plan depth by task size, add acceptance criteria, and split XL work unless a clear dependency requires it to remain whole.\n5. Remove estimated AI time from approval totals and correct site_id documentation to reference the complete Site IDs table.\n6. Add a final duplicate check immediately before writes and define safe recovery after partial project or task creation.\n7. Require a final creation report containing the project ID, every task ID, and any incomplete writes.\n8. Keep the user-level and Denick workspace steering copies synchronized and verify they are identical.'
  },
  {
    title: 'Harden Work-Tasks for Site-Aware Safe Execution',
    description: 'User request: update work-tasks so each invocation handles one project and site, edits the correct repository, preserves existing changes, uses meaningful task states, and records concrete completion evidence.',
    type: 'Change Request',
    status: 'Backlog',
    priority: 'High',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 2,
    est_hours: 8,
    model: 'GPT 5.6 Sol',
    plan: '1. Require one project and one site per invocation, and stop for confirmation when requested IDs span projects or sites.\n2. Map each site_id to its repository and determine validation commands from that repository instead of assuming Denick conventions.\n3. Add a Git preflight that reports relevant existing modifications and prohibits resets, overwrites, or unrelated cleanup.\n4. Define In Progress for active work, Blocked for dependencies, Manual for human-only steps, and Done only after acceptance criteria and validation pass.\n5. Require the done field to summarize changed files, delivered behavior, tests, validation commands, and any remaining limitations.\n6. Re-read code and tracker state before resuming partially completed work, and never reimplement tasks already marked Done.\n7. Use targeted checks per task plus the target repository build or validation suite before closing the batch.\n8. Synchronize and compare the user-level and Denick workspace work-tasks steering copies.'
  },
  {
    title: 'Upgrade Ideas Copy AI Prompt for One-Project Requests',
    description: 'User request: make the Ideas Copy AI Prompt create a focused, ready-to-paste one-project request with an explicit site, required project title, mode, selected source ideas, and navigation context.',
    type: 'Enhancement',
    status: 'Backlog',
    priority: 'High',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 2,
    est_hours: 6,
    model: 'GPT 5.6 Sol',
    plan: '1. Add selection controls so the user chooses which active ideas belong to the next project.\n2. Require a project title and provide a clear default mode of Create after approval.\n3. Generate a structured prompt containing #project-creation, Site, Project, Mode, Idea Bucket IDs, and Requests.\n4. Include Tab and Sub-tab or Page context in each request when the idea has navigation metadata.\n5. Copy only selected eligible ideas and mark only those records as Asked after confirmed success.\n6. Keep Copy AI Prompt as a copy operation rather than creating a tracker project automatically.\n7. Reuse one prompt-building helper where the Idea Bucket and AI Project modal need the same output contract.\n8. Verify keyboard, empty-state, selection, title validation, clipboard fallback, and toast behavior.'
  },
  {
    title: 'Add Regression Tests for Prompt and Progress Workflows',
    description: 'Recommendation: add focused automated coverage for the high-risk Idea Bucket prompt and task-progress transitions so future steering and tracker changes do not reintroduce data loss, cross-site updates, duplicate creation, or inaccurate timing.',
    type: 'Chore',
    status: 'Backlog',
    priority: 'Medium',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 3,
    est_hours: 5,
    model: 'GPT 5.6 Sol',
    impact: 5,
    effort: 3,
    plan: '1. Extract or expose pure prompt-generation logic so it can be tested without rendering the full tracker page.\n2. Test selected-item filtering, required titles, navigation context, source IDs, and structured prompt output.\n3. Test clipboard and API failures to confirm no Idea Bucket lifecycle fields change on failure.\n4. Test site ownership checks and metadata preservation for save and mark-asked operations.\n5. Test task start, interruption, resume, blocked, manual, completion, duplicate request, and missing-ID transitions.\n6. Test final duplicate checks and partial project-creation recovery behavior.\n7. Run the focused tests, existing Vitest suite, syntax validation, frontend validation, and production build.'
  }
]

function assertTasks(tasks) {
  tasks.forEach((task, index) => {
    const missing = []
    if (!task.assignee || !String(task.assignee).trim()) missing.push('assignee')
    if (!task.model || !String(task.model).trim()) missing.push('model')
    if (task.est_hours == null || task.est_hours === '') missing.push('est_hours')
    if (!task.plan || task.plan.split('\n').length < 5) missing.push('plan with at least 5 steps')
    if (missing.length) throw new Error(`Task #${index + 1} "${task.title}" is missing: ${missing.join(', ')}`)
  })
}

async function main() {
  assertTasks(TASKS)

  const projects = await request('/pt/projects?site_id=3')
  const duplicate = projects.find(project => project.site_id === PROJECT.site_id && project.name.toLowerCase() === PROJECT.name.toLowerCase())
  if (duplicate) throw new Error(`Exact project already exists as #${duplicate.id}: ${duplicate.name}`)

  const { id: projectId } = await request('/pt/projects', {
    method: 'POST',
    body: JSON.stringify(PROJECT)
  })
  console.log(`Created project #${projectId}: ${PROJECT.name}`)

  const createdTasks = []
  try {
    for (const task of TASKS) {
      const { id } = await request('/pt/tasks', {
        method: 'POST',
        body: JSON.stringify({ ...task, project_id: projectId })
      })
      createdTasks.push({ id, title: task.title })
      console.log(`Created task #${id}: ${task.title}`)
    }
  } catch (error) {
    console.error(`Partial creation: project #${projectId} has ${createdTasks.length}/${TASKS.length} requested tasks.`)
    console.error(`Created task IDs: ${createdTasks.map(task => task.id).join(', ') || 'none'}`)
    throw error
  }

  console.log(`Done: project #${projectId} created with ${createdTasks.length} tasks.`)
  console.log(`Task IDs: ${createdTasks.map(task => task.id).join(', ')}`)
}

main().catch(error => {
  console.error('Error:', error.message)
  process.exit(1)
})
