#!/usr/bin/env node
// Work-tasks helper. Timing is now measured and persisted SERVER-SIDE by the
// progress API (started_at / work_started_at / accumulated_seconds on the task),
// so it survives a new Kiro session and never relies on a local /tmp stamp or a
// guessed duration.
//
// Usage:
//   node scripts/pt-progress.js start   <taskId>           -> status In Progress (starts/resumes the clock)
//   node scripts/pt-progress.js pause   <taskId> [status]  -> banks time, stops the clock (default status Blocked)
//   node scripts/pt-progress.js done    <taskId> [hours]   -> status Done; actual_hours = measured time unless <hours> given
//   node scripts/pt-progress.js status  <taskId>           -> print the task's persisted timing state
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })
const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '2h' })
const [, , action, id, extra] = process.argv

async function ptPut(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

;(async () => {
  if (!id) { console.error('usage: pt-progress.js <start|pause|done|status> <taskId> [status|hours]'); process.exit(1) }
  if (action === 'start') {
    const d = await ptPut(`/pt/tasks/${id}/progress`, { status: 'In Progress' })
    console.log(`#${id} -> In Progress (clock running; ${d.timing?.accumulated_seconds || 0}s banked so far)`)
  } else if (action === 'pause') {
    const status = extra || 'Blocked'
    const d = await ptPut(`/pt/tasks/${id}/progress`, { status })
    console.log(`#${id} -> ${status} (banked ${d.timing?.accumulated_seconds || 0}s measured)`)
  } else if (action === 'done') {
    // Pass explicit hours only to override the measured value; otherwise the
    // server derives actual_hours from accumulated measured time.
    const body = { status: 'Done' }
    if (extra != null && extra !== '') body.actual_hours = Number(extra)
    const d = await ptPut(`/pt/tasks/${id}/progress`, body)
    console.log(`#${id} -> Done (${d.timing?.actual_hours}h actual${body.actual_hours != null ? ', explicit' : ', measured'})`)
  } else if (action === 'status') {
    // Read-only: a resuming session can inspect state without changing anything.
    const res = await fetch(`${API_BASE}/pt/tasks`, { headers: { Authorization: `Bearer ${token}` } })
    const tasks = await res.json()
    const t = Array.isArray(tasks) ? tasks.find(x => x.id === Number(id)) : null
    if (!t) { console.error(`#${id} not found`); process.exit(1) }
    console.log(`#${id} [${t.status}] started_at=${t.started_at || '—'} running=${!!t.work_started_at} accumulated=${t.accumulated_seconds || 0}s actual_hours=${t.actual_hours ?? '—'}`)
  } else {
    console.error('usage: pt-progress.js <start|pause|done|status> <taskId> [status|hours]'); process.exit(1)
  }
})().catch(e => { console.error('Error:', e.message); process.exit(1) })
