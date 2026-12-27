---
inclusion: manual
---

# Project Tracker - Project & Task Creation Steering File

## Purpose

This steering file provides a consistent, repeatable process for creating projects and tasks in the Project Tracker database. Reference this file (`#project-creation`) in any session to ensure uniform project/task creation regardless of context.

---

## One prompt → one project (contract)

Each `#project-creation` invocation produces **one project for one site from one prompt, built only after one approval.** Keep that scope tight:

- **One site.** In a multi-root workspace, never guess the site. If the prompt doesn't name one and the active workspace isn't decisive, ask (one question) before planning. State the resolved site in the plan (`Site: Denick / id 3`).
- **One project.** If the request's bullets cover **unrelated areas** (e.g. "SEO research" and "terminal cleanup"), don't force them into one project — recommend splitting into separate `#project-creation` runs and let the user pick, rather than creating a grab-bag.
- **One approval.** Present the full plan once, ask every blocking question in that same response, then wait. Don't build in pieces across turns without approval.

Preferred structured input (the Ideas → Copy AI Prompt button emits this; accept free-form too):

```
#project-creation
Site: Denick
Project: Research Tab Enhancements
Mode: Create after approval        # or: Plan only
Idea Bucket IDs: 1012, 1015        # optional, when sourced from the bucket
Requests:
- add CSV export to the research table   [Tab: SEO › Research]
- save searches so I can re-run them
- the keyword save button seems broken
```

If `Mode: Plan only`, produce the plan and stop (create nothing).

## Defaults (don't restate these in every prompt)

These apply to every project/task created through this flow unless the user overrides them:

- **assignee** = `Eric`
- **model** = the agent's current Kiro session model, verbatim (fallback `Auto`)
- **actual_hours** = always empty at creation (set later by `#work-tasks`)
- **site_id** = auto-detected from the active workspace (see map in Site IDs)
- **status** = `Backlog` for new tasks (created ready to work), `Active` for new projects. `Idea` is reserved for un-triaged items in the Idea Bucket, not tasks created through this flow.

> These are not optional template decoration. **Put `assignee`, `model`, and `est_hours` on every task object** — the generation agent must set them explicitly. The creation-script template includes an `assertTasks()` guard that throws if any of the three is missing, so an omission fails before anything is written rather than silently storing `""`/`null`. The API also now backfills `assignee` to `Eric` when blank as a safety net, but don't rely on it — set all three.

So the minimal prompt is just the feature area plus bullets: `#project-creation Research Tab enhancements: <bullets>`.

---

## Check for duplicates first (don't re-create existing work)

Before producing a plan, check whether the request (or parts of it) already exists, and call out any overlap in the approval plan instead of silently duplicating:

