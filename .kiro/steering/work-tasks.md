---
inclusion: manual
---

# Work Tasks — Steering File

Reference this file (`#work-tasks`) when asking the AI to implement project tracker tasks.

---

## Prompt Examples

Reference this file and give a task range or ids. The AI confirms the batch, then works each task — marking it `In Progress`, timing it, and writing the real `actual_hours` when done (`est_hours` is never touched).

```
#work-tasks work tasks 1887 to 1891
```

```
#work-tasks do tasks 1902, 1905, and 1910
```

Resume later in any session (status is the breadcrumb — no chat memory needed):

```
#work-tasks resume project 67 — continue where the last session stopped
```

You get a per-task line as each finishes (`done — 0.3h actual vs 4h est`) and a summary with total AI time vs your estimate.

> Requires the API server running at `http://localhost:3001` (`npm run dev`). **Run any script from the Denick workspace** (`/Users/endimac/denick`) — the Project Tracker DB creds, `JWT_SECRET`, deps (`jsonwebtoken`, `dotenv`, `mysql2`) and API all live there, so running from another site's workspace won't resolve modules or authenticate.

---

## Process

When given task IDs to work (e.g., "work tasks 1887 to 1891"):

1. **Query tasks** from `tex7275_ProjectTracker` to get full details (title, description, plan, phase, priority, size, status)
2. **Confirm the batch** — list the tasks in execution order (by phase, then id) and show their current status, then start. Skip any already marked `Done`. Flag any already `In Progress` (a prior session may have started them).
3. **Mark In Progress (starts the server clock)** — set the current task to `In Progress` BEFORE writing code. The server anchors timing with its own clock, so no local start timestamp is kept. This is also the cross-session breadcrumb: any future session resumes by querying which tasks are `In Progress` vs `Backlog` vs `Done` (and reads the persisted `accumulated_seconds`).
4. **Read relevant code** before writing — understand existing patterns, imports, and styles
5. **Implement** following the `plan` field as a guide
6. **Validate** — run `node scripts/validate-syntax.js` and `node scripts/validate-frontend.js` after changes. For frontend (`.jsx`) changes, also run `npx vite build` — it catches import/JSX/compile errors the syntax check misses. (`npx eslint <file>` is optional; judge new findings against the file's existing baseline rather than failing on pre-existing warnings.)
7. **Test** — run database queries or quick node scripts to verify it works
8. **Mark Done (records measured actual_hours)** — set status to `Done` via `PUT /pt/tasks/:id/progress`; the server banks the final interval and writes the measured `actual_hours` automatically (pass an explicit value only to override). Mark one task done before starting the next so progress is always accurate.
9. **Report** — after each task, post a one-line status (see Progress Reporting below)
10. **Final summary** — when the batch finishes, post the summary block

### Stop-on-failure
If a task can't be completed (blocked, ambiguous, or validation keeps failing after a real fix attempt), leave it `In Progress`, stop the batch, and report what's blocking. Do not mark it `Done` and do not silently skip ahead.

---

## Scope: one project, one site per run

Each `#work-tasks` invocation works tasks from **one project for one site.** When you query the batch (step 1), check every task's `project_id` and the project's `site_id`:

- If the requested IDs **span multiple projects or multiple sites**, stop and confirm which one to work — list what you found (e.g. "2590–2594 are project #131/Denick, but 2600 is project #140/CardSparky"). Don't silently work across boundaries.
- State the resolved project + site before starting ("Working project #131 · Denick / id 3").

## Target repository & validation (don't assume Denick)

The task's **site** determines which repository you edit and how you validate. Map `site_id` → repo:

| site_id | Site | Repository |
|---------|------|------------|
| 1 | CardSparky | `/Users/endimac/cardsparky` |
| 2 | CaseCipher | `/Users/endimac/casecipher` |
| 3 | Denick | `/Users/endimac/denick` |
| 4 | SoccerBeacon | `/Users/endimac/soccerbeacon` (`frontend/` + `backend/`) |
| 5 | CardVaultIndex | `/Users/endimac/cardvaultindex` |
| 6 | Dark History America | `/Users/endimac/darkhistoryamerica` |
| 9 | CoachEric | `/Users/endimac/coacheric` |

- **Edit the target site's repo**, not Denick — unless the task is about the admin portal itself (Project Tracker, site registry, steering), which lives in Denick regardless of the task's `site_id`.
- **Derive validation from that repo**, don't assume Denick's scripts exist elsewhere. Check the repo's `package.json` scripts: use its `lint`/`build`/`test` (e.g. `npm run build`, `npm run lint`). Denick's `node scripts/validate-syntax.js` / `validate-frontend.js` only exist in Denick.
- The Project Tracker API, its `.env`, and progress/creation scripts always run from **Denick** (that's where the tracker lives), even when the code you edit is in another site's repo.

## Git preflight & change safety

Before editing a repo, run `git status` (and `git diff --stat`) there and **report any pre-existing uncommitted changes** — they may be another session's in-progress work.

- **Never** run destructive git: no `git reset --hard`, `git checkout -- .`, `git stash`, force-push, or branch switching. Don't revert or "clean up" changes you didn't make.
- Touch only the files your task needs. No unrelated reformatting, dependency bumps, or opportunistic cleanup in the same run.
- If your task conflicts with existing uncommitted work, stop and flag it rather than overwriting.

## Task states & completion evidence

Use states meaningfully (they drive timing and cross-session resume):

- **In Progress** — actively being worked this session (server clock running).
- **Blocked** — waiting on a dependency (missing API field, another task, an external answer). Record what it's blocked on.
- **Manual** — needs a human to do something outside Kiro (DNS/cPanel change, OAuth setup, a decision). Record what the human must do.
- **In Review** — implemented, awaiting validation/approval.
- **Done** — only after the task's **acceptance criteria are met and verified.** Record concrete evidence in the `done` field: which validation ran and passed (build/lint/test), and the observed result that satisfies the "Done when:" criterion (endpoint status, query result, page behavior). "Looks done" is not evidence.

## Resuming Across Sessions

Because status is updated per-task, any session can pick up exactly where the last one stopped — no memory of the prior chat needed.

```sql
-- What's the state of a batch / project right now?
SELECT id, title, phase, priority, status
FROM tasks
WHERE project_id = ?            -- or: id BETWEEN ? AND ?
ORDER BY phase, id;
```

Rule when resuming: re-implement nothing that is `Done`; continue from the first `In Progress` task (verify its code state first since a prior session may have partially finished it), then proceed through remaining `Backlog` tasks in order.

---

## Progress Reporting

Keep the user oriented without noise. One line per task as it completes:

```
[2/5] ✅ #1888 Add CSV export to research table — done (0.3h actual vs 4h est)
[3/5] 🔧 #1889 Build saved-searches panel — in progress
```

Final summary when the batch ends:

```
Batch complete: tasks 1887–1891
✅ Done: 1887, 1888, 1890, 1891
⏸️ Blocked: 1889 (waiting on: missing API field `saved_at`)
Actual time: 1.4h AI total (vs 22h human est)
Validation: syntax ✓  frontend ✓
```

---

## Database Connection (reads only)

Use a direct connection for **reading** task details and site-level data. All status / `actual_hours` **writes** go through the API (see "Recording Time & Status" below) so validation and the activity log stay intact.

```javascript
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from ANY site's workspace — a different site's DB creds /
// JWT_SECRET would fail to reach the tracker.
dotenv.config({ path: '/Users/endimac/denick/.env' })

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'tex7275_ProjectTracker', // or 'tex7275_Auth' for site-level data
  port: process.env.DB_PORT || 3306
})
```

---

## Codebase Conventions

### Backend (Express + MySQL)
- Routes in `/routes/` — use `Router()`, export default function that receives `pools`
- Access DBs via `pools['tex7275_Auth']` or `pools['tex7275_ProjectTracker']`
- Use helpers: `vStr()`, `vInt()`, `vFloat()`, `vEnum()`, `requireAuth`, `sendError`
- Log activity: `logActivity(pools['tex7275_Auth'], { siteId, userId, action, entityType, entityId, message })`
- Table migrations use `CREATE TABLE IF NOT EXISTS` + `ALTER TABLE ... ADD COLUMN`.catch(() => {})
- Register new routes in `server.js`: import + `app.use('/api', routeFunction(pools))`

### Frontend (React 19 + Vite)
- Pages in `src/pages/` grouped by feature (seo/, projects/, manage/, etc.)
- Use `authFetch()` from `../../context/AuthContext` for authenticated API calls
- Use `useSite()` from `../../context/SiteContext` for active site
- API base: `import { API_BASE } from '../../config/api'`
- Styles: inline styles using CSS variables (--brand, --green, --red, --orange, --text-muted, --card, --border, --sp-3, --sp-4)
- No external CSS frameworks — use existing class names: `opp-section`, `opp-table`, `sub-tab`, `badge`, `home-card`, `kpi-card`

### Validation Commands
```bash
node scripts/validate-syntax.js     # Backend syntax (all .js files)
node scripts/validate-frontend.js   # Frontend syntax (all .jsx files)
node --check routes/filename.js     # Quick single-file check
```

---

## Task Implementation Patterns

### New API Endpoint
1. Add to existing route file or create new one
2. Follow CRUD pattern: GET (list/filter), POST (create), PUT (update), DELETE
3. Always validate inputs with `vStr`, `vInt`, `vEnum`
4. Always use `requireAuth` middleware
5. Log significant actions with `logActivity`
6. Return `{ ok: true, id }` on create, `{ ok: true }` on update/delete

### New Frontend Feature
1. Create component in appropriate `src/pages/` subdirectory
2. Import and add Route in `src/App.jsx` if new page
3. Add to navigation in `src/components/DenickLayout.jsx` if needed
4. Use `authFetch` for API calls, handle loading/error states
5. Follow existing component patterns (modals, tables, cards)

### Database Changes
1. Add migration to the `ensure*` function in the relevant route file
2. Use `.catch(() => {})` so migrations are idempotent
3. Run the migration manually first to verify: `node -e "..."`
4. Test queries against live data before considering done

---

## Recording Time & Status (via API)

Status and `actual_hours` are written through the API so validation and the activity log stay correct. Sign a short-lived token from `JWT_SECRET` (never hardcode).

```javascript
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from ANY site's workspace — a different site's DB creds /
// JWT_SECRET would fail to reach the tracker.
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '2h' })

async function ptPut(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  })
  if (!res.ok) throw new Error(`${path} failed: ${(await res.json()).error || res.status}`)
}

// Start (or resume) — the SERVER anchors the timing clock with its own NOW().
// No local start timestamp is kept; timing survives a new session.
await ptPut(`/pt/tasks/${taskId}/progress`, { status: 'In Progress' })

// Pause / block / hand off — banks the measured interval, stops the clock.
await ptPut(`/pt/tasks/${taskId}/progress`, { status: 'Blocked' }) // or 'Manual', 'In Review'

// Done — omit actual_hours to record the MEASURED time; the server derives it
// from accumulated_seconds. Pass actual_hours ONLY to override.
await ptPut(`/pt/tasks/${taskId}/progress`, { status: 'Done' })
// The response includes { timing: { running, accumulated_seconds, actual_hours } }.
```

Or just use the helper: `node scripts/pt-progress.js start|pause|done|status <taskId> [hours]`.

### Timing rules (server-measured, persisted)
- Timing is **measured and stored on the server** (`started_at`, `work_started_at`, `accumulated_seconds` on the task), using the **database clock** — never a local `Date.now()`. This is what makes `actual_hours` survive a new Kiro session and immune to client/server clock skew.
- The clock only runs while a task is **In Progress**. Moving to any other status banks the current interval; **Blocked/Manual time is not counted**. Entering In Progress again re-anchors the clock (a prior session's abandoned open interval is discarded, so idle gaps aren't counted).
- **est_hours is never touched** — it's the human estimate. Only `actual_hours` is written, and on Done it defaults to the measured time (floored at `0.05`). Pass an explicit `actual_hours` only to override (e.g. correcting an obviously wrong measurement).
- **Resuming across sessions:** call `status` (or read the task) to see `running` + `accumulated_seconds`; then `start` to resume and `done` to finish — you never invent a start time.
- `/pt/tasks/:id/progress` validates the task exists (404 otherwise), only accepts a valid status, and updates status/timing/actual_hours/done without clobbering other fields.

### Reading task details
Querying the DB directly for read-only details is fine (faster than the API for bulk reads):

```javascript
import mysql from 'mysql2/promise'
const pool = mysql.createPool({
  host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  database: 'tex7275_ProjectTracker', port: process.env.DB_PORT || 3306
})
const [tasks] = await pool.query('SELECT * FROM tasks WHERE id BETWEEN ? AND ? ORDER BY phase, id', [startId, endId])
```

---

## Common Pitfalls

- **Encoding**: Don't use Unicode arrows (→) or special chars in data going to DB — use ASCII alternatives
- **Cache**: The global `cacheMiddleware` caches GET responses for 60s. Write operations invalidate matching paths.
- **Site ID**: Always pass `site_id` in queries. Sites: 1=CardSparky, 2=CaseCipher, 3=Denick, 4=SoccerBeacon, 5=CardVaultIndex, 6=Dark History America, 9=CoachEric
- **Pool names**: Use the full DB name as pool key: `pools['tex7275_Auth']`, `pools['tex7275_ProjectTracker']`
- **ENUM mismatches**: Always check DB column ENUMs match what the code sends. The `vEnum` helper returns null if value not in list, defaulting to the `??` fallback.
