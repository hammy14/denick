#!/usr/bin/env node
// Work-tasks helper: mark a task In Progress (start timer) or Done (record actual_hours).
// Usage: node scripts/pt-progress.js start <taskId>
//        node scripts/pt-progress.js done <taskId>
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import fs from 'fs'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '2h' })
const [, , action, id] = process.argv
const stampFile = `/tmp/pt_${id}.start`

async function ptPut(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${path} failed: ${(await res.json().catch(() => ({}))).error || res.status}`)
}

;(async () => {
  if (action === 'start') {
    fs.writeFileSync(stampFile, String(Date.now()))
    await ptPut(`/pt/tasks/${id}/progress`, { status: 'In Progress' })
    console.log(`#${id} -> In Progress`)
  } else if (action === 'done') {
    const started = fs.existsSync(stampFile) ? Number(fs.readFileSync(stampFile, 'utf8')) : Date.now()
    const actual = Math.max(0.05, Math.round(((Date.now() - started) / 3600000) * 100) / 100)
    await ptPut(`/pt/tasks/${id}/progress`, { status: 'Done', actual_hours: actual })
    console.log(`#${id} -> Done (${actual}h actual)`)
  } else {
    console.error('usage: pt-progress.js <start|done> <taskId>'); process.exit(1)
  }
})().catch(e => { console.error('Error:', e.message); process.exit(1) })
