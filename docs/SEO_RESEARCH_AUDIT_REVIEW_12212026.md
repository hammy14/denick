# SEO Research + Audit — Frontend Review (12/21/2026)

Task #2517 (Spike), project #121. Frontend/UX review of the SEO Research and Audit pages.
Backend (`routes/seoResearch.js`) was already hardened in project #105 (#2303–2345 Done) so it is
out of scope here. Findings map to the fix tasks #2518–#2521.

## SEO Research (`src/pages/seo/SeoResearch.jsx`)
Strong overall: site-aware CRUD for Keywords / Competitors / Content Gaps, debounced search,
volume/difficulty filters + sort, Analytics + Recommendations sub-tabs, CSV import, an `n` keyboard
shortcut, good accessibility (role=tab/aria), and load error handling with Retry.

- 🔵 **Formatting/consistency:** uses a bespoke inline `Modal` + local style constants (`btnPrimary`,
  `inputStyle`, …) instead of the portal's shared `.modal`/`.panel` + button classes used everywhere
  else. The modal close renders a literal `x` instead of `✕`. → #2519.
- 🔵 **Silent save failures:** `saveKeyword` / `saveCompetitor` / `saveGap` only act on a 2xx response;
  a failure does nothing — no success or error toast. Loads surface errors, saves don't. → #2519.

## SEO Audit (`src/pages/seo/SeoAuditChecklist.jsx`)
A static manual checklist driven by `technicalSeoAuditConfig`.

- 🔴 **Not persisted, not site-scoped:** all state lives in `localStorage` (`cs_seo_audit`) — per-browser,
  shared across *every* site, lost on another device/user. No server storage, no per-site progress. → #2518.
- 🔵 **Static, not a real audit:** it lists fixed items; it never inspects the actual site. Real audit =
  the on-page crawler (#2166) + Google Search Console (#2164), Phase 3. Keep the manual checklist for
  judgment items.
- 🔵 **Index-based IDs:** checklist items key off array index (`${category}_${j}`) and best practices off
  `bp_${i}` — reordering the config silently mismatches saved checks. Use stable slugs. → #2520.
- 🔵 **Divide-by-zero:** the "Overall %" is `NaN` if a section is empty. → #2520.
- 🔵 **Leftover `cs_` key** (CardSparky naming) and **no Reset** button. → #2520.

## Not issues (verified)
- Backend SEO routes are authed, parameterized, cached-with-invalidation, dedupe + transactional
  import, validated `target_date`, relabeled blank-intent (all shipped in #105).
- Research is already site-aware and accessible.

## Fix tasks (this project)
#2518 audit server-side + per-site · #2519 Research portal modal/buttons + Toast ·
#2520 audit robustness · #2166 real crawler audit · #2164 GSC live data · #2521 HTML guide.
