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
3. **Mark In Progress + start timer** — set the current task to `In Progress` BEFORE writing code, and record a start timestamp (`Date.now()`). This is the cross-session breadcrumb: any future session can resume by querying which tasks are `In Progress` vs `Backlog` vs `Done`.
4. **Read relevant code** before writing — understand existing patterns, imports, and styles
5. **Implement** following the `plan` field as a guide
6. **Validate** — run `node scripts/validate-syntax.js` and `node scripts/validate-frontend.js` after changes
7. **Test** — run database queries or quick node scripts to verify it works
8. **Mark Done + record actual_hours** — compute elapsed time since the start timestamp, convert to hours, and write it to `actual_hours` while setting status to `Done` (via `PUT /pt/tasks/:id/progress`). Mark one task done before starting the next so progress is always accurate.
9. **Report** — after each task, post a one-line status (see Progress Reporting below)
10. **Final summary** — when the batch finishes, post the summary block

### Stop-on-failure
If a task can't be completed (blocked, ambiguous, or validation keeps failing after a real fix attempt), leave it `In Progress`, stop the batch, and report what's blocking. Do not mark it `Done` and do not silently skip ahead.

---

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

// When starting a task
const startedAt = Date.now()
await ptPut(`/pt/tasks/${taskId}/progress`, { status: 'In Progress' })

// When the task is done and validated
const actualHours = Math.max(0.05, Math.round((Date.now() - startedAt) / 3600000 * 100) / 100)
await ptPut(`/pt/tasks/${taskId}/progress`, { status: 'Done', actual_hours: actualHours })
```

### Timing rules
- **est_hours is never touched here** — it's the human estimate set at creation. Only write `actual_hours`.
- `actual_hours` = real wall-clock time from marking `In Progress` to `Done`, in decimal hours (e.g., 15 min = `0.25`, 6 min = `0.1`).
- Round to 2 decimals; floor at `0.05` so very fast tasks still record a non-zero value.
- The `/pt/tasks/:id/progress` endpoint updates only status / actual_hours / done — it never clobbers other task fields.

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
- **Site ID**: Always pass `site_id` in queries. Sites: 1=CardSparky, 2=CaseCipher, 3=Denick, 4=SoccerBeacon, 5=CardVaultIndex, 6=Dark History America
- **Pool names**: Use the full DB name as pool key: `pools['tex7275_Auth']`, `pools['tex7275_ProjectTracker']`
- **ENUM mismatches**: Always check DB column ENUMs match what the code sends. The `vEnum` helper returns null if value not in list, defaulting to the `??` fallback.
