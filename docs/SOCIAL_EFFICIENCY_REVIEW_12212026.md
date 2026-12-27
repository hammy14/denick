# Social Media Section — Efficiency Review (12/21/2026)

Task #2355 (Spike), part of the Social Media Section Overhaul (project #108). This pass focuses on
efficiency and quality beyond the fixes already shipped in this project. Spikes don't auto-build —
the proposed follow-ups at the bottom are for approval.

## Fixed in this project (for reference)
- **Site scoping** (#2348): every sub-tab now filters by the active site; Denick = all-sites.
- **Analytics "Could not load"** (#2349): the frontend/backend contract was mismatched (accounts
  returned as a count but read as an array; byPlatform/byMonth field names differed; a missing
  engagement column + endpoint). Fixed; manual engagement now persists.
- **Phantom endpoints**: `/social/posts/:id/publish` (#2350) and `/social/templates` CRUD (#2353)
  were called by the UI but never existed. Built.
- **Reddit tab** (#2351): was styled in a dark theme (light-gray text on the light portal = invisible,
  which read as "nothing happens"). Restyled to portal theme + explainer.

## Remaining findings

### 🔵 R1 — "From Blog" is hardcoded and CardSparky-specific
`SocialPostsManager` imports a static `ARTICLES` array from `BlogPage.jsx`, and `createFromBlog`
defaults the link to `cardsparky.com`. It is neither API-driven nor per-site. Deferred this round by
decision; `tex7275_Content.articles` (12 rows) is the natural per-site source when revisited.

### 🔵 R2 — Accounts are loaded independently by multiple pages
`SocialMediaManager` and `SocialPostsManager` each fetch `/social/accounts` on mount. A shared
loader (or caching accounts in context) would cut duplicate round-trips and keep them in sync.

### 🔵 R3 — `/social/analytics` recomputes every load
The analytics aggregation runs several GROUP BY queries on every open with no caching. A short TTL
cache (like the SEO section uses) would cut repeated work; invalidate on post writes.

### 🔵 R4 — Silent catch blocks swallow errors
Most Social page loaders use `catch (err) { /* silently fail */ }`, so failures show as empty UI with
no signal. Surface a toast or inline error so problems are visible (this is what made the analytics
bug look mysterious).

### 🔵 R5 — Manual engagement is low-value busywork
Engagement numbers are hand-typed per post. Few people maintain this. Consider dropping the manual
engagement UI entirely (keep the free, useful local metrics: counts by status/platform/month) unless
there's a real workflow for it. Real per-platform APIs were intentionally ruled out (cost/ROI).

### 🟢 E1 — Reddit uses one global account
`reddit.js` reads one set of `REDDIT_*` env credentials. Fine for a single operator; just note that
"per site" Reddit isn't supported (and, per the Reddit-as-manual-channel guidance, probably shouldn't be).

## Proposed follow-up tasks (need approval before creating)
1. 🔵 Share account loading via SiteContext / a hook (R2) — Enhancement · S
2. 🔵 Add a short-TTL cache to `/social/analytics` with write invalidation (R3) — Enhancement · S
3. 🔵 Replace silent catches with visible errors across Social pages (R4) — Chore · S
4. 🔵 Decide on manual engagement: keep or remove (R5) — Spike/Chore · XS
5. 🟢 (If/when wanted) API-driven, per-site "From Blog" from tex7275_Content.articles (R1) — Enhancement · M

None of these are blocking; the section is now functional and consistent.
