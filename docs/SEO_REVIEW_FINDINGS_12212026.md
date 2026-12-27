# SEO Section — Code Review Findings (12/21/2026)

Task #2303 (Spike). Deep-dive review of the Denick admin portal's SEO section.
Findings are tagged 🔴 system issue / 🔵 recommendation / 🟢 enhancement. Fixes are
**not** auto-built from a Spike — the proposed follow-up tasks at the bottom are for approval.

## Scope reviewed
- `routes/seoResearch.js` (702 lines) — keywords, competitors, gaps, analytics, history, recommendations, import/export
- `routes/seo.js` — sitemap.xml + robots.txt
- `routes/yugiohSEOContent.js` (332 lines)
- `src/pages/seo/` — SeoAnalytics, SeoAuditChecklist, SeoCsvImport, SeoRecommendations, SeoResearch
- `src/utils/` strategy modules — keywordStrategy, linkBuildingStrategy, landingPageOptimization, titleMetaOptimization, userJourneyOptimization
- `src/pages/monitoring/RankTracking.jsx`

## Findings

### 🔴 S1 — Keyword list cache goes stale after import / bulk writes
`routes/seoResearch.js` caches the keyword list for 5 min and invalidates on create/update/delete,
but **not** on `/seo/keywords/import`, `/seo/keywords/bulk-positions`, or `/seo/keywords/:id/position`.
After a CSV import or a position update the list serves stale data for up to 5 minutes.
*(Already captured as task #2304.)*

### 🔴 S2 — `routes/yugiohSEOContent.js` is dead code with unauthenticated writes
The file defines `POST/PUT/DELETE /content` **with no `requireAuth`/`requireAdmin`**, but it is
**never mounted** in `server.js` (only `yugiohTCGConsolidated` is, at `/api/v2/yugioh`). So the routes
aren't currently exposed — but the file is a landmine: if anyone wires it up, it exposes unauthenticated
content writes. Either delete it or secure it before mounting.

### 🔵 R1 — ~2,088 lines of dead strategy utils
`keywordStrategy.js`, `linkBuildingStrategy.js`, `landingPageOptimization.js`, `titleMetaOptimization.js`,
and `userJourneyOptimization.js` are imported in **zero** files. They're either abandoned or never wired
into the UI. Decide per file: wire into the SEO pages (if the output is wanted) or delete to cut dead weight.

### 🔵 R2 — Keyword import creates duplicates; bulk loops aren't transactional
`/seo/keywords/import` inserts every row with no dedupe (same site_id + keyword can be added repeatedly),
and the `import` / `bulk-positions` loops run row-by-row with no transaction, so a mid-loop failure leaves
a partial write. *(Already captured as task #2305.)*

### 🔵 R3 — In-memory keyword cache is unbounded
The module-level `cache` Map only evicts a key when that same key is re-read after its TTL. A rotating set
of filter/search querystrings grows it without bound. Add a size cap + eviction. *(Captured in #2305.)*

### 🔵 R4 — `target_date` is not validated
`/seo/gaps` POST/PUT take `req.body.target_date || null` with no date validation; a malformed value
surfaces as a raw DB error instead of a 400. Low risk, easy to validate.

### 🟢 E1 — Analytics `byIntent` includes blank intent as its own bucket
`GROUP BY intent` lumps all empty-intent keywords into a `''` row. Minor display nit — relabel to
"Unspecified" or exclude.

## Not issues (verified)
- `routes/seo.js` serving `/sitemap.xml` + `/robots.txt` without auth is correct (crawler endpoints).
- Keyword/competitor/gap CRUD is parameterized (no SQL injection) and sort columns are allow-listed.
- Export endpoints are behind `requireAuth`.
- SEO pages handle loading/error states (SeoResearch has 18 catch paths, CsvImport 5, etc.).

## Proposed follow-up tasks (need approval before creating)
1. 🔴 Delete or secure `routes/yugiohSEOContent.js` (dead unauth write routes) — Chore/Bug · XS
2. 🔵 Triage the 5 dead strategy utils: wire into UI or delete — Chore · S
3. 🔵 Validate `target_date` on gap create/update (return 400 on bad input) — Bug · XS
4. 🟢 Relabel/trim blank-intent bucket in `/seo/analytics` — Enhancement · XS

(S1/R2/R3 are already tasks #2304 and #2305 in this project, so they are not re-proposed here.)
