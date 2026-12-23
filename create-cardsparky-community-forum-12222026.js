#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })
const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })
async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}
const MODEL = 'Claude Opus 4.8'
const PROJECT = {
  name: 'CardSparky Community Forum 12222026',
  description: 'The deferred native community forum, split out of the Account Section Overhaul so the forum commitment (moderation, spam control, storage, and legal exposure for user-generated content) is tracked and sequenced on its own. Today the forum frontend is 100% mock and the backend (routes/community-forum.js, communityForumService) is unmounted with no tables. This project mounts and wires it properly: categories/threads/posts/likes, authenticated and validated writes with rate limiting and a profanity/spam filter, moderation tooling, gamification derived from real activity, and a user-content ToS. Do not start until the forum is confirmed a launch priority. Site: CardSparky.',
  status: 'Active', site_id: 1,
}
const TASKS = [
  { title: 'Mount community-forum.js + create forum tables', description: 'Mount the existing but dormant routes/community-forum.js under requireAuth and create the tables it expects (categories, threads, posts, likes) with idempotent, owner-aware migrations. Replace the frontend hardcoded categories/threads with real data.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 12, model: MODEL, plan: '1. Create idempotent migrations for forum categories, threads, posts, and likes.\n2. Mount community-forum.js under requireAuth with correct authorization.\n3. Reconcile the service schema with the new tables.\n4. Seed a starter set of categories.\n5. Verify endpoints return real data.\n6. Smoke-test CRUD paths.' },
  { title: 'Wire the forum UI (categories, threads, posts, likes)', description: 'Replace the mock CommunityForumPage with real data via authFetch: browse categories, read/create threads, post replies, and like posts.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 12, model: MODEL, plan: '1. Wire category list and thread list to the mounted endpoints.\n2. Build thread detail with posts and reply composer.\n3. Wire create-thread, post-reply, and like via authFetch.\n4. Handle loading/empty/error states.\n5. Keep badge styles scoped to the page.\n6. Build and test the full read/write flow.' },
  { title: 'Secure forum writes (auth, validation, rate limit, profanity filter)', description: 'Before any public exposure, all forum writes must require auth, validate input with vStr, enforce rate limiting, and pass a profanity/spam filter.', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL, plan: '1. Require requireAuth on all write endpoints.\n2. Validate and length-cap inputs with vStr.\n3. Add per-user rate limiting on thread/post creation.\n4. Add a profanity/spam filter on submitted content.\n5. Return clear validation errors.\n6. Test abusive and malformed inputs.' },
  { title: 'Moderation tooling (flag, remove, admin review)', description: 'Give admins/moderators the ability to flag, hide, and remove threads/posts, and review a moderation queue. Essential before launch given legal exposure for user-generated content.', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL, plan: '1. Add flag/report on threads and posts.\n2. Build an admin moderation queue (review flagged content).\n3. Add hide/remove and restore actions (admin only).\n4. Log moderation actions.\n5. Notify authors where appropriate.\n6. Test the moderation lifecycle.' },
  { title: 'Gamification derived from real activity', description: 'Replace the fake hardcoded points/badges with values derived from real post/like activity. Keep badge styles scoped to the page (the old global .badge conflict is resolved).', type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 2, effort: 3, plan: '1. Define point/badge rules from real activity (posts, likes received, tenure).\n2. Compute points server-side from actual counts (no stored counter).\n3. Award badges from thresholds.\n4. Render reputation on author rows, scoped styles only.\n5. Backfill from existing activity.\n6. Test with seeded activity.' },
  { title: 'User-generated content ToS / legal', description: 'Draft and publish a user-content policy and community guidelines (acceptable use, takedown process, liability) before the forum is public. Legal review required.', type: 'Spike', status: 'Manual', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 4, model: MODEL, impact: 4, effort: 2, plan: '1. Draft community guidelines and acceptable-use policy.\n2. Define a takedown/DMCA-style process.\n3. Address liability for user-generated content with counsel.\n4. Surface the policy at posting time.\n5. Gate forum go-live on policy acceptance.' },
]
function assertTasks(tasks) { tasks.forEach((t, i) => { const m = []; if (!t.assignee) m.push('assignee'); if (!t.model) m.push('model'); if (t.est_hours == null) m.push('est_hours'); if (m.length) throw new Error(`Task #${i + 1} "${t.title}" missing: ${m.join(', ')}`) }) }
async function main() {
  try {
    assertTasks(TASKS)
    const { id } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${id}: ${PROJECT.name}`)
    let n = 0
    for (const t of TASKS) { await api('/pt/tasks', { ...t, project_id: id }); n++ }
    console.log(`Done - ${n} tasks`)
  } catch (e) { console.error('Error:', e.message); process.exit(1) }
}
main()
