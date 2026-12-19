# Project Tracker — User Guide

How to create projects/tasks and work them using the two steering files:
`#project-creation` and `#work-tasks`. These two files are a matched pair — one
sets work up, the other does it and records how long it took.

- **Audience:** anyone driving the Project Tracker from a Kiro session (Eric + AI).
- **Prerequisite for both flows:** the API server must be running at
  `http://localhost:3001` (start it with `npm run dev`).
- **Golden rule:** writes always go through the REST API, never direct SQL. The
  API validates input, writes the activity log, and recalculates project shirt
  size. Direct DB inserts skip all of that. (Reads may use a direct DB connection.)

---

## 1. The big picture

```
   YOU describe a site + bullets                AI builds the tasks later
   ─────────────────────────────                ─────────────────────────
   #project-creation                            #work-tasks
        │                                             │
        ▼                                             ▼
   AI reviews code, tags tasks,              AI marks each In Progress,
   phases them, sets est_hours (human),      times it, implements, validates,
   shows an approval plan ─── you approve ──▶ marks Done + writes actual_hours (AI)
```

Two numbers tell the story of every task:

| Field | Who | When set | Meaning |
|-------|-----|----------|---------|
| `est_hours` | the human (Eric) | at **creation** | how long it would take *you* to build it by hand |
| `actual_hours` | the AI | when **worked** | real wall-clock time the AI actually spent |

`actual_hours` is deliberately left empty at creation so the human-estimate vs
actual-AI-time comparison stays meaningful.

---

## 2. Creating a project (`#project-creation`)

### 2.1 What you type

Reference the file, name the site + area, and list plain-language bullets:

```
#project-creation Create a project for Denick — Research Tab enhancements:
- add CSV export to the research table
- save searches so I can re-run them
- the keyword save button seems broken
```

