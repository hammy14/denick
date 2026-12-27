#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const MODEL = 'Claude Opus 4.8'

const PROJECT = {
  name: 'SoccerBeacon Full Review Enhancements 12222026',
  description: 'Full-site review (12/22/2026) of SoccerBeacon covering overall UX (header height, login, color system), Articles, Leagues, Competitions, Teams, Players, and the Denick admin integration. Fixes critical bugs (auth scoping, broken Denick soccer route pointing at the legacy PitchPassport DB, competitions participants, broken players->team mapping, unpaginated players list, article loading), delivers the requested UI/layout changes (shorter headers, real crests/logos, consistent cards, unified brand color), adds data depth (team manager, Leaflet/OpenStreetMap stadium maps, richer league/competition info, league widgets, filling/hiding empty leagues), and routes content through Denick (fix /pp management + author articles via Denick Content -> Articles tab with league tagging). Free data sources only.',
  status: 'Active',
  site_id: 4
}

const TASKS = [
  // ── Phase 1: Critical fixes ───────────────────────────────────────────────
  {
    title: 'Scope authentication to SoccerBeacon (site_id=4) + seed admin + fix login errors',
    description: 'Login works at the API level but is not scoped to SoccerBeacon: any Auth user from any of the six sites can log in, there is no seeded SoccerBeacon admin, the login page reads the wrong error field (.message vs API .error), and the auth store is set inconsistently (isAuthenticated never set). Fix scoping, error surfacing, store consistency, and seed an admin.',
    type: 'Bug', status: 'Backlog', priority: 'Critical', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Scope login query to AND site_id=4 (shared tex7275_Auth) and lowercase the email to match register.\n2. Keep register forcing site_id=4; add a guard so cross-site accounts cannot authenticate on SoccerBeacon.\n3. Fix login page to read err.response?.data?.error so real messages (e.g. invalid password) show.\n4. Unify the auth store: have login page call store.login(user, token) so isAuthenticated is set; verify Header/FollowButton/profile all read a single source.\n5. Seed one SoccerBeacon Admin user (role Admin, site_id=4) and record the credential handoff securely.\n6. Test end-to-end: register, login (correct/wrong), logout, admin-gated route, and session persistence across reloads.'
  },
  {
    title: 'Repoint Denick SoccerBeacon management from legacy PitchPassport DB to live tex7275_SoccerBeacon',
    description: 'Denick routes/soccerBeacon.js (/pp/leagues, /pp/teams, /pp/players, /pp/competitions) query pools[\'PitchPassport\'] — the legacy DB, and a key that is not even registered — so Denick cannot manage the live SoccerBeacon content. Repoint to the live database and verify CRUD + the Denick PP admin pages.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 10, model: MODEL,
    plan: '1. Register tex7275_SoccerBeacon in Denick server.js DB_NAMES / pool bootstrap (and alias if needed).\n2. Change soccerBeacon.js db() from pools[\'PitchPassport\'] to pools[\'tex7275_SoccerBeacon\'].\n3. Audit the /pp/* CRUD for leagues, competitions, teams, players against the live schema (column names, response shapes).\n4. Point the Denick PP admin pages (src/pages/pp/*) at the corrected endpoints; add requireAuth/requireAdmin.\n5. Smoke-test: create/edit/delete a record in Denick and confirm it appears/changes on the live SoccerBeacon site.\n6. Remove or clearly deprecate any remaining PitchPassport references.'
  },
  {
    title: 'Fix Competitions detail: participants never render (wrong response shape)',
    description: 'competitions/[id]/page.tsx reads partRes.data.data for participants, but /competitions/:id/participants returns a bare array, so participants are always empty.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 2, model: MODEL,
    plan: '1. Change participants handling to partRes.data (array) with a `?? []` fallback.\n2. Confirm the competition object (bare) and participants both render.\n3. Audit sibling detail pages (teams, leagues, players, matches, articles) for the same wrapper/no-wrapper mismatch.\n4. Add a small empty-state when there are no participants.\n5. Test against a real competition id on the live API.'
  },
  {
    title: 'Repair broken players->team mapping from the squad sync',
    description: 'Players are mis-assigned to clubs (Kepa, Bruno Guimaraes, Illan Meslier all show under "Arsenal"). The squad sync is writing the wrong team_id, which corrupts player pages and any team-based content.',
    type: 'Bug', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Reproduce by sampling players.team_id vs their real clubs; quantify the breakage.\n2. Trace the sync (api_team_id -> teams.id resolution) to find why players collapse to one club.\n3. Fix the mapping so each player links to the correct team row.\n4. Re-run the sync or run a corrective UPDATE to repair existing rows.\n5. Spot-check a cross-section of players and team squad lists.\n6. Add a guard/log so a future bad mapping is caught early.'
  },
  {
    title: 'Players list: add pagination + working search (only 20 of 4,317 shown)',
    description: 'The players page fetches /players (default limit 20) with no pagination UI, so the vast majority of 4,317 players are unreachable. setPlayers also has no fallback if the shape changes.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL,
    plan: '1. Add page/limit state and pass them to /players; render total and page controls from the API pagination fields.\n2. Wire the search box and position filter to server-side params.\n3. Add `response.data.players ?? []` fallback and a loading/empty state.\n4. Debounce search input to avoid request spam.\n5. Verify navigation across pages and filters against the full 4,317-row dataset.'
  },
  {
    title: 'Articles: return league_name + make the page resilient (fix "Failed to load")',
    description: 'The list API returns only league_id (no join), so the UI never shows a league label; the page shows a hard error on any hiccup and has no empty-state. The reported "Failed to load articles" most likely came from the ea-nginx cache serving a stale/errored response.',
    type: 'Bug', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 1, est_hours: 3, model: MODEL,
    plan: '1. Join leagues.name as league_name in getAllArticles and getArticleBySlug.\n2. Update ArticleCard to show the league label and handle a null featured_image.\n3. Add a retry and an empty-state to the articles page instead of a bare error.\n4. Confirm the loading failure is gone now that nginx HTML caching is off; add a short no-store/handling note.\n5. Test the list and a detail page on the live site.'
  },

  // ── Phase 2: UI / layout ──────────────────────────────────────────────────
  {
    title: 'Shrink the nav header and page hero banners site-wide',
    description: 'The top nav (container py-4) and the per-page gradient hero banners (py-12) are taller than desired. Reduce both for a tighter layout.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan: '1. Reduce the Header container padding (py-4 -> py-2/py-3) keeping logo/nav aligned.\n2. Reduce page hero banners (py-12 -> py-6) across all pages.\n3. Verify responsive behavior on mobile and dark mode.\n4. Check for any layout shift or overlap with sticky elements.\n5. Review every page for consistent header height.'
  },
  {
    title: 'Teams: render real club crests in cards and detail (replace the emoji block)',
    description: 'All 156 teams have logo_url populated, but the teams card shows a green emoji placeholder. Render the crest.',
    type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan: '1. Replace the emoji block with an <img src=logo_url> in the teams list card.\n2. Add an initial/emoji fallback for a missing or broken image (onError).\n3. Apply the same crest treatment on the team detail header.\n4. Lazy-load images and constrain sizes for consistent layout.\n5. Test across leagues with varied crest aspect ratios.'
  },
  {
    title: 'Leagues: logo-forward card redesign (crest on neutral background)',
    description: 'League cards render the crest on a tall blue gradient block, so logos read as tiles. Redesign to foreground the crest on a clean background.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL,
    plan: '1. Replace the h-32 gradient block with a neutral/white crest area.\n2. Size crests consistently with an initial fallback.\n3. Keep country/confederation labels readable.\n4. Ensure dark-mode contrast.\n5. Verify all 15 leagues render cleanly.'
  },
  {
    title: 'Teams: consistent, outlined, equal-height cards',
    description: 'Team cards vary in height and look unframed, causing a ragged grid. Make them outlined and uniform.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Define a fixed-height card with a clear border/outline.\n2. Standardize crest, name, city/stadium placement with truncation.\n3. Align grid rows so cards match without internal scrolling.\n4. Make it responsive across breakpoints.\n5. Verify consistency with a full league of teams.'
  },
  {
    title: 'Players: redesign cards (outlined, better formatted, grouped)',
    description: 'Player cards are plain; improve formatting and information density. (No photos exist yet, so initials remain the fallback.)',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL,
    plan: '1. Outline the card and improve spacing/typography.\n2. Show team, nationality, squad number, and position.\n3. Use a clean initials avatar fallback until photos exist.\n4. Group or sort by position for scannability.\n5. Make responsive and test with paginated data.'
  },
  {
    title: 'Unify tab colors to a single SoccerBeacon brand accent',
    description: 'Pages currently use ad-hoc accents (blue/purple/green) with no meaning. Adopt one consistent brand accent across all tabs for a coherent identity.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'S', assignee: 'Eric', phase: 2, est_hours: 3, model: MODEL, impact: 2, effort: 1,
    plan: '1. Define a single brand accent token (match the SoccerBeacon logo/green identity).\n2. Replace per-page blue/purple/green accents (hero gradients, buttons, focus rings) with the token.\n3. Ensure accessible contrast in light and dark mode.\n4. Document the color usage so future pages stay consistent.\n5. Review every tab for a unified look.'
  },

  // ── Phase 3: Data depth ───────────────────────────────────────────────────
  {
    title: 'Teams: add manager field (manual entry) and display it',
    description: 'Teams have no manager column and the free data tier has none, so add a manual-entry field and surface it.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL,
    plan: '1. Add a manager column to teams (idempotent migration).\n2. Expose manager in the Denick team CRUD for manual entry.\n3. Display manager on the team detail page and (compactly) on the card.\n4. Handle null gracefully (hide when empty).\n5. Seed a few managers to validate, then test end-to-end.'
  },
  {
    title: 'Teams: stadium map on the detail page (Leaflet / OpenStreetMap)',
    description: 'Stadiums are text only with no coordinates. Add coordinates and an embedded free OpenStreetMap (Leaflet) map on the team detail page.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', phase: 3, est_hours: 10, model: MODEL,
    plan: '1. Add latitude/longitude columns to teams (idempotent migration).\n2. Backfill coordinates by geocoding stadium names via free Nominatim (rate-limited, cached).\n3. Add a Leaflet + OSM tiles map component (no API key).\n4. Render the stadium map on the team detail page with a marker.\n5. Degrade gracefully when coordinates are missing.\n6. Test a sample of stadiums for correct placement.'
  },
  {
    title: 'Leagues: surface the existing rich fields on the detail page',
    description: 'The leagues table already stores confederation, level in pyramid, number of teams, governing body, season format, promotion/relegation rules, current season, and official website — none are shown.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', phase: 3, est_hours: 3, model: MODEL, impact: 3, effort: 1,
    plan: '1. Add an info section to the league detail page for the stored fields.\n2. Format each field and hide empty ones.\n3. Link the official website safely (noopener).\n4. Surface a couple of key fields on the league card where useful.\n5. Test with populated and sparse leagues.'
  },
  {
    title: 'Competitions: audit completeness and enrich per-competition detail',
    description: 'Only 15 competitions exist; major ones (Champions League, Europa League, World Cup, Euros, Copa America) should be audited/added, and detail pages enriched.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 7, model: MODEL, impact: 3, effort: 3,
    plan: '1. Audit current competitions vs a reference list of major global competitions.\n2. Add the missing majors with type/host/dates from free sources.\n3. Enrich the detail page with format, host country, dates, participants, and past winners.\n4. Ensure participants render (depends on the Phase 1 fix).\n5. Test the list and detail pages.'
  },
  {
    title: 'Leagues: add standings, top scorers, and upcoming fixtures widgets',
    description: 'League detail pages can be far more useful with a standings preview, top scorers, and upcoming fixtures, reusing existing endpoints.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 8, model: MODEL, impact: 4, effort: 3,
    plan: '1. Add a standings preview section (top N) to the league detail page.\n2. Add a top-scorers widget sourced from the existing leaderboard/top_scorers data.\n3. Add an upcoming-fixtures list for the league.\n4. Add empty states where data is missing.\n5. Verify performance and caching for these reads.'
  },
  {
    title: 'Fill empty leagues with teams or hide empty leagues',
    description: 'Several leagues (Liga MX, J1, K League, Saudi, Segunda, Serie B, 2. Bundesliga) have zero teams, which looks broken. Either populate from a free source or hide empty leagues.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 7, model: MODEL, impact: 3, effort: 3,
    plan: '1. Identify leagues with zero teams.\n2. Where a free source covers them, sync their teams (crests included).\n3. Otherwise hide or flag empty leagues in the API and UI (has_teams filter).\n4. Keep the country/confederation filters consistent with whatever is shown.\n5. Test the leagues directory for no empty shells.'
  },

  // ── Phase 4: Content & admin ──────────────────────────────────────────────
  {
    title: 'Author SoccerBeacon articles from Denick Content -> Articles (with league tagging)',
    description: 'Use Denick\'s existing Content -> Articles tab (ArticleManager, tex7275_Content.articles, site-scoped, with a public render API) as the authoring surface for SoccerBeacon articles and league news, instead of Hobby News or SQL seeds.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', phase: 4, est_hours: 10, model: MODEL,
    plan: '1. Scope the Denick Content -> Articles tab to SoccerBeacon (site_id=4) and add an optional league tag field.\n2. Ensure tex7275_Content.articles supports a league reference for per-league news.\n3. Have SoccerBeacon render articles from Denick\'s public content API (/content/public/4/articles[/:slug]).\n4. Map league-tagged articles into the Leagues news section.\n5. Migrate/retire the SoccerBeacon-local article seeds to a single source of truth.\n6. Test the full author-in-Denick -> render-on-SoccerBeacon flow.'
  },
  {
    title: 'SoccerBeacon admin dashboard: real stats + deep-links into Denick management',
    description: 'The SoccerBeacon /admin page is a stub. Since Denick is the management surface, wire the dashboard to real counts and deep-link into Denick rather than building a parallel CRUD UI.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 5, model: MODEL, impact: 3, effort: 2,
    plan: '1. Fix the dashboard stat counts (leagues/teams/players/articles) to read real totals.\n2. Replace the links-to-public-pages with deep-links into the relevant Denick management screens.\n3. Gate the admin page behind the site-scoped admin role.\n4. Avoid duplicating CRUD that now lives in Denick.\n5. Test the dashboard with the seeded admin account.'
  },
  {
    title: 'Articles enhancements: tags, featured, pagination, search, related, share',
    description: 'Round out the Articles experience with discovery and sharing features once sourcing is consolidated.',
    type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 7, model: MODEL, impact: 3, effort: 3,
    plan: '1. Add categories/tags and a featured article slot.\n2. Add pagination (use the API pagination) and search.\n3. Add related articles on the detail page and a reading-time estimate.\n4. Add social share buttons.\n5. Ensure featured images render with a sensible placeholder.\n6. Test list, detail, and share flows.'
  },
  {
    title: 'Player photos: free source where available, graceful initials otherwise',
    description: 'No players have photos. Attempt a free image source and fall back to initials; respect licensing.',
    type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 4, est_hours: 5, model: MODEL, impact: 2, effort: 3,
    plan: '1. Attempt a free Wikimedia Commons image lookup by player name (and team for disambiguation).\n2. Store photo_url only when a confident, appropriately-licensed match is found.\n3. Keep a clean initials avatar as the default.\n4. Record attribution/licensing where required.\n5. Rate-limit and cache lookups; test a sample set.'
  }
]

function assertTasks(tasks) {
  tasks.forEach((t, i) => {
    const missing = []
    if (!t.assignee || !String(t.assignee).trim()) missing.push('assignee')
    if (!t.model || !String(t.model).trim()) missing.push('model')
    if (t.est_hours == null || t.est_hours === '') missing.push('est_hours')
    if (missing.length) throw new Error(`Task #${i + 1} "${t.title}" is missing: ${missing.join(', ')}`)
  })
}

async function main() {
  try {
    assertTasks(TASKS)
    const { id: projectId } = await api('/pt/projects', PROJECT)
    console.log(`Created project ${projectId}: ${PROJECT.name}`)
    let count = 0
    for (const task of TASKS) {
      await api('/pt/tasks', { ...task, project_id: projectId })
      count++
      console.log(`  + [P${task.phase}] ${task.title}`)
    }
    console.log(`Done — project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
