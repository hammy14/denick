# Project Tracker — Quick Reference (QRG)

One page. Two steering files, one matched pair. **API must be up:** `npm run dev` → `http://localhost:3001`. **Writes go through the API, never direct SQL.**

---

## The flow

`#project-creation` (set up + approve) → `#work-tasks` (build + time it)

| | `#project-creation` | `#work-tasks` |
|---|---|---|
| You say | site + area + bullets | task IDs or a range |
| AI does | review code, tag, phase, estimate, **show plan + wait** | mark In Progress, time, build, validate, mark Done |
| Sets | `est_hours` (human) | `actual_hours` (AI), status |
| Gate | **no build before approval** | **stop-on-failure, don't skip** |

---

## Two numbers

- **`est_hours`** = human estimate, set at **creation**, never touched again.
- **`actual_hours`** = real AI wall-clock, written only when the task is **worked**. Left empty at creation.

---

## Prompts

```
#project-creation Create a project for Denick — Research Tab:
- add CSV export
- save & re-run searches
- keyword save button seems broken          (add "plan only" to review without building)

#work-tasks work tasks 1887 to 1891
#work-tasks do tasks 1902, 1905, and 1910
#work-tasks resume project 67 — continue where the last session stopped
```

---

## Source pills (every task is tagged)

🔴 **System Issue** — bug the AI found · 🟢 **Your Ask** — your bullet · 🔵 **Recommendation** — AI's add-on

---

## Approval plan looks like

```
PROJECT: Denick Research Tab Enhancements 06252026   (Site: Denick / id 3)
── Phase 1: Foundation ──
🔴 Fix keyword save endpoint     [Critical · S]
🟢 Add CSV export                [High · M]
Totals: 5 tasks · 🔴1 🟢2 🔵2 · est ~34h human / ~17h AI · size: M
```

Approve (and answer any questions) → AI generates + runs the API script.

---

## Progress / summary looks like

```
[2/5] ✅ #1888 Add CSV export — done (0.3h actual vs 4h est)
[3/5] 🔧 #1889 Saved-searches panel — in progress
...
Batch complete: tasks 1887–1891
✅ Done: 1887,1888,1890,1891   ⏸️ Blocked: 1889 (missing field `saved_at`)
Actual: 1.4h AI total (vs 22h human est)   Validation: syntax ✓ frontend ✓
```

---

## Reference tables

**Sites:** 1 CardSparky · 2 CaseCipher · 3 Denick · 4 SoccerBeacon · 5 CardVaultIndex · 6 Dark History America

**Priority:** Critical (blocking/security/data-loss) · High (soon) · Medium (polish) · Low (nice-to-have)

**Size:** XS 1-2h · S 2-4h · M 4-8h · L 8-16h · XL 16+h

**Phases:** 1 Foundation/blocking · 2 Core · 3 Advanced · 4 Testing/polish  (phase order = work order; critical → Phase 1)

**Field defaults:** type `Enhancement` · status `Backlog` · assignee `Eric` · model `Auto`

---

## actual_hours math

`In Progress` → `Done` wall-clock, decimal hours (15 min = 0.25, 6 min = 0.1), 2 decimals, floor 0.05. Write via `PUT /pt/tasks/:id/progress` (touches status / actual_hours / done only).

---

## Resume rule

Status is the breadcrumb. Continue from the first `In Progress` task (re-check its code), then remaining `Backlog` in order. Never re-do `Done`.

---

## Don't

Hardcode a token (sign from `JWT_SECRET` at runtime) · write directly to the DB for creates/updates · use Unicode arrows in DB data (ASCII only) · set `actual_hours` at creation · build before approval · mark a blocked task `Done`.

---

*Full walkthrough: `PROJECT_TRACKER_USER_GUIDE.md`*
