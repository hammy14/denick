#!/usr/bin/env node
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
// Project Tracker (DB + API + JWT_SECRET) live in the Denick backend.
dotenv.config({ path: '/Users/endimac/denick/.env' })

const API_BASE = process.env.PT_API_BASE || 'http://localhost:3001/api'
const token = jwt.sign({ id: 1, role: 'admin', name: 'Kiro' }, process.env.JWT_SECRET, { expiresIn: '1h' })

async function api(path, body, method = 'POST') {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`${path} failed: ${data.error || res.status}`)
  return data
}

const DATE = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' }).replace(/\//g, '_')
const MODEL = 'Claude Opus 4.8'

// The tracker's title column rejected multi-byte punctuation (e.g. the arrow).
// Normalize smart punctuation to ASCII so nothing trips the column charset.
const ascii = (s) => String(s ?? '')
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/\u2192/g, '->').replace(/[\u2014\u2013]/g, '-').replace(/\u2026/g, '...')
  .replace(/[^\x00-\x7F]/g, '')

const PROJECT = {
  name: `Denick Admin UI Modernization — Option A ${DATE}`,
  description: 'Modernize the Denick admin portal to the chosen "Focused Light" (Option A) direction, built on the already-committed UI Kit foundation (one token layer + component kit, commit 2af022a, live at /manage/ui-kit). Five phases: (1) foundation & shell + command palette/pinned/release-status/activity; (2) core UX polish (breadcrumbs, toasts, quick-create, skeletons, empty states, shortcuts); (3) power tables (saved views, sort, bulk, inline edit, CSV, pagination); (4) visual system & content intelligence (icon set, health widget, drift badges, density/system theme, prefetch); (5) accessibility & responsive (focus, ARIA, reduced-motion, contrast, mobile, axe CI). Mockup reference: docs/DENICK_UI_REDESIGN_MOCKUPS.html. Non-destructive/incremental: legacy styles stay until each page adopts the kit.',
  status: 'Active',
  site_id: 3,
}

