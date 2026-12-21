#!/usr/bin/env node
/**
 * Create project "SoccerBeacon Codebase Review 12192026" (Site 4) via the
 * Project Tracker REST API. Run from the denick repo root (loads JWT_SECRET).
 */
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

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

const PROJECT = {
  name: 'SoccerBeacon Codebase Review 12192026',
  description: 'Full codebase review of the deployed SoccerBeacon (Next.js + Express on the GoDaddy VPS). Fixes the reported in-app navigation failure (Teams/Matches) and leaderboard, closes data gaps found during review (players, match events), and adds enhancements (per-page SEO, websockets, favorites). Users are confirmed managed via the shared tex7275_Auth table (site_id=4) through the Denick Admin Tool.',
  status: 'Active',
  site_id: 4
}

const COMMON = { status: 'Backlog', assignee: 'Eric', model: 'Claude Opus 4.8' }

const TASKS = [
  // ── Phase 1: Reported bugs ──────────────────────────────────────────────────
  {
    ...COMMON, phase: 1, type: 'Bug', priority: 'Critical', shirt_size: 'M', est_hours: 6,
    title: 'Fix Teams/Matches in-app navigation ("page can\'t load")',
    description: 'Clicking the Teams/Matches nav links fails ("page can\'t load / not found"), while a direct load/refresh returns 200. Root cause: Next.js client navigation issues an RSC request that the reverse proxy answers with 307 -> /teams?_rsc instead of the RSC payload, breaking the client router. Affects all in-app nav. (Source: your ask; root cause is a system/proxy issue.)',
    plan: '1. Reproduce client-side nav to /teams and /matches; capture the RSC request (RSC / Next-Router-* headers) and the 307 -> ?_rsc response.\n2. Determine where it breaks: cPanel nginx cache not varying on the RSC header, or Apache mod_proxy dropping the header.\n3. Make the proxy forward RSC/Next-Router-* headers and bypass the nginx cache for RSC requests (Vary/no-cache), mirroring how the API proxy was fixed.\n4. Re-test client navigation across all nav routes returns proper RSC payloads (no 307 loop).\n5. Verify Teams/Matches load on click on prod; smoke-test the rest.\n6. Deploy and re-run the page smoke test.'
  },
  {
    ...COMMON, phase: 1, type: 'Bug', priority: 'Medium', shirt_size: 'S', est_hours: 3,
    title: 'Finish Leaderboard page (Clean Sheets tab)',
    description: 'Top Scorers and Top Assists tabs were repointed to the populated top_scorers table (done). The Clean Sheets tab still queries empty match tables and renders blank. (Source: your ask.)',
    plan: '1. Verify Top Scorers/Assists return live data on prod.\n2. Clean-sheets endpoint queries empty players/match tables — decide: hide the tab until match data exists, or compute clean sheets from matches/standings.\n3. Implement the chosen path in routes/leaderboards.js and app/leaderboards/page.tsx.\n4. Ensure graceful empty states.\n5. Deploy (backend/frontend as needed) and verify.'
  },

  // ── Phase 2: Data gaps / system issues ──────────────────────────────────────
  {
    ...COMMON, phase: 2, type: 'Bug', priority: 'High', shirt_size: 'M', est_hours: 5,
    title: 'Populate player rosters (players table empty)',
    description: 'The players table is empty (syncPlayers never ran), so /players and /players/[id] are empty and top_scorers rows have no linked player_id. Player squads are available on the football-data free tier. (Source: system issue found in review.)',
    plan: '1. Review syncPlayers / team squad path (football-data getTeam includes squad).\n2. Ensure players insert maps api_player_id + team_id and is rate-limit aware.\n3. Run the sync for the 8 free-tier leagues\u2019 teams.\n4. Verify /players and /players/[id] populate with real rosters.\n5. Backfill top_scorers.player_id where names match.\n6. Confirm the scheduler keeps rosters fresh.'
  },
  {
    ...COMMON, phase: 2, type: 'Bug', priority: 'High', shirt_size: 'L', est_hours: 10,
    title: 'Sync match events & statistics',
    description: 'match_events and match_statistics are empty, so match detail timelines/stats and the cards leaderboards are blank. Depends on the football-data tier providing event data (Eric has a paid key). (Source: system issue found in review.)',
    plan: '1. Confirm the football-data tier returns match events/lineups with the paid key.\n2. Enable/implement syncMatchEvents + match_statistics population for finished matches.\n3. Populate goals/cards into match_events and per-match stats into match_statistics.\n4. Verify match detail timeline and stats render.\n5. Feed the cards/clean-sheets leaderboards from this data.\n6. Add to the scheduler cron with rate limiting.'
  },
  {
    ...COMMON, phase: 2, type: 'Bug', priority: 'Medium', shirt_size: 'S', est_hours: 3,
    title: 'Fill or gate clean-sheets / yellow / red leaderboards',
    description: 'The clean-sheets, yellow-cards and red-cards leaderboard endpoints query empty players/match_events tables and return []. (Source: system issue found in review.)',
    plan: '1. Once match-events data exists, repoint these endpoints to the real data.\n2. If data is unavailable, hide those tabs/endpoints with graceful empty states.\n3. Update routes/leaderboards.js and the leaderboards page accordingly.\n4. Verify endpoints return data or are cleanly hidden.\n5. Deploy + verify.'
  },

  // ── Phase 3: Enhancements ───────────────────────────────────────────────────
  {
    ...COMMON, phase: 3, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Per-page SEO metadata',
    description: 'Every page currently renders the same generic <title>. Add dynamic per-route metadata for real SEO. (Source: recommendation.)',
    plan: '1. Audit current metadata (all titles identical).\n2. Add generateMetadata per route (home, leagues, teams, players, matches, competitions, articles + detail pages) with dynamic title/description/canonical/OpenGraph.\n3. Use the existing lib/seo and structured-data helpers.\n4. Verify unique titles + OG/Twitter tags render per page.\n5. Re-check sitemap + JSON-LD alignment.\n6. Deploy and validate with Lighthouse/a crawler.'
  },
  {
    ...COMMON, phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'S', est_hours: 3,
    title: 'Native websockets for live scores',
    description: 'socket.io currently runs over HTTP long-polling through the proxy. Enable native websockets for lower-latency live updates. (Source: recommendation.)',
    plan: '1. mod_proxy_wstunnel is already loaded on the server.\n2. Add a websocket proxy rule to tunnel /socket.io WS upgrades to 127.0.0.1:5102 (needs a root/WHM vhost include, like proxyfix.conf).\n3. Verify socket.io negotiates the websocket transport (not just polling).\n4. Confirm live-score push latency improves.\n5. Document the root include alongside the AllowPerDirProxy note.'
  },
  {
    ...COMMON, phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'L', est_hours: 12,
    title: 'User favorites / follow teams & leagues',
    description: 'Let signed-in users follow teams, leagues and competitions and see a personalized view. (Source: recommendation.)',
    plan: '1. Add a favorites table (user_id, entity_type, entity_id, site_id) in tex7275_SoccerBeacon.\n2. Auth-gated CRUD endpoints for favorites.\n3. Follow/unfollow buttons on team/league/competition pages.\n4. A "My Feed"/favorites view aggregating followed entities\u2019 fixtures & news.\n5. Tests + deploy.'
  },
  {
    ...COMMON, phase: 3, type: 'Change Request', priority: 'Low', shirt_size: 'S', est_hours: 2,
    title: 'Verify SoccerBeacon users manageable in Denick Admin',
    description: 'SoccerBeacon users live in shared tex7275_Auth with site_id=4 and have no SoccerBeacon-side admin. Confirm the Denick Admin Tool surfaces and manages site_id=4 users. (Source: your ask / recommendation.)',
    plan: '1. In Denick Admin user management, filter users by site_id=4.\n2. Confirm SoccerBeacon registrations appear and role/active are editable.\n3. If the admin does not filter by site, add a site filter.\n4. Document the SoccerBeacon user-management flow.\n5. Verify end to end.'
  }
]

async function main() {
  const { id: projectId } = await api('/pt/projects', PROJECT)
  console.log(`Created project ${projectId}: ${PROJECT.name}`)
  let n = 0
  for (const t of TASKS) {
    await api('/pt/tasks', { ...t, project_id: projectId })
    n++
    console.log(`  [${n}/${TASKS.length}] P${t.phase} ${t.title}`)
  }
  console.log(`Done — project ${projectId} created with ${n} tasks`)
}
main().catch((e) => { console.error('Error:', e.message); process.exit(1) })