Variations:
- **Plan only** (review, don't build): add `plan only` to your message.
- **Build then work right away:** combine both files —
  `#project-creation #work-tasks … Then work Phase 1 once I approve.`

### 2.2 What the AI does

1. **Reviews the existing code** for the named area.
2. **Tags every task** with a source pill:
   - 🔴 **System Issue** — a bug/problem the AI found (not something you asked for)
   - 🟢 **Your Ask** — comes straight from your bullets
   - 🔵 **Recommendation** — an improvement the AI is proposing on top
3. **Organizes tasks into phases** (phase order = the order they'll be worked).
4. **Sets `est_hours`** (human time) and writes a numbered plan per task.
5. **Presents an approval plan and asks questions — then stops.**

### 2.3 The approval gate (required)

Nothing is built until you approve. The AI shows a plan like this:

```
PROJECT: Denick Research Tab Enhancements 06252026   (Site: Denick / id 3)

── Phase 1: Foundation ──────────────────────────────
🔴 Fix broken SEO keyword save endpoint        [Critical · S]
🟢 Add CSV export to research table            [High · M]
🔵 Add caching layer for keyword lookups       [Medium · M]

── Phase 2: Core Features ───────────────────────────
🟢 Build saved-searches panel                  [High · L]
🔵 Add bulk tag editor                         [Medium · M]

Totals: 5 tasks · 🔴1 🟢2 🔵2 · est ~34h human / ~17h AI · project size: M
```

Expect the AI to ask about anything ambiguous (priority, phase placement,
whether to keep a 🔵 recommendation, scope boundaries, which site). Answer those,
then give explicit approval. Only then does the AI generate and run the creation
script against the API.

### 2.4 After approval

The AI runs a Node script that calls `POST /pt/projects` once, then `POST
/pt/tasks` for each task. Server-side the project's shirt size is recalculated as
tasks are added. You verify the result in the Project Tracker dashboard.

### 2.5 Reference data

**Site IDs:** 1 CardSparky · 2 CaseCipher · 3 Denick · 4 SoccerBeacon ·
5 CardVaultIndex · 6 Dark History America

**Priority:** Critical (blocking/security/data-loss) · High (important soon) ·
Medium (quality/polish) · Low (nice-to-have)

**Shirt size by hours:** XS 1-2 · S 2-4 · M 4-8 · L 8-16 · XL 16+

**Phases:** 1 Foundation/blocking · 2 Core features · 3 Advanced/enhancements ·
4 Testing/optimization/polish. Each phase should be independently deliverable;
critical/blocking work goes in Phase 1; testing goes last.

**Naming:** project `{Site} {Feature Area} {MMDDYYYY}`; script
`create-{site}-{feature}-{date}.js`; task titles are action-oriented.

---

## 3. Working tasks (`#work-tasks`)

### 3.1 What you type

Reference the file and give a range or list of task IDs:

```
#work-tasks work tasks 1887 to 1891
#work-tasks do tasks 1902, 1905, and 1910
#work-tasks resume project 67 — continue where the last session stopped
```

### 3.2 What the AI does per task

1. **Queries** the task details from `tex7275_ProjectTracker`.
2. **Confirms the batch** in execution order (phase, then id), showing current
   status. Already-`Done` tasks are skipped; already-`In Progress` ones are flagged.
3. **Marks `In Progress` and starts a timer** *before* writing any code. This
   status is the cross-session breadcrumb.
4. **Reads the relevant code**, then **implements** following the task's `plan`.
5. **Validates** (`node scripts/validate-syntax.js`, `node scripts/validate-frontend.js`).
6. **Tests** against live data / quick scripts.
7. **Marks `Done` and writes `actual_hours`** (via `PUT /pt/tasks/:id/progress`)
   — one task finished before the next starts, so progress is always accurate.
8. **Reports one line per task**, then a final summary.

### 3.3 Progress you'll see

```
[2/5] ✅ #1888 Add CSV export to research table — done (0.3h actual vs 4h est)
[3/5] 🔧 #1889 Build saved-searches panel — in progress
```

Final summary:

```
Batch complete: tasks 1887–1891
✅ Done: 1887, 1888, 1890, 1891
⏸️ Blocked: 1889 (waiting on: missing API field `saved_at`)
Actual time: 1.4h AI total (vs 22h human est)
Validation: syntax ✓  frontend ✓
```

### 3.4 Stop-on-failure

If a task is blocked, ambiguous, or validation keeps failing after a genuine fix
attempt, the AI leaves it `In Progress`, stops the batch, and reports what's
blocking. It will not mark it `Done` or silently skip ahead.

### 3.5 Resuming across sessions

Because status is updated per task, any later session resumes from the first
`In Progress` task (it re-checks that task's code first, since a prior session may
have partially finished it), then continues through remaining `Backlog` tasks in
order. Nothing already `Done` is re-implemented. No chat memory needed — status is
the breadcrumb.

### 3.6 Timing rules

- `est_hours` is **never** touched here.
- `actual_hours` = real wall-clock from `In Progress` → `Done`, in decimal hours
  (15 min = `0.25`, 6 min = `0.1`), rounded to 2 decimals, floored at `0.05`.
- The `/pt/tasks/:id/progress` endpoint only updates status / `actual_hours` /
  `done` — it never clobbers other fields.

---

## 4. Codebase conventions (for the implementation phase)

**Backend (Express + MySQL):** routes in `/routes/` export a default function
receiving `pools`; access DBs via `pools['tex7275_Auth']` /
`pools['tex7275_ProjectTracker']`; use helpers `vStr/vInt/vFloat/vEnum`,
`requireAuth`, `sendError`; log with `logActivity`; migrations use
`CREATE TABLE IF NOT EXISTS` + `ALTER TABLE … ADD COLUMN`.catch(() => {}); register
routes in `server.js` with `app.use('/api', routeFn(pools))`.

**Frontend (React 19 + Vite):** pages in `src/pages/` by feature; `authFetch()`
from `AuthContext` for API calls; `useSite()` for active site; `API_BASE` from
`config/api`; inline styles using CSS variables; reuse existing classes
(`opp-section`, `opp-table`, `sub-tab`, `badge`, `home-card`, `kpi-card`) — no CSS
frameworks.

---

## 5. Common pitfalls

- **Encoding:** no Unicode arrows (→) or special chars in data written to the DB —
  use ASCII.
- **Cache:** the global `cacheMiddleware` caches GET responses for 60s; writes
  invalidate matching paths.
- **Site ID:** always pass `site_id` in queries.
- **Pool names:** use the full DB name as the key (`pools['tex7275_Auth']`).
- **ENUM mismatches:** confirm DB column ENUMs match what the code sends; `vEnum`
  returns null (→ the `??` fallback) if the value isn't in the list.
- **Tokens:** sign a short-lived admin JWT from `JWT_SECRET` at runtime — never
  hardcode one.

---

## 6. Two checklists

**Before creating (`#project-creation`):** approval plan shown with phases + pills
+ totals · all questions answered + explicit approval · project name has date +
site · every task has all required fields · `actual_hours` NOT set · phases logical
+ sequential · critical work in Phase 1 · plans have ≥5 numbered steps · assignee +
model set · correct site_id · script uses the API + runtime token · API server up.

**Before/while working (`#work-tasks`):** API server up · batch confirmed in
order · mark `In Progress` + timer before coding · follow the `plan` · validate +
test · mark `Done` + write `actual_hours` one task at a time · report each line +
final summary · stop-on-failure respected.

---

*See also: `PROJECT_TRACKER_QRG.md` for the one-page cheat sheet.*
