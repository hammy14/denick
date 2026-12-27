#!/usr/bin/env node
/**
 * Registers Coach Eric (coacheric.net) in the Denick registry:
 *   1. Creates the site row (Auth DB) via POST /api/sites  (admin)
 *   2. Creates a tracked project under that site via POST /api/pt/projects
 *
 * Requires the Denick backend running on localhost:3001.
 * Run from the Denick workspace:
 *   node scripts/create-coacheric-site-registration-12212026.js
 */
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'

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

const SITE = {
  name: 'Coach Eric',
  icon: '🥅',
  icon_path: '/site-icons/coacheric.svg',
  db_name: 'CoachEric',
  domain: 'coacheric.net',
  local_port: 5178,
  db_prefix: '',
  theme_color: '#3BA7E6',
  is_active: 1,
  description:
    'Family-friendly soccer lessons and videos that teach kids to learn, play, and love the game.',
  directory: '/Users/endimac/coacheric',
  backend_command: 'node server.js',
  backend_port: 5008,
  backend_dir: '',
  frontend_command: 'npm run dev',
  frontend_port: 5178,
  frontend_dir: '',
}

const PROJECT = (siteId) => ({
  name: 'Coach Eric — Site Build',
  description:
    'Initial build of coacheric.net: content-first Vite + React site (Home, Lessons, Videos, About, Get Started). Express + MySQL backend (:5008) and monetization planned. Deploy to GoDaddy VPS.',
  status: 'Active',
  site_id: siteId,
})

async function main() {
  console.log('→ Creating site "Coach Eric"...')
  const site = await api('/sites', SITE)
  console.log(`  ✓ site created, id=${site.id}`)

  console.log('→ Creating tracked project under the site...')
  const project = await api('/pt/projects', PROJECT(site.id))
  console.log(`  ✓ project created, id=${project.id}`)

  console.log('\nDone. Coach Eric is registered in Denick (site + project).')
}

main().catch((err) => {
  console.error('✗ Registration failed:', err.message)
  process.exit(1)
})
