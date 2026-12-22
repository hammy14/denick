#!/usr/bin/env node
// Work-tasks progress writer: PUT /pt/tasks/:id/progress via the API with a
// token signed from the Denick JWT_SECRET. Usage:
//   node scripts/pt-progress.mjs <taskId> <status> [actualHours]
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '2h' })

const [, , id, status, actual] = process.argv
if (!id || !status) { console.error('usage: pt-progress.mjs <id> <status> [actualHours]'); process.exit(1) }
const body = { status }
if (actual != null && actual !== '') body.actual_hours = Number(actual)

const res = await fetch(`${API}/pt/tasks/${id}/progress`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body),
})
const text = await res.text()
console.log(`task ${id} -> ${status}${actual ? ` (${actual}h)` : ''}: HTTP ${res.status} ${text}`)
if (!res.ok) process.exit(1)
