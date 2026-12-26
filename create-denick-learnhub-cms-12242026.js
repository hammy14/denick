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
  name: 'Denick Learn Hub CMS 12242026',
  description: 'Centralized, Denick-Portal-owned CMS for Learn Hub content across sites. Author an article once, flag which site(s) publish it, and maintain domain variants (sports for CardSparky, TCG/gaming for CardVaultIndex) that render through one shared engine with two content registries. The CMS owns editorial PROSE only; interactive tools stay as code widgets embedded by key (e.g. {{widget: price-calculator}}) so React calculators/quizzes are not migrated into a CMS. Reuses the existing Denick content-hub pattern: useSiteContent() already pulls per-site content from denick.com/api/content/public/{siteId}, and the idea bucket + tracker are already per site_id; this adds a parallel mirror GET /api/content/learn/:siteId. Existing content migrates (not rewritten): CardSparky ~35 registry-driven sections (src/components/LearnHub/*, Beginner/Intermediate/Expert levels + sort_order already exist) and CardVaultIndex ~20 route pages behind a single LearningHub.jsx. Phased so we do not big-bang 35 articles: P1 Denick CMS foundation (data model, public API, admin list/editor/path-sequencer, workflow+versioning, linting, media, variant-drift), P2 shared render package + CardSparky and CardVaultIndex integration + migration + SEO SSR/prerender + caching/fail-soft + Try-it-now deep links, P3 central progress + quizzes/path-locking + badges/streaks/certificate + personalized next-lesson + content-health dashboard + accessibility + AI-assisted variant drafting. Legend in task descriptions: [asked] = user-requested, [rec] = my recommendation, [rec/gap] = my recommendation addressing a real gap (SEO). Site: Denick (site_id 3) because the CMS, API, and admin live on the Denick Portal; this is a cross-site build touching CardSparky and CardVaultIndex render layers - confirm placement.',
  status: 'Active', site_id: 3,
}
const TASKS = [
  // -- Phase 1: Denick CMS foundation --
  {
    title: 'Data model: learn_articles, learn_paths, per-site publish flags, redirects, glossary',
    description: '[asked] Core schema for the Learn Hub CMS on Denick. learn_articles (slug, title, level Beginner/Intermediate/Expert/All, body prose with widget-key placeholders, SEO fields, sort_order, status). Per-site publish flags so one article can be flagged for CardSparky and/or CardVaultIndex with per-site variant overrides (sports vs TCG). learn_paths (ordered "classes" referencing articles). Slug redirects table so migrated URLs do not 404. Glossary stored as data (not hardcoded). Mirror the existing per-site content-hub conventions.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Review the existing Denick content-hub tables and per-site_id conventions (content_* used by useSiteContent / api/content/public/{siteId}).\n2. Design learn_articles with: slug, title, level, body (prose + {{widget: key}} placeholders), seo_title/seo_description, sort_order, status (draft/review/published/scheduled), timestamps.\n3. Design per-site publish flags + per-site variant override (article_site_flags / variant columns) so sports vs TCG copy can diverge.\n4. Design learn_paths + ordered path_items referencing articles.\n5. Add learn_redirects (old_slug -> new_slug) and learn_glossary (term, definition, site scope).\n6. Write migrations, apply on the Denick VPS, verify tables; keep utf8mb4; ASCII-only where the plan column requires it.',
  },
  {
    title: 'Public API GET /api/content/learn/:siteId (+ single article / path endpoints)',
    description: '[asked] Read API the render layers consume, mirroring the existing GET /api/content/public/{siteId}. Returns only articles flagged+published for that site, with the site-appropriate variant resolved, levels, sort order, and learning paths. Add single-article (by slug) and single-path endpoints. Public/unauthenticated read; respect redirects.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Add GET /api/content/learn/:siteId returning published+flagged articles for the site with the resolved variant, levels, sort_order.\n2. Add GET /api/content/learn/:siteId/article/:slug and /path/:slug.\n3. Resolve slug redirects (301-style payload hint) so migrated URLs keep working.\n4. Shape the JSON for the shared render engine (prose + widget keys preserved verbatim).\n5. Match the existing content-hub auth posture (public read).\n6. node --check, deploy to Denick, verify payloads for site 1 (CardSparky) and the CardVaultIndex site id.',
  },
  {
    title: 'Admin: Learn Hub article list with filters (site, level, status)',
    description: '[asked] Admin UI in the Denick Portal listing all Learn Hub articles with filters by site flag, level, and status, plus search. This is the authoring home base. Shows per-site publish state at a glance.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Add a Learn Hub section to the Denick admin portal nav.\n2. Build the article list (title, level, per-site flags, status, updated_at) with filters + search.\n3. Wire to admin read endpoints (auth-gated).\n4. Row actions: edit, duplicate, change status.\n5. Reflect per-site publish badges (CardSparky / CardVaultIndex).\n6. Build, deploy, verify the list renders against seeded data.',
  },
  {
    title: 'Admin: article editor (Level, slug, widget-key insert, per-site variant switcher)',
    description: '[asked] The authoring editor. Fields: title, slug (auto from title, editable; show the explanation), Level dropdown (Beginner/Intermediate/Expert/All), SEO fields, prose body. Insert interactive tools by widget key (e.g. {{widget: price-calculator}}) rather than migrating React widgets. Per-site variant switcher so the sports and TCG versions of the same article can diverge where needed while sharing structure.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 1, est_hours: 8, model: MODEL,
    plan: '1. Build the editor form: title, slug (auto-generate + editable), Level dropdown, SEO title/description, body editor.\n2. Add a widget-key insert control listing available code widgets per site (validated against a registry).\n3. Add a per-site variant switcher (shared base + CardSparky/CardVaultIndex overrides) with clear "this differs from base" indicators.\n4. Save as draft; wire create/update endpoints.\n5. Preview reflecting the selected site variant.\n6. Build, deploy, verify create/edit round-trips including variant overrides and widget keys.',
  },
  {
    title: 'Admin: learning-path sequencer (ordered classes)',
    description: '[asked] UI to assemble ordered learning paths ("classes") from articles - drag-to-reorder, assign articles to a path, per-site flag the path. Backed by learn_paths/path_items.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL,
    plan: '1. Build a path editor: name, description, level, per-site flags.\n2. Add/remove articles and drag-to-reorder (persist sort order).\n3. Wire path create/update endpoints.\n4. Validate articles are published/flagged for the same site as the path.\n5. Preview the ordered path as a learner would see it.\n6. Build, deploy, verify ordering persists and renders.',
  },
  {
    title: 'Editorial workflow: draft/review/publish, version history, audit, scheduled publish',
    description: '[rec] Make the CMS safe for real editing. Status workflow (draft -> review -> published), per-save version history with restore, an audit trail (who changed what when), and scheduled publish (publish_at). Prevents accidental live edits and gives rollback. Impact: high governance value; Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Add status transitions (draft/review/published/scheduled) with guarded endpoints.\n2. Store a version row on each save; add a history view + restore.\n3. Record an audit entry (actor, action, field diff summary) per change.\n4. Add publish_at scheduling + a small scheduler/cron check that promotes scheduled -> published.\n5. Reflect status in the list/editor UI.\n6. Build, deploy, verify a scheduled article goes live and a version can be restored.',
  },
  {
    title: 'Pre-publish linting (broken links, unknown widget keys, missing SEO fields)',
    description: '[rec] Block or warn before publishing when an article has broken internal links, references a widget key that does not exist for the target site, or is missing SEO title/description. Keeps the hub clean as volume grows. Impact: medium-high; Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Define lint rules: internal link resolves, every {{widget: key}} exists in the site widget registry, SEO fields present, level set.\n2. Run lint on save + on publish; surface warnings/errors in the editor.\n3. Block publish on errors; allow override for warnings.\n4. Add a per-article lint status to the list view.\n5. Build, deploy, verify a bad widget key and a broken link are caught.\n6. Document the rule set.',
  },
  {
    title: 'Media library for Learn Hub images/assets',
    description: '[rec] Central place to upload, reuse, and reference images/diagrams in articles instead of pasting ad hoc URLs. Stores alt text (feeds accessibility + SEO). Impact: medium; Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Add an upload endpoint + storage (reuse existing Denick asset handling if present).\n2. Store filename, URL, alt text, dimensions, uploader.\n3. Build a picker in the editor to insert an asset reference.\n4. Enforce alt text on insert.\n5. Build, deploy, verify upload + insert + render.\n6. Note any CDN/caching follow-up.',
  },
  {
    title: 'Variant-drift detection (sports vs TCG copies out of sync)',
    description: '[rec] Because CardSparky and CardVaultIndex share article structure but differ by domain, variants drift. Detect when a base article changes but a site variant has not been updated, and surface it so an editor can reconcile. Impact: medium (maintainability); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 1, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Track base vs per-site variant last-updated timestamps/hashes.\n2. Flag variants that are older than the base (drifted) or missing.\n3. Surface a "drift" indicator in the list + a reconcile view showing the diff.\n4. Let an editor mark a variant reconciled.\n5. Build, deploy, verify drift is detected after a base edit.\n6. Feed drift count into the Phase 3 content-health dashboard.',
  },
  // -- Phase 2: render + site integration --
  {
    title: 'Shared render package: one engine, two content registries',
    description: '[rec] A reusable render layer (prose + widget-key resolution + levels + paths) that both sites embed, with a per-site widget registry (sports widgets vs TCG widgets) and per-site styling tokens. Avoids per-site duplicate hubs. Impact: high (foundation for both integrations); Effort: high.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL, impact: 5, effort: 4,
    plan: '1. Extract a render engine that takes the /api/content/learn payload and renders prose with widget-key slots.\n2. Define a per-site widget registry interface (site maps widget key -> local React component).\n3. Support levels, learning paths, and per-site theming tokens.\n4. Package it so CardSparky and CardVaultIndex can both consume it (shared module or published/copied package - decide during build).\n5. Provide graceful handling for an unknown widget key (render nothing + log).\n6. Build + unit-render against sample payloads for both sites.',
  },
  {
    title: 'CardSparky integration: LearnHubShell consumes the CMS',
    description: '[asked] Point CardSparky Learn Hub at the CMS. Replace the hardcoded registry-driven content (src/components/LearnHub/learnRegistry.js prose) with CMS-fed articles via the shared render engine, keeping the existing React widgets wired through the sports widget registry. Preserve existing routes/slugs (via redirects).',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL,
    plan: '1. Wire CardSparky LearnHubShell to GET /api/content/learn/1 (CardSparky site id - confirm) through the shared render engine.\n2. Build the sports widget registry mapping widget keys to existing CardSparky components (price-calculator, knowledge-check, etc.).\n3. Keep learnProgress/Completion Matrix/Achievements/LearningPaths working against CMS content.\n4. Preserve existing slugs/routes; add redirects for any that change.\n5. Keep seo.js output but source metadata from the CMS.\n6. Build (npx vite build), deploy via scripts/deploy.sh cardsparky, verify the hub renders from the CMS.',
  },
  {
    title: 'CardVaultIndex integration: LearningHub consumes the CMS',
    description: '[asked] Point CardVaultIndex Learn Hub at the CMS. Replace the single static LearningHub.jsx learningPaths array (and the ~20 route pages prose) with CMS-fed articles via the shared render engine and a TCG widget registry (deck builders, trade/deck-value/sealed-EV calculators). Preserve routes via redirects.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 8, model: MODEL,
    plan: '1. Wire CardVaultIndex LearningHub to GET /api/content/learn/:siteId (CardVaultIndex site id - confirm) through the shared render engine.\n2. Build the TCG widget registry mapping keys to existing CardVaultIndex components (deck builder, trade/deck-value/sealed-EV calculators).\n3. Replace the static learningPaths array with CMS paths.\n4. Preserve existing routes; add redirects for changed slugs.\n5. Handle multi-TCG scoping (Pokemon/MTG/Lorcana/StarWars/YuGiOh) in content filtering if needed.\n6. Build + deploy CardVaultIndex, verify render from the CMS.',
  },
  {
    title: 'Content migration: CardSparky ~35 sections + CardVaultIndex ~20 pages into the CMS',
    description: '[rec] Migrate existing prose into learn_articles (NOT rewritten - per the user). Convert each current section/page to an article with level + sort_order preserved, replace inline interactive tools with widget keys, and set per-site flags + variants. Add redirects for any changed URLs. Impact: high (unblocks both integrations with real content); Effort: high.',
    type: 'Chore', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 10, model: MODEL, impact: 4, effort: 4,
    plan: '1. Inventory CardSparky LearnHub sections (~35, with existing level + sort_order) and CardVaultIndex pages (~20).\n2. Script/semi-automate extraction of prose into learn_articles, preserving level + order; keep copy verbatim.\n3. Replace inline interactive tools with the matching {{widget: key}} placeholders.\n4. Set per-site flags; create sports/TCG variants where the content already differs (Pricing/Raw-vs-Graded/Condition).\n5. Add slug redirects for any URL changes.\n6. Run pre-publish lint on all; fix issues; verify counts match the originals.',
  },
  {
    title: 'SEO: SSR/prerender + JSON-LD + sitemap for Learn Hub (#1 priority)',
    description: '[rec/gap] The current client-rendered SPA gives Learn Hub weak SEO, yet the hub is the biggest organic-traffic opportunity. Add SSR or prerender for Learn Hub routes on both sites so crawlers get real HTML, emit JSON-LD (Article/HowTo/FAQ), per-article canonical + meta from the CMS, and generate a sitemap from published articles. This is the single highest-leverage item. Impact: very high; Effort: high.',
    type: 'Feature', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', phase: 2, est_hours: 10, model: MODEL, impact: 5, effort: 4,
    plan: '1. Choose SSR vs build-time prerender for Learn Hub routes per site (weigh hosting constraints; prerender likely simplest given current static-ish hosting).\n2. Render real HTML (title, meta description, canonical, headings, body) from the CMS payload for crawlers.\n3. Emit JSON-LD (Article/HowTo/FAQ as appropriate) per article.\n4. Generate a sitemap.xml from published+flagged articles per site; submit/reference it.\n5. Ensure www->non-www canonical is respected (CardSparky already 301s).\n6. Verify with a crawler/Lighthouse/Rich Results test on both sites.',
  },
  {
    title: 'Caching + fail-soft for the public Learn Hub API',
    description: '[rec] Learn Hub reads should be fast and must never white-screen if Denick is briefly unreachable. Cache responses (stale-while-revalidate) at the render layer and fall back to the last-good payload on API failure. Impact: high (reliability + speed); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 5, model: MODEL, impact: 4, effort: 3,
    plan: '1. Add HTTP cache headers / ETag to GET /api/content/learn/:siteId.\n2. Cache payloads at the render layer with stale-while-revalidate.\n3. Persist a last-good snapshot and serve it if the API errors/times out (fail-soft, no white screen).\n4. Add a cache-bust on publish (or short TTL) so edits appear promptly.\n5. Verify behavior with the API up, slow, and down.\n6. Deploy both sites.',
  },
  {
    title: 'Try-it-now deep links from articles into widgets/tools',
    description: '[asked] Let an article link "Try it now ->" directly into the relevant interactive tool (e.g. a pricing article -> the price calculator) with context pre-filled where possible. Bridges prose to the code widgets. Impact: medium-high (engagement); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 2, est_hours: 4, model: MODEL,
    plan: '1. Define a deep-link syntax in article prose (e.g. a widget key with a "launch" variant or a tool route + params).\n2. Resolve it per site to the correct local tool route.\n3. Pass context params where the target tool supports them.\n4. Render a clear "Try it now ->" affordance.\n5. Verify links land on the right tool on both sites.\n6. Deploy.',
  },
  // -- Phase 3: gamification + governance --
  {
    title: 'Central progress tracking across the Learn Hub',
    description: '[asked] Move/unify learner progress (articles read, path completion) into a central store keyed per user+site, so progress is consistent and reportable. Replaces the CardSparky-local learnProgress.js as the source of truth. Impact: high (foundation for gamification); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Design a progress store (user, site, article/path, status, timestamps).\n2. Add endpoints to read/update progress (auth-gated per user).\n3. Migrate CardSparky learnProgress to the central store (keep local fallback for anonymous).\n4. Wire the render engine to mark articles/paths complete.\n5. Build + deploy both sites.\n6. Verify progress persists across devices for a signed-in user.',
  },
  {
    title: 'Quizzes + path locking (knowledge checks gate progression)',
    description: '[asked] Knowledge-check quizzes attached to articles/paths; passing unlocks the next step in a learning path. Quizzes are code widgets referenced by key; pass/fail feeds central progress. Impact: medium-high; Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Model quiz association (article/path -> quiz widget key + pass threshold).\n2. Record quiz results into central progress.\n3. Implement path locking: next item unlocks on pass.\n4. Reuse the existing KnowledgeCheck component via the widget registry.\n5. Build + deploy both sites.\n6. Verify a path gates correctly and unlocks on pass.',
  },
  {
    title: 'Badges, streaks, and completion certificate',
    description: '[asked] Gamification rewards: badges for milestones, learning streaks, and a shareable certificate on path completion. Driven by central progress. Impact: medium (engagement/retention); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 3, effort: 3,
    plan: '1. Define badge/streak rules and a certificate template.\n2. Compute awards from central progress events.\n3. Build UI: badge shelf, streak indicator, certificate view/download.\n4. Make rules config-driven where practical.\n5. Build + deploy both sites.\n6. Verify a completed path awards a badge + certificate and streaks increment.',
  },
  {
    title: 'Personalized next-lesson (CardSparky collection-aware)',
    description: '[rec] Recommend the next article/path using signals we already have - on CardSparky, the user collection (sports owned, missing grading knowledge, etc.) can drive relevant suggestions; on CardVaultIndex, the TCGs they play. Impact: medium-high (relevance); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Define recommendation signals per site (CardSparky collection/sports; CardVaultIndex games).\n2. Build a simple ranking (progress gaps + owned-item relevance + level).\n3. Surface a "recommended next" module in the hub.\n4. Keep it a heuristic first (no ML); make it explainable.\n5. Build + deploy both sites.\n6. Verify recommendations differ sensibly by collection.',
  },
  {
    title: 'Content-health dashboard in the Denick Portal',
    description: '[rec] Editor-facing dashboard: per-site article counts by status/level, variant drift, lint failures, stale articles (not updated in N months), orphan articles (not in any path), and top/bottom by progress completion. One place to keep the hub healthy. Impact: medium-high (governance); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 6, model: MODEL, impact: 4, effort: 3,
    plan: '1. Aggregate counts by site/status/level.\n2. Surface drift (from the drift task), lint failures, stale and orphan articles.\n3. Add completion stats from central progress.\n4. Build the dashboard view in the admin portal with drill-down links to the editor.\n5. Deploy on Denick.\n6. Verify the metrics match the underlying data.',
  },
  {
    title: 'Accessibility pass across the rendered Learn Hub',
    description: '[rec] Make the shared render output accessible: semantic headings, alt text (enforced in media library), keyboard navigation, focus states, color contrast, and ARIA on interactive widgets. Also helps SEO. Impact: medium; Effort: medium.',
    type: 'Chore', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Audit the rendered hub with an a11y tool (axe/Lighthouse) on both sites.\n2. Fix heading structure, alt text, contrast, focus order, and ARIA on widgets.\n3. Ensure keyboard access to paths/quizzes/deep-links.\n4. Re-audit to confirm issues cleared.\n5. Build + deploy both sites.\n6. Document remaining known gaps.',
  },
  {
    title: 'AI-assisted variant drafting (sports <-> TCG)',
    description: '[rec] Speed up variant creation: from a base article, draft the sports or TCG variant (swap domain terms/examples) for an editor to review and edit - never auto-publish. Reduces the cost of keeping both sites rich. Impact: medium (authoring speed); Effort: medium.',
    type: 'Feature', status: 'Backlog', priority: 'Low', shirt_size: 'M', assignee: 'Eric', phase: 3, est_hours: 5, model: MODEL, impact: 3, effort: 3,
    plan: '1. Add an editor action "draft variant" from a base article.\n2. Generate a domain-adapted draft (sports <-> TCG terms/examples) into a draft variant (never published).\n3. Show a diff vs base for editor review.\n4. Keep a human in the loop: draft status only, requires manual publish.\n5. Build + deploy on Denick.\n6. Verify a generated draft is editable and gated behind review.',
  },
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
