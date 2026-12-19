#!/usr/bin/env node
// Usage: node scripts/pt-progress.js <taskId> <status> [actualHours]
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '2h' })

const [, , taskId, status, actualHours] = process.argv
const body = { status }
if (actualHours !== undefined) body.actual_hours = Number(actualHours)

const res = await fetch(`${API_BASE}/pt/tasks/${taskId}/progress`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body)
})
if (!res.ok) { console.error(`failed: ${(await res.json()).error || res.status}`); process.exit(1) }
console.log(`#${taskId} -> ${status}${actualHours !== undefined ? ` (${actualHours}h)` : ''}`)