- **Existing projects/tasks** for the target site — query the tracker (or review open projects) for matching titles/scope.
- **The Idea Bucket** for that site — the bucket is the staging list of raw asks (see the Idea Bucket in the Project Tracker's Ideas area). Bullets there, including ones already marked "asked", are the source of truth for what's been requested before. Items may carry a Tab / Sub-tab / Page context tag; use it to locate the relevant code during review.

If a bullet duplicates something already planned or asked, flag it in the plan (don't create a duplicate task) and ask whether to skip it, extend the existing work, or proceed anyway.

---

## Prompt Examples

Reference this file, name the site + area, and list your bullets. The AI reviews the code, tags each task (🔴 system issue / 🟢 your ask / 🔵 recommendation), organizes phases, sets `est_hours` (human time), then shows an approval plan and asks questions BEFORE building. `actual_hours` is left empty on purpose.

```
#project-creation Create a project for Denick — Research Tab enhancements:
- add CSV export to the research table
- save searches so I can re-run them
- the keyword save button seems broken
```

```
#project-creation New project for CaseCipher — Cold Case Map:
- cluster pins when zoomed out
- filter by decade and state
- mobile layout is cramped
```

Plan only (review without building):

```
#project-creation Denick — Saved Searches, plan only:
- save searches, name them, re-run them
```

Build then work immediately (pairs with `#work-tasks`):

```
#project-creation #work-tasks Create a project for SoccerBeacon — Match Center:
- live score widget
- team comparison page
Then work Phase 1 once I approve.
```

> Requires the API server running at `http://localhost:3001` (`npm run dev`).

---

## API Connection (preferred — do NOT write to the DB directly)

Projects and tasks are created through the Project Tracker REST API, not direct SQL. The API validates input, writes the activity log, and recalculates project shirt size automatically. Direct DB inserts skip all of that.

- **Base URL**: `http://localhost:3001/api`
- **Endpoints**: `POST /pt/projects`, `POST /pt/tasks`
- **Auth**: `Authorization: Bearer <token>` — sign a short-lived admin JWT using the **Denick backend's** `JWT_SECRET`, loaded from `denick/.env` (the API runs there). Never hardcode a token. **Signing with another site's `JWT_SECRET` returns 401 and nothing is created** — so always load denick's `.env`, even when you run from a different site's workspace (CardSparky, CaseCipher, …).

```javascript
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from ANY site's workspace — signing with another site's
// JWT_SECRET returns 401 and creates nothing.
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
```

---

## Site IDs

| ID | Site |
|----|------|
| 1  | CardSparky |
| 2  | CaseCipher |
| 3  | Denick |
| 4  | SoccerBeacon |
| 5  | CardVaultIndex |
| 6  | Dark History America |
| 9  | CoachEric |

### Auto-detect site from workspace

When the user doesn't name a site, infer `site_id` from the active workspace folder instead of asking:

| Workspace folder | site_id | Site |
|------------------|---------|------|
| `cardsparky` | 1 | CardSparky |
| `casecipher` | 2 | CaseCipher |
| `denick` | 3 | Denick |
| `soccerbeacon` | 4 | SoccerBeacon |
| `cardvaultindex` | 5 | CardVaultIndex |
| `darkhistoryamerica` | 6 | Dark History America |
| `coacheric` | 9 | CoachEric |

State the detected site in the approval plan ("Site: Denick / id 3") so the user can correct it. Ask only if the workspace isn't one of these.

---

## Project Schema

`POST /pt/projects` with JSON body:

```json
{ "name": "...", "description": "...", "status": "Active", "site_id": 3 }
```

| Field | Type | Options | Notes |
|-------|------|---------|-------|
| name | string | Required | Clear, descriptive project name |
| description | string | Required | Comprehensive description of scope and goals |
| status | enum | Active, In Progress, On Hold, Completed, Cancelled | Default: Active |
| site_id | int | 1-6 | See Site IDs table. Auto-detect from the active workspace when not stated — see map below. |

Returns `{ ok: true, id }` — capture `id` to use as `project_id` for tasks.

---

## Task Schema

`POST /pt/tasks` with JSON body (one call per task):

```json
{
  "project_id": 42, "title": "...", "description": "...",
  "type": "Enhancement", "status": "Backlog", "priority": "High",
  "shirt_size": "M", "assignee": "Eric", "phase": 1,
  "est_hours": 8, "model": "Auto", "plan": "1. ...\n2. ..."
}
```

| Field | Type | Options | Notes |
|-------|------|---------|-------|
| project_id | int | Required | Links to parent project (from project create response) |
| title | string | Required | Clear, action-oriented task name |
| description | string | Required | Detailed explanation of what needs to be done |
| type | enum | Enhancement, Bug, Change Request, Chore, Spike | Default: Enhancement. Use **Chore** for deps/config/cleanup, **Spike** for research/investigation. |
| status | enum | Idea, Backlog, In Progress, Blocked, Manual, In Review, Done, Cancelled | **Default on create: `Backlog`** — tasks from this flow are created ready to work. Reserve **Idea** for un-triaged items in the Idea Bucket. Use **Blocked** for a task waiting on a dependency; use **Manual** for work the human must do by hand outside Kiro (e.g. DNS/GoDaddy change, Stripe dashboard, file upload, an external approval). |
| priority | enum | Low, Medium, High, Critical | See Priority Guidelines below |
| shirt_size | enum | XS, S, M, L, XL | See Size Guidelines below |
| assignee | string | Required | Person assigned (typically "Eric") |
| phase | int | 1-10 | Phase number for phased approach |
| est_hours | decimal | Required | **Hours for the HUMAN (Eric) to do this task.** Set at creation. |
| actual_hours | decimal | **Leave unset at creation** | Filled in later by the work-tasks flow with the real time the AI took. See note below. |
| model | string | Required | Set to the agent's current Kiro session model verbatim (e.g., "Claude Opus 4.8"), or "Auto". Free-text VARCHAR, not an enum — unknown values self-register and appear in the tracker's model dropdown via `GET /api/pt/models`, so a new Kiro model never needs a schema or code change. |
| plan | string | Required | Step-by-step implementation plan |

### est_hours vs actual_hours

- **est_hours** = your up-front estimate of how long it would take *you (the human)* to build it. Always set this when creating the task.
- **actual_hours** = the *measured wall-clock time the AI actually spent* completing the task. Do NOT set or guess this at creation — leave it empty. It gets written automatically when the task is worked via the `#work-tasks` flow.

### Optional Task Fields

| Field | Type | Notes |
|-------|------|-------|
| release_id | int | Links to a release |
| work_id | int | Links the task to a *work* (an optional grouping layer between project and tasks). See note below. |
| done | string | Notes on what was accomplished |
| sort_order | int | Display order (default: 0) |
| impact | int (1-5) | Business/user value. **Set this on every 🔵 recommendation** so its inclusion is justified, not arbitrary. |
| effort | int (1-5) | Implementation cost. Pair with impact: high-impact/low-effort 🔵s are the easy yes; low-impact/high-effort ones should usually be dropped or deferred. |
| checklist | JSON | Subtask checklist items |

#### Works (optional grouping layer)

The tracker supports a `Project → Work → Tasks` hierarchy: a **work** groups related tasks under a project (managed in the Work Manager UI, `/pt/works`). **The standard creation flow organizes by phase, not works, and leaves `work_id` unset** — that's intentional, so don't create works unless the user asks for them. If the user does want tasks grouped into works, create the works first (`POST /pt/works`), then set each task's `work_id`. Phases and works are independent: a task can have both a `phase` and a `work_id`.

#### impact / effort — when to set them

These two scores power the tracker's value/effort prioritization. Setting them is optional for 🟢 asks and 🔴 fixes (those get done regardless), but **set both on every 🔵 recommendation**. A 🔵 without an impact/effort justification shouldn't be in the plan — the scores are how the user decides whether to keep or drop it during approval.

Returns `{ ok: true, id }`.

---

## Priority Guidelines

| Priority | When to Use | Examples |
|----------|-------------|----------|
| **Critical** | Blocking other work, security issue, data loss risk, or core feature broken | Auth broken, data corruption, revenue-blocking |
| **High** | Important for operations, should be done soon, significant user impact | Missing CRUD endpoints, major UX issues |
| **Medium** | Important but not urgent, improves quality/experience | Performance optimization, UI polish |
| **Low** | Nice to have, minor improvement, can be deferred | Small styling tweaks, documentation updates |

---

## Size Guidelines

| Size | Hours Range | When to Use |
|------|-------------|-------------|
| **XS** | 1-2 hours | Config changes, simple text updates, single-file fixes |
| **S** | 2-4 hours | Small component changes, simple bug fixes, single endpoint |
| **M** | 4-8 hours | Medium features, multi-file changes, moderate complexity |
| **L** | 8-16 hours | Large features, multiple components, complex logic |
| **XL** | 16+ hours | Full systems, major refactors, multi-day efforts |

---

## Plan depth, acceptance criteria, and XL splitting

- **Scale plan depth to size.** An XS/S task needs 2–4 concrete steps; M needs ~5; L/XL needs the full step list plus the risks from the Review Lenses. Don't pad a tiny task with ceremony, and don't under-specify a large one.
- **Give every task acceptance criteria.** End each `plan` with a short "Done when:" line stating the observable result (endpoint returns X, page shows Y, validation passes). This is what `#work-tasks` checks before marking Done.
- **Split XL.** If a task is XL (16h+), split it into phased S/M/L tasks unless a genuine dependency forces it to stay whole (say why in the plan). Prefer independently shippable pieces.

## Hour Estimation Guidelines

### Est Hours (Human) — set at creation
- This is how long it would take **Eric (the human)** to do the task by hand.
- Factor in: research, design decisions, testing, code review, debugging.
- Include time for edge cases and error handling.
- Account for context-switching and documentation.

### Actual Hours (AI) — recorded when worked, NOT at creation
- This is the **real measured time the AI spent** completing the task during the `#work-tasks` flow.
- Never estimate or pre-fill this at creation — leave it empty so the comparison of human-estimate vs actual-AI-time stays meaningful.
- The work-tasks flow times each task and writes this value automatically.

---

## Phase Organization

Break projects into logical phases:

| Phase | Purpose | Typical Duration |
|-------|---------|-----------------|
| Phase 1 | Foundation / Blocking work | Weeks 1-2 |
| Phase 2 | Core features / Main functionality | Weeks 3-4 |
| Phase 3 | Advanced features / Enhancements | Weeks 5-6 |
| Phase 4 | Testing / Optimization / Polish | Weeks 7-8 |

### Phase Principles
- Each phase should be independently deliverable
- Earlier phases should not depend on later phases
- Group related tasks in the same phase
- Critical/blocking tasks always go in Phase 1
- Testing and optimization tasks go in the final phase

---

## Preview & Approval (REQUIRED — do not build until approved)

Never generate or run the creation script until the user has seen and approved the plan. Always present the full plan first using the format below, then wait for explicit approval.

### Fast path for tiny work

When the request is a **single task** that is **XS or S**, with **no 🔴 system issues** found during review, skip the phase grouping and full plan format. Show a one-line preview instead and create it on approval:

```
+ Task: 🟢 Add CSV export to research table   [High · S]   (Site: Denick / id 3)
```

Still wait for approval, still set `est_hours`, still leave `actual_hours` empty. Anything larger than S, anything with more than one task, or anything where review surfaced a 🔴 system issue uses the full Approval Plan Format below.

### Review Lenses (what the code review must check)

Before producing the task plan, walk the user's request AND the surrounding code through each lens below. These are a *coverage checklist*, not task categories — they make sure each class of risk is examined. Any finding becomes a task tagged with a pill (🔴 if it's a real problem the work would hit, 🔵 if it's a safeguard worth proposing). The pill records *why* the task exists; the lens makes sure it got *looked at*.

| Lens | Ask | Typical finding |
|------|-----|-----------------|
| **Downstream / ripple impact** | What else calls this code, query, endpoint, or table? What breaks if it changes? | Shared query also feeds a dashboard → 🔴 regression, or 🔵 add a regression test |
| **Security** | Auth/authorization, input validation, injection, secrets, data exposure on the new path? | Missing `requireAuth`, unparameterized query, PII in a response → 🔴 |
| **Data integrity & migrations** | Does this need a schema/ENUM change? Is existing data backfilled? Is the change reversible? | New column with no default, existing rows left invalid → 🔴 migration task |
| **Error handling** | What happens on failure, empty input, timeout, partial write? | Unhandled rejection, silent catch, no user-facing error → 🔴 or 🔵 |
| **Test coverage** | Is there a test for the changed behavior and its edge cases? | No test around the modified path → 🔵 test task |
| **Breaking / API changes** | Does this change a response shape, route, or contract the frontend or other sites depend on? | Renamed field the UI reads → 🔴, needs coordinated change |

If a lens surfaces nothing, that's fine — don't invent tasks to fill it. List only real findings. If a lens can't be assessed (e.g. you can't see the frontend from this workspace), say so in the approval plan rather than assuming it's clean.

### Source Color Legend

Every task is tagged with a colored pill showing where it came from:

| Pill | Source | Meaning |
|------|--------|---------|
| 🔴 | System Issue | A bug, broken behavior, or risk the AI found while reviewing code through the lenses above (not requested by the user) |
| 🟢 | Your Ask | A task that comes directly from the user's bullet points |
| 🔵 | Recommendation | An improvement or safeguard the AI is proposing on top of what was asked |

### Approval Plan Format

Present the plan grouped by phase, in the exact order tasks will be worked. Each task line shows its pill, title, priority, and size:

```
PROJECT: Denick Research Tab Enhancements 06_25_26   (Site: Denick / id 3)

── Phase 1: Foundation ──────────────────────────────
🔴 Fix broken SEO keyword save endpoint        [Critical · S]
🟢 Add CSV export to research table            [High · M]
🔵 Add caching layer for keyword lookups       [Medium · M]

── Phase 2: Core Features ───────────────────────────
🟢 Build saved-searches panel                  [High · L]
🔵 Add bulk tag editor                         [Medium · M]

Totals: 5 tasks · 🔴1 🟢2 🔵2 · est ~34h human / ~17h AI · project size: M
```

### Ask Questions Before Building

Ask **every blocking question in one response** (don't dribble them out across turns), each with a recommended default so the user can reply "all defaults" in one line. Common questions:
- Which site, if not stated (blocking in a multi-root workspace)
- Priority or phase placement for a vague bullet point
- Whether a 🔵 recommendation should be included or dropped
- Scope boundaries ("does 'improve search' include filters, or just the query box?")

Keep 🔵 recommendations **proportionate and relevant** — only safeguards tied to the requested work, each with impact/effort. Don't pad the plan with unrelated improvements; if a worthwhile idea is out of scope, mention it in one line as "out of scope, add to Idea Bucket?" rather than as a task.

Only after the user approves (and answers any open questions) generate the script per the template below.

---

## Creation Script Template

Every project creation uses this API-based Node.js script pattern. It creates the project, then each task, via the REST API (validation + activity log + shirt-size recalc happen server-side). Note `est_hours` is set; `actual_hours` is intentionally omitted.

```javascript
#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend. Load its
// .env so this works from ANY site's workspace — signing with another site's
// JWT_SECRET returns 401 and creates nothing.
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

// Auto-compute today's date as MM_DD_YY and append it to the project name — never
// hardcode or leave a literal placeholder. (See Naming Conventions.)
const DATE = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }).replace(/\//g, '_') // e.g. "12_24_26"

const PROJECT = {
  name: `Project Name ${DATE}`,
  description: 'Comprehensive description...',
  status: 'Active',
  site_id: 1  // See Site IDs
}

const TASKS = [
  {
    title: 'Task Title',
    description: 'Detailed description...',
    type: 'Enhancement',
    status: 'Backlog',
    priority: 'High',
    shirt_size: 'M',
    assignee: 'Eric',
    phase: 1,
    est_hours: 8,           // HUMAN estimate — actual_hours is left out on purpose
    model: 'Claude Opus 4.8', // the agent's current Kiro session model, verbatim
    plan: '1. Step one\n2. Step two\n3. Step three'
  }
]

// Guard: fail loudly if any task is missing a field the steering requires on
// every task. Silent omissions here are exactly how assignee/model/est_hours
// ended up blank in past projects — catch them before anything is written.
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
    }
    // Project shirt size is recalculated server-side after each task insert.
    console.log(`Done — project ${projectId} created with ${count} tasks`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
```

> **Run the script from the Denick workspace** (`/Users/endimac/denick`). The Project Tracker API, its deps (`jsonwebtoken`, `dotenv`) and its `.env` all live there — other sites' workspaces don't have these, so a script run from CardSparky/CaseCipher/etc. would fail to resolve modules or sign a valid token. Detect the target site from the session's workspace and set `site_id` accordingly; only the `site_id` field needs to point at the other site, not the execution location.
>
> The API server (`http://localhost:3001`) must also be running — start it with `npm run dev` in the Denick workspace if it isn't.

---

### Retry-safe creation & final duplicate check

- **Re-check for duplicates right before creating** (not only during planning). Query existing projects for the same site with a matching name; if one already exists (e.g. a prior attempt half-succeeded), stop and report it instead of creating a second.
- **Report what was created, in order.** The script prints the project id and each task id as they're created. If it fails partway, that output is the recovery record — on a retry, continue from the first uncreated task (or delete the partial project) rather than blindly re-running, which would create a duplicate project.
- The `assertTasks()` guard runs before anything is written, so a malformed task set fails with nothing created.

## Naming Conventions

- **Project Name**: `{SiteName} {Feature Area} {MM_DD_YY}` (e.g., "Denick Research Tab Enhancements 06_08_26")
- **Script File**: `create-{site}-{feature}-{MM_DD_YY}.js` (e.g., "create-denick-research-enhancements-06_08_26.js")
- **Task Titles**: Action-oriented, clear scope (e.g., "Implement Full CRUD Endpoints for SEO Keywords")

> **Auto-add the date — don't leave a literal placeholder.** Compute *today's* date at script-generation time and inject it; never ship a name containing the literal `MM_DD_YY` / `MMDDYYYY`. Use:
> ```javascript
> const DATE = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }).replace(/\//g, '_') // e.g. "12_24_26"
> ```
> Then build names from it: `name: \`Denick Research Tab Enhancements ${DATE}\``.
>
> Note on format history: projects created before 12/24/26 used `MMDDYYYY` (e.g. `12212026`). New work uses `MM_DD_YY` per this convention; the two won't look identical in the project list. Don't rename old projects unless asked.

---

## Workflow: Creating a Project

1. **Define scope** - What feature/area are you enhancing?
2. **Review existing code through every Review Lens** - Understand current implementation, then walk downstream impact, security, data/migrations, error handling, test coverage, and breaking changes (see Review Lenses). Capture real findings as 🔴 issues or 🔵 safeguards.
3. **Categorize tasks** - Tag each as 🔴 system issue, 🟢 your ask, or 🔵 recommendation
4. **Organize into phases** - Group by dependency and priority; phase order = work order
5. **Estimate hours** - Be realistic about effort
6. **Write plans** - Step-by-step for each task
7. **Present Preview & Approval plan** - Show phases, pills, totals (see section above)
8. **Ask questions** - Resolve any ambiguity before building
9. **Wait for approval** - Do NOT proceed until the user approves
10. **Generate script** - Follow the template above
11. **Execute script** - from the Denick workspace: `cd /Users/endimac/denick && node create-{site}-{feature}-{date}.js` (deps + `.env` + API all live there, even when the project targets another site)
12. **Verify in UI** - Check Project Tracker dashboard

---

## Checklist Before Execution

- [ ] Code was reviewed through all Review Lenses (downstream impact, security, data/migrations, error handling, tests, breaking changes); any that couldn't be assessed were called out
- [ ] Preview & Approval plan was shown with phases, pills (🔴🟢🔵), and totals
- [ ] All open questions answered and user gave explicit approval to build
- [ ] Project name includes the auto-computed current date (MM_DD_YY) and site reference — no literal placeholder left in
- [ ] All tasks have: title, description, type, status, priority, size, assignee, phase, est_hours (human), model, plan
- [ ] actual_hours is NOT set at creation (left empty for the work-tasks flow)
- [ ] Phases are logical and sequential
- [ ] Critical/blocking tasks are in Phase 1
- [ ] Hour estimates are realistic
- [ ] Plans have numbered steps (minimum 5 steps per task)
- [ ] Assignee is set (default: "Eric")
- [ ] Model is set to the agent's current Kiro session model verbatim (fallback: "Auto")
- [ ] Site ID matches the target site
- [ ] Script calls the REST API (not direct DB) and signs the token from JWT_SECRET (never hardcode)
- [ ] API server is running at http://localhost:3001

---

## Quick Reference: Common Field Values

```
Type:      Enhancement | Bug | Change Request | Chore | Spike
Status:    Backlog (default on create; Idea is reserved for the Idea Bucket)
Priority:  Critical | High | Medium | Low
Size:      XS | S | M | L | XL
Assignee:  Eric
Model:     the agent's current Kiro session model verbatim (e.g., Claude Opus 4.8), or Auto
```
