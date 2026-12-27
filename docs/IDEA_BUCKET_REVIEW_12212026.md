# Idea Bucket — Code Review Findings (12/21/2026)

Task #2504 (Spike), project #118. Review of the Idea Bucket end to end:
`routes/projectTracker.js` idea-bucket endpoints and the `IdeaBucket` component in
`src/pages/projects/ProjectTracker.jsx`. Tagged 🔴 issue / 🔵 recommendation / 🟢 enhancement.
Spikes don't auto-build — proposed follow-ups are at the bottom.

## Fixed earlier / in this project (reference)
- **Delete recovery**: single + bulk delete now log each item's text to `activity_log` (recoverable).
- **Context tagging** (#2503): ideas can carry Tab / Sub-tab / Page from the site nav.

## Findings

### 🔵 R1 — `sort_order` assignment isn't transactional
POST computes `MAX(sort_order)` then increments in a loop with separate INSERTs. Two concurrent
adds could read the same max and collide on `sort_order`. Low risk for a single operator, but a
transaction (or `INSERT ... (SELECT MAX+1)`) would make it correct. Ordering collisions only affect
display order, not data.

### 🔵 R2 — No duplicate guard on add
The same idea text can be added repeatedly to a bucket. (Being addressed by #2505, which flags
duplicates against active + previously-asked items.) No extra action needed if #2505 ships.

### 🔵 R3 — Silent failures in the UI
`load()` and `remove()`/`clearAll()` swallow errors (`catch { /* ignore */ }`), so a failed load
shows an empty bucket with no signal. Surface a toast/inline error on failure.

### 🔵 R4 — `clearAll` uses `window.confirm`
Functional, but inconsistent with the portal's `ConfirmDialog` used elsewhere. Minor UX consistency.

### 🟢 E1 — "Copy AI prompt" doesn't record what was asked
Today Copy AI prompt just copies text; the bucket has no memory of what was already requested.
(Being addressed by #2505: stamp items "asked" + keep a Previously-asked history.)

### 🟢 E2 — No way to act on a single idea
The only exit is the whole-bucket prompt. (Being addressed by #2508: promote one idea to a task/project.)

## Not issues (verified)
- Endpoints are `requireAuth` and parameterized (no injection).
- `text` is length-capped (`vStr(..., 1000)`); nav context is length-capped.
- Site scoping is correct (every query is keyed by `site_id`).
- Deletes are now logged for recovery.

## Proposed follow-up tasks (need approval before creating)
1. 🔵 Make `sort_order` assignment transactional (R1) — Chore · XS
2. 🔵 Surface load/remove errors instead of swallowing them; use ConfirmDialog for clearAll (R3/R4) — Chore · XS

Everything else (R2/E1/E2) is already covered by existing tasks #2505 / #2508 / #2509 in this project.