const TASKS = [
  // ── Phase 1 — Foundation & shell (the "Now") ──────────────────────────────
  { title: 'Finalize UI Kit: default Focused Light theme + topbar theme switcher', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1, est_hours: 3,
    description: 'The token layer + component kit already exist (/manage/ui-kit). Wire the chosen theme as the default and add a switcher to the topbar.',
    plan: '1. Call useUiTheme in the app root so data-ui is set on <html> (default "focused").\n2. Add a small theme switcher (focused/command/workspace) to the topbar next to the dark-mode toggle; persist to localStorage.\n3. Confirm the kit renders correctly under the default in /manage/ui-kit.\n4. Build.\nDone when: the admin loads with Focused Light applied and a working theme switcher, no regressions to existing pages.' },
  { title: 'Unify design tokens — retire admin-theme.css !important overrides', type: 'Bug', priority: 'High', shirt_size: 'M', phase: 1, est_hours: 8,
    description: 'variables.css (navy/amber) and admin-theme.css (blue/silver, !important) define two competing brand palettes; admin-theme.css wins and fights theming. Consolidate to one source so the shell/kit theme consistently.',
    plan: '1. Inventory every rule in admin-theme.css and what it overrides.\n2. Map legacy classes (.layout-sidebar, .sidebar-item, .layout-topbar, …) onto the --ui-* tokens / kit equivalents.\n3. Remove or scope the !important overrides so the token layer is authoritative; keep legacy selectors working during migration.\n4. Re-check representative pages (Dashboard, Project Tracker, Content) for visual regressions.\n5. Build + deploy (gated).\nDone when: a single token source drives brand/accent/surfaces; no !important palette fights remain; existing pages look unchanged or better.' },
  { title: 'Apply Option A shell to DenickLayout (slim topbar, search, breadcrumbs, pill nav)', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 1, est_hours: 10,
    description: 'Restyle the app shell to Focused Light: slim white topbar with a first-class centered search, breadcrumbs, and pill-style active nav items (replacing the blue-hyperlink look).',
    plan: '1. Rebuild the topbar: logo, centered search field (opens the command palette), deploy-status chip slot, theme + avatar.\n2. Add a breadcrumb bar derived from the route + nav config.\n3. Restyle sidebar items to kit pill/active treatment via tokens.\n4. Keep collapse/mobile-drawer behavior intact.\n5. Verify across a few routes; build + deploy (gated).\nDone when: the shell matches the Option A mockup, breadcrumbs reflect the route, and nav/collapse/mobile still work.' },
  { title: 'Nav badge counts (in-review, drift, plan requests)', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 1, est_hours: 4,
    description: 'Surface small count badges on nav items so pending work is visible without hunting.',
    plan: '1. Add a lightweight counts endpoint (or reuse existing: plan_requests pending, learn in-review, learn drift from /learn/health).\n2. Fetch on layout mount with a short cache; render badges in the sidebar nav config.\n3. Fail-soft: no badge if the count errors.\n4. Build.\nDone when: nav items show accurate counts that refresh on navigation and degrade silently on error.' },
  { title: 'Pinned + Recent navigation', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 1, est_hours: 6,
    description: 'Let the user pin favorite destinations and auto-track recently visited pages for one-click re-access.',
    plan: '1. Persist pinned keys + a recent-visited list (localStorage, capped).\n2. Add a Pinned group at the top of the sidebar + a pin affordance on nav items/pages.\n3. Record recents on route change; show a Recent group or command-palette section.\n4. Build.\nDone when: pins persist and appear at top; the last-visited pages are reachable in one click.' },
  { title: 'Command palette → action mode (entity search + run actions)', type: 'Enhancement', priority: 'High', shirt_size: 'L', phase: 1, est_hours: 12,
    description: 'Upgrade the existing ⌘K palette from navigation-only to fuzzy entity search (articles, tasks, sites, users) plus verbs (publish, create task/article, switch site, go-to), with recent commands.',
    plan: '1. Define an action registry (label, group, keywords, run()).\n2. Add a search endpoint (or client index) across key entities with fuzzy matching.\n3. Render grouped results (Actions / Go to / Recent) with keyboard nav + enter-to-run.\n4. Wire safe actions (navigate, create, switch site); route risky actions (deploy) through confirmation.\n5. Track recent commands; add tests for the matcher.\n6. Build + deploy (gated).\nDone when: ⌘K finds entities and runs at least navigate/create/switch-site; results are keyboard-driven and grouped.' },
  { title: 'Release/deploy status panel (read-only)', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 1, est_hours: 8,
    description: 'Per-site panel showing deployed commit vs origin and working-tree state (synced/ahead/dirty) and last-deployed — read-only, the status surface that targets the dirty-tree/unpushed pain.',
    plan: '1. Add an admin-only backend endpoint that reports, per site repo: HEAD, origin/main, ahead/behind, dirty-tree flag, last deploy time (read-only git/status; never executes deploys).\n2. Guard with requireAuth + admin; no shell beyond read-only git queries.\n3. Build the panel UI (table with status badges) in the admin.\n4. Cache briefly; fail-soft.\n5. Build + deploy (gated).\nDone when: the panel accurately shows each site’s deployed vs origin + dirty state, with no ability to mutate anything.' },
  { title: 'Guarded deploy trigger from the release panel', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 1, est_hours: 8, impact: 4, effort: 4,
    description: 'RECOMMENDATION (security-sensitive): add a Deploy button that runs scripts/deploy.sh for a site from the admin — admin-only, confirmed, pre-flight gated, and audited. Effectively remote command execution, so build the guardrails first.',
    plan: '1. Admin-only endpoint that shells deploy.sh for a specific site; reject any other input (no arbitrary commands).\n2. Pre-flight gate: refuse if the working tree is dirty or the branch is behind; require it to be clean/committed (the manual gate, enforced in code).\n3. Require an explicit confirm (type the site name) + rate-limit; stream output back.\n4. Write an audit-log entry (who, site, commit) for every trigger.\n5. Feature-flag it off by default; document the risk.\n6. Build + deploy (gated).\nDone when: a clean, committed site can be deployed from the UI by an admin with confirmation + audit, and a dirty/behind tree is refused.' },
  { title: 'Activity & concurrency awareness', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 1, est_hours: 8,
    description: 'Surface recent changes across sessions and warn when a repo working tree is dirty from another session, to prevent the multi-session collisions seen during development.',
    plan: '1. Feed from the existing audit log + the release-status endpoint (dirty-tree flags).\n2. Build an activity feed card (who/what/when) + a dirty-tree warning banner.\n3. Place it on the dashboard and/or release panel.\n4. Fail-soft.\n5. Build.\nDone when: recent cross-session activity is visible and a dirty working tree is flagged before you act on that repo.' },

  // ── Phase 2 — Core UX polish ───────────────────────────────────────────────
  { title: 'Breadcrumbs + persistent page titles', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 2, est_hours: 4,
    description: 'Consistent breadcrumb + page-title component derived from the route/nav config, used across pages.',
    plan: '1. Build a Breadcrumb/PageHeader kit component (title + crumb trail + actions slot).\n2. Derive crumbs from the nav config + route params.\n3. Adopt on the main pages (Dashboard, Content, Projects).\n4. Build.\nDone when: pages show accurate breadcrumbs + title; deep pages link up a level.' },
  { title: 'Toast system + optimistic UI with rollback', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2, est_hours: 8,
    description: 'A global toast/notification system; mutating actions apply optimistically and roll back + toast on failure.',
    plan: '1. Add a ToastProvider + useToast (success/error/loading, with Undo/Retry affordances).\n2. Create an optimistic-mutation helper (apply, then confirm/rollback on server response).\n3. Adopt on a few mutations (publish, save, status change) as the pattern.\n4. Handle failure: revert state + error toast.\n5. Build.\nDone when: save/publish actions confirm via toast and correctly roll back on failure.' },
  { title: 'Global quick-create (+) menu', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 2, est_hours: 4,
    description: 'A topbar + menu to create common entities (task, article, announcement, path) and start a deploy, from anywhere.',
    plan: '1. Build a dropdown menu component with grouped create/operate actions.\n2. Wire to the create flows (reuse existing editors/modals).\n3. Add keyboard shortcut (c) to open it.\n4. Build.\nDone when: the + menu creates each listed entity from any screen.' },
  { title: 'Skeleton loaders (replace "Loading…")', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 2, est_hours: 4,
    description: 'Use the kit Skeleton component for perceived speed in place of plain "Loading…" text.',
    plan: '1. Build skeleton variants (card, stat row, table rows) in the kit.\n2. Replace "Loading…" states on the heaviest pages (Dashboard, lists).\n3. Respect prefers-reduced-motion.\n4. Build.\nDone when: primary pages show skeletons matching their layout while loading.' },
  { title: 'Empty states with next actions', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 2, est_hours: 3,
    description: 'Replace dead-end empty views with the kit EmptyState (icon, message, primary action).',
    plan: '1. Build the EmptyState usage pattern.\n2. Apply to key lists/tables (filtered-empty + truly-empty cases).\n3. Each empty state points to the action that fills it.\n4. Build.\nDone when: empty lists show guidance + a next-step button instead of blank space.' },
  { title: 'Keyboard shortcuts + "?" cheatsheet', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 2, est_hours: 6,
    description: 'A discoverable shortcut layer (navigation g-combos, c to create, / to search, ⌘K palette, j/k in lists) with a "?" overlay listing them.',
    plan: '1. Add a global keybinding handler (scoped, ignores inputs).\n2. Implement core shortcuts: ⌘K, /, c, c+t/c+a, g+d/g+p/g+c, ? for the sheet.\n3. Build the cheatsheet overlay from a registry so it stays in sync.\n4. Respect focus/inputs; a11y for the overlay.\n5. Build.\nDone when: the shortcuts work and "?" shows an accurate, grouped cheatsheet.' },

  // ── Phase 3 — Power tables ─────────────────────────────────────────────────
  { title: 'Saved views / filters (persisted)', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 3, est_hours: 8,
    description: 'Let users filter list pages (status/site/level/etc.) and save named views to re-apply.',
    plan: '1. Build a filter bar + view chips kit pattern.\n2. Persist named views (per user/page) via localStorage or a small endpoint.\n3. Apply to Project Tracker + Articles first.\n4. URL-sync the active filter for shareability.\n5. Build.\nDone when: a user can filter, save a named view, and re-apply it later.' },
  { title: 'Column sort + sticky headers', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3, est_hours: 4,
    description: 'Sortable column headers and sticky headers on the kit Table for long lists.',
    plan: '1. Add sort state + indicators to the kit Table.\n2. Make headers sticky within scroll containers.\n3. Adopt on Project Tracker/Articles/Users.\n4. Build.\nDone when: clicking a header sorts; headers stay visible while scrolling.' },
  { title: 'Bulk actions (select → publish/archive)', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 3, est_hours: 8,
    description: 'Row selection + a selection toolbar to act on many rows at once. Server-side authz enforced on every bulk mutation (not just the hidden UI).',
    plan: '1. Add row + header checkboxes and a selection toolbar to the kit Table.\n2. Implement bulk endpoints (publish/archive/export) that re-check auth + ownership per item server-side.\n3. Confirm destructive bulk actions; toast results with partial-failure handling.\n4. Adopt on Articles/Project Tracker.\n5. Build + deploy (gated).\nDone when: selecting rows enables bulk publish/archive with server-side authz and clear result feedback.' },
  { title: 'Inline edit (status, size)', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3, est_hours: 6,
    description: 'Edit common cell fields (task status, size) inline without opening the full editor, with optimistic save.',
    plan: '1. Add an inline-editable cell (select/text) to the kit Table.\n2. Wire optimistic save + rollback via the toast/optimistic helper.\n3. Adopt on Project Tracker status/size.\n4. Build.\nDone when: status/size can be changed inline and persists, rolling back on error.' },
  { title: 'CSV export', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 3, est_hours: 3,
    description: 'Export the current (filtered) table view to CSV.',
    plan: '1. Add a client CSV builder that respects active filters/sort/columns.\n2. Add an Export button to list pages.\n3. Handle large lists (stream or server-side if needed).\n4. Build.\nDone when: Export downloads a CSV matching the current view.' },
  { title: 'Pagination / virtualization for long lists', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3, est_hours: 6,
    description: 'Paginate or virtualize long tables so big lists stay fast.',
    plan: '1. Choose per-page pagination or row virtualization per page size.\n2. Add a pager component to the kit; wire server-side paging where lists are large.\n3. Adopt on the longest lists (Articles, Login History).\n4. Build.\nDone when: long lists render quickly with working paging/virtualization.' },

  // ── Phase 4 — Visual system & content intelligence ────────────────────────
  { title: 'Emoji → consistent icon set migration', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 4, est_hours: 8,
    description: 'Replace mixed-weight emoji nav/action icons with a consistent line-icon set (e.g. Lucide) that themes with tokens.',
    plan: '1. Pick a dependency-light icon set; add an Icon kit wrapper.\n2. Map each nav/action emoji to an icon.\n3. Swap in the nav config + kit components; keep aria-labels.\n4. Verify alignment/weight across themes.\n5. Build.\nDone when: nav + key actions use consistent, theme-aware icons instead of emoji.' },
  { title: 'Content-health home widget', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 4, est_hours: 4,
    description: 'Surface the /learn/health metrics (per-site published, drift, orphan) as a dashboard widget with a link to the editor.',
    plan: '1. Build a widget card consuming /api/learn/health.\n2. Show published/drift/orphan highlights per site.\n3. Link through to the content-health page/editor.\n4. Build.\nDone when: the dashboard shows accurate health highlights linking to detail.' },
  { title: 'Per-site variant-drift badges inline', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 4, est_hours: 3,
    description: 'Flag articles whose per-site variant has drifted from the base, inline in content lists.',
    plan: '1. Use the existing drift signal (/learn/drift or health).\n2. Render a small drift badge on affected rows in content lists.\n3. Link to reconcile.\n4. Build.\nDone when: drifted articles are visibly flagged in the list.' },
  { title: 'Density toggle (comfortable / compact)', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 4, est_hours: 3,
    description: 'A user density preference that tightens row/padding via the --ui-density token.',
    plan: '1. Add a density setting (persisted) that sets a data attribute / --ui-density.\n2. Ensure kit components respond to it.\n3. Add the toggle to settings/topbar.\n4. Build.\nDone when: switching density visibly tightens/relaxes spacing and persists.' },
  { title: 'Add "System" theme option', type: 'Enhancement', priority: 'Low', shirt_size: 'XS', phase: 4, est_hours: 2,
    description: 'Add a System (follow-OS) option alongside light/dark that tracks prefers-color-scheme.',
    plan: '1. Extend the theme setting with "system".\n2. When system, follow prefers-color-scheme + listen for changes.\n3. Build.\nDone when: System mode matches the OS and updates live when the OS theme changes.' },
  { title: 'Prefetch-on-hover for routes', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 4, est_hours: 3, impact: 3, effort: 2,
    description: 'RECOMMENDATION: prefetch a route’s lazy chunk on nav-item hover/focus for snappier navigation.',
    plan: '1. On sidebar/nav hover+focus, trigger the route’s dynamic import.\n2. Debounce + avoid duplicate prefetch; respect data-saver.\n3. Build.\nDone when: hovering a nav item warms its chunk so navigation feels instant.' },

  // ── Phase 5 — Accessibility & responsive (ties #2661) ─────────────────────
  { title: 'Visible focus rings across controls', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 5, est_hours: 4,
    description: 'Consistent :focus-visible rings on buttons, links, inputs, and custom controls.',
    plan: '1. Add a token-based focus-ring style to the kit + global controls.\n2. Audit custom controls (dropdowns, tabs) for focus visibility.\n3. Verify keyboard tab order is visible throughout.\n4. Build.\nDone when: every interactive control shows a clear focus ring when keyboard-focused.' },
  { title: 'ARIA on custom dropdowns (site-switcher listbox)', type: 'Bug', priority: 'Medium', shirt_size: 'S', phase: 5, est_hours: 4,
    description: 'The hand-rolled site switcher lacks listbox semantics + keyboard support. Add role=listbox/option, aria-selected, and arrow/enter/escape handling.',
    plan: '1. Add role="listbox"/"option" + aria-selected + aria-activedescendant to the switcher.\n2. Implement ↑/↓ to move, Enter to select, Esc to close, roving focus.\n3. Apply the same pattern to any other hand-rolled dropdowns.\n4. Verify with keyboard + a screen reader.\n5. Build.\nDone when: the site switcher is fully keyboard + screen-reader operable with correct ARIA.' },
  { title: 'Reduced-motion support', type: 'Enhancement', priority: 'Low', shirt_size: 'XS', phase: 5, est_hours: 2,
    description: 'Honor prefers-reduced-motion across animations (skeletons, transitions).',
    plan: '1. Add a global prefers-reduced-motion media rule disabling non-essential animation.\n2. Verify skeletons/transitions respect it.\n3. Build.\nDone when: with reduced-motion on, animations are disabled/minimized.' },
  { title: 'Contrast audit on the final palette', type: 'Chore', priority: 'Medium', shirt_size: 'S', phase: 5, est_hours: 3, impact: 4, effort: 2,
    description: 'RECOMMENDATION: verify all theme color pairs meet WCAG AA (AAA where feasible) and fix any failures.',
    plan: '1. Compute contrast ratios for text/bg + accent pairings in each theme.\n2. Fix any pair below AA; document ratios.\n3. Ensure amber is paired with dark ink, never white, etc.\n4. Build.\nDone when: all themed text/control pairs pass WCAG AA with documented ratios.' },
  { title: 'Responsive / mobile pass (sidebar → drawer)', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 5, est_hours: 8,
    description: 'Make the shell and key pages usable on small screens (sidebar collapses to a drawer, stacked content, touch targets).',
    plan: '1. Verify/upgrade the sidebar→drawer behavior with the new shell.\n2. Make topbar/search/breadcrumbs responsive; adequate touch targets.\n3. Stack dense layouts (stat grids, two-column work areas) on narrow screens.\n4. Test on phone widths.\n5. Build + deploy (gated).\nDone when: the admin is navigable and readable on phone widths without horizontal scroll.' },
  { title: 'axe / Lighthouse accessibility gate in CI', type: 'Chore', priority: 'Medium', shirt_size: 'S', phase: 5, est_hours: 4, impact: 3, effort: 3,
    description: 'RECOMMENDATION: add an automated a11y check (axe/Lighthouse) to the build/CI so regressions are caught.',
    plan: '1. Add axe-core (or Lighthouse CI) against key routes.\n2. Set a baseline + fail threshold for new violations.\n3. Wire into the CI workflow.\n4. Document how to run locally.\nDone when: CI runs an a11y check and flags new violations on key routes.' },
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
    // Apply shared defaults + ASCII-safe text to every task.
    for (const t of TASKS) {
      t.assignee = 'Eric'; t.model = MODEL; t.status = t.status || 'Backlog'
      t.title = ascii(t.title); t.description = ascii(t.description); t.plan = ascii(t.plan)
    }
    assertTasks(TASKS)

    const RESUME_ID = process.env.RESUME_PROJECT_ID
    let projectId, startIdx = 0
    if (RESUME_ID) {
      projectId = Number(RESUME_ID)
      startIdx = Number(process.env.RESUME_START || 0)
      console.log(`Resuming project ${projectId} from task #${startIdx + 1}`)
    } else {
      const existing = await api('/pt/projects', null, 'GET').catch(() => ({ projects: [] }))
      const list = existing.projects || existing || []
      if (Array.isArray(list) && list.some(p => p.name === PROJECT.name && p.site_id === 3)) {
        throw new Error(`A project named "${PROJECT.name}" already exists for site 3 — aborting to avoid a duplicate.`)
      }
      const created = await api('/pt/projects', { ...PROJECT, name: ascii(PROJECT.name), description: ascii(PROJECT.description) })
      projectId = created.id
      console.log(`Created project ${projectId}: ${PROJECT.name}`)
    }
    let count = 0
    for (let i = startIdx; i < TASKS.length; i++) {
      const task = TASKS[i]
      const { id } = await api('/pt/tasks', { ...task, project_id: projectId })
      count++
      console.log(`  + [P${task.phase}] task ${id}: ${task.title}`)
    }
    console.log(`Done — project ${projectId}: ${count} tasks created this run`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
