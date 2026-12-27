#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })
const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  const data = await res.json(); if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`); return data
}
const MODEL = 'Claude Opus 4.8'
const PROJECT = {
  name: 'CaseCipher Project 36 Remediation 12242026',
  description: 'Remediate Project 36 items that were marked Done but were not actually complete (Dec 2026 audit). Verified gaps: auth login was broken (fixed under Project 123 #2562); #684 HttpOnly-cookie migration never happened (frontend still uses localStorage); #607 killer victim timeline missing (no table); #629 duplicate killer records mostly unfixed (96 dup rows across 46 names; only the Bianchi pair was fixed); #606 "250 profiles" padded by duplicates (154 unique). Also adds verification guardrails so "Done" reflects working functionality. Note: #686 production DB and #691 deployment were genuinely completed during the Dec 2026 VPS deployment work. Pills: [System]=audit-found defect, [Rec]=recommendation.',
  status: 'Active', site_id: 2
}
const TASKS = [
  { title: 'Deduplicate serial_killers and prevent recurrence (remediates #629)',
    description: '[System] #629 was marked Done but only the Kenneth Bianchi pair was fixed. Audit found 96 duplicate rows across 46 names (250 total vs 154 unique). Merge/remove duplicates keeping the most complete record, fix references, and add a guard so dupes cannot reappear.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Identify duplicate groups (GROUP BY name HAVING COUNT(*)>1) and inspect field completeness per row.\n2. For each group, pick the canonical row (most complete) and repoint any child references (victims, reviews, ratings, coordinates) to it.\n3. Delete the redundant rows inside a transaction; back up serial_killers first.\n4. Add a UNIQUE index or an application-level guard on a normalized name/key to prevent re-introduction.\n5. Re-run counts to confirm unique == total; verify the map/list/profile still resolve.\n6. Record the new real unique count.' },
  { title: 'Migrate auth from localStorage token to HttpOnly cookies (remediates #684)',
    description: '[System] #684 was marked Done but the frontend still stores the JWT in localStorage (AuthContext.jsx, services/api.js). The HttpOnly cookie helpers already exist in middleware/security.js but are unused. Wire them in and stop exposing the token to JS (XSS hardening).',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Update login/register to set the JWT via setAuthCookie (HttpOnly, Secure, SameSite) instead of returning it for localStorage.\n2. Update authMiddleware to read the token from the cookie (getTokenFromCookie) with a transitional header fallback.\n3. Add a logout endpoint that clears the cookie; add CSRF protection for state-changing requests.\n4. Update the frontend (AuthContext, api client) to rely on credentialed requests (withCredentials) and stop reading/writing localStorage token.\n5. Confirm CORS allows credentials for the prod origin.\n6. Verify login, authed calls, refresh persistence, and logout on dev and prod.' },
  { title: 'Implement killer victim timeline (remediates #607)',
    description: '[System] #607 ("victim timeline data for all killers") was marked Done but no victim_timeline table exists. Add the schema, populate from available case data, and surface a timeline on killer profiles.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 10, model: MODEL,
    plan: '1. Design a victim_timeline schema (killer_id FK, date/approx, location, victim name/age, description, source).\n2. Create the table (idempotent migration) with indexes on killer_id and date.\n3. Populate from existing structured data where available; mark coverage gaps rather than fabricating.\n4. Add an API endpoint to fetch a killer timeline.\n5. Render an accessible timeline component on the killer profile (reuse CaseTimeline patterns).\n6. Add a test for the endpoint and verify a few profiles end-to-end.' },
  { title: 'Add automated smoke tests for critical flows (guardrail for #608/#690)',
    description: '[Rec] The two verification tasks (#608 verify login, #690 pre-deployment checks) were marked Done while login, the map dependency, and the cold-case data were actually broken. Add automated smoke tests so a "verified" status reflects working functionality.',
    type: 'Chore', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 5, effort: 3,
    plan: '1. Write API smoke tests: /api/health, /api/killers (data + pagination), /api/cold-cases (data), /api/auth register+login+reset happy path.\n2. Add a frontend build + route-render check for key pages (home, map, cold cases, login).\n3. Assert the map dependency (leaflet.heat) resolves and the map data endpoints return rows.\n4. Wire the suite into pre-deploy (npm script) so deploy.sh can run it.\n5. Document how to run it and what green means.\n6. Run it against dev and record results.' },
  { title: 'Full re-verification of remaining Project 36 Done claims',
    description: '[Rec] Only a sample was audited. Do a complete pass over all 46 Project 36 tasks, verify each against code/DB/live, and correct the tracker status for any other false-Done items (set them back to Backlog with notes).',
    type: 'Spike', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Enumerate all 46 Project 36 tasks and their claims.\n2. For each, define a concrete verification (code grep, DB query, or live request).\n3. Run the checks and mark each genuinely-done / partial / false-done with evidence.\n4. For false-Done items, reopen them (Backlog) in the tracker with a note, or fold into this remediation project.\n5. Produce a short report of real completion vs claimed.\n6. Share the corrected status.' },
  { title: 'Re-expand to 250+ unique killer profiles after dedup (remediates #606 padding)',
    description: '[Rec] #606 ("250+ profiles") is padded: 250 rows but only 154 unique. After dedup, optionally restore a genuine 250+ UNIQUE count from licensed/open sources. Droppable if the real 154 is acceptable.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL, impact: 2, effort: 3,
    plan: '1. After dedup, confirm the true unique count (~154).\n2. Decide the target (e.g. 250 unique) and acceptable sources (open/licensed only).\n3. Source and validate additional unique profiles (no duplicates by normalized name).\n4. Import with the dedup guard enforced.\n5. Verify counts and that new rows render on list/map/profile.\n6. Update data-source documentation.' }
]
function assertTasks(ts){ ts.forEach((t,i)=>{const m=[];if(!t.assignee)m.push('assignee');if(!t.model)m.push('model');if(t.est_hours==null)m.push('est_hours');if(m.length)throw new Error(`Task #${i+1} "${t.title}" missing: ${m.join(', ')}`)}) }
async function main(){
  try{
    assertTasks(TASKS)
    const { id } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${id}: ${PROJECT.name}`)
    let n=0; for(const t of TASKS){ await api('/pt/tasks', { ...t, project_id: id }); console.log(`  + [P${t.phase}] ${t.title}`); n++ }
    console.log(`Done - project ${id} with ${n} tasks`)
  }catch(e){ console.error('Error:', e.message); process.exit(1) }
}
main()
