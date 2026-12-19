#!/usr/bin/env node
// Update a Project Tracker task's status (and optional actual_hours) via the API.
// Usage: node scripts/ptprog.mjs <taskId> <status> [actualHours]
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const [, , id, status, actual] = process.argv
if (!id || !status) { console.error('usage: ptprog.mjs <id> <status> [actualHours]'); process.exit(1) }

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '10m' })
const body = { status }
if (actual != null) body.actual_hours = parseFloat(actual)

const res = await fetch(`${API_BASE}/pt/tasks/${id}/progress`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body)
})
const data = await res.json().catch(() => ({}))
if (!res.ok) { console.error(`#${id} -> ${res.status} ${data.error || ''}`); process.exit(1) }
console.log(`#${id} -> ${status}${actual != null ? ` (actual ${actual}h)` : ''}`)
