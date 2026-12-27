# Social Media Section — Code Review Findings (12/21/2026)

Task #2307 (Spike). Deep-dive review of the Denick admin portal's Social Media section.
Tagged 🔴 system issue / 🔵 recommendation / 🟢 enhancement. Spikes don't auto-build — the
proposed follow-ups at the bottom are for approval.

## Scope reviewed
- `routes/social.js` (162 lines) — accounts, posts, analytics, footer-links
- `routes/reddit.js` (400 lines) — Reddit OAuth, submit/draft/metrics, posts CRUD
- `src/pages/social/` — SocialMediaManager, SocialPostsManager, SocialCalendar, SocialAnalytics, RedditManager
- `src/services/redditApi.js`
- DB `tex7275_Social`: social_accounts, social_posts, reddit_posts, social_templates

## Findings

### 🔴 S1 — `/social/posts` perpage/page uncapped and unvalidated
`GET /social/posts` builds `LIMIT ? OFFSET ?` from `parseInt(perpage)` / `parseInt(page)` with no
upper bound or `vInt` validation, so one request can pull the entire `social_posts` table.
*(Already captured as task #2308.)*

### 🔵 R1 — Social routes skip the shared validators
`routes/social.js` **and** `routes/reddit.js` both destructure `req.body` directly and use **zero**
`vStr`/`vInt`/`vEnum` calls — unlike the rest of the portal. No length limits or enum checks on
account/post/reddit fields. *(Captured in #2309; extend its scope to reddit.js.)*

### 🔵 R2 — No activity logging in Social
`routes/social.js` performs no `logActivity` on create/update/delete; SEO and other sections do.
Social changes leave no audit trail. *(Captured in #2309.)*

### 🔵 R3 — `PUT /social/accounts/:id` can null required fields
The update handler does not require platform/handle/profile_url (the POST does), so a partial update
can blank them out. *(Captured in #2309.)*

### 🔵 R4 — `redditApi.js` silent failures
`getStatus()` and `getPosts()` call `res.json()` without checking `res.ok` first, so an error response
is parsed as data instead of surfaced. *(Captured in #2309.)*

### 🔵 R5 — `social_templates` is an orphaned table
`social_templates` exists in `tex7275_Social` but is referenced by **no** route or page. Either build the
templates feature it implies or drop the table.

### 🟢 E1 — Analytics `byPlatform` excludes null-account posts
`GET /social/analytics` `byPlatform` uses an INNER JOIN on `social_accounts`, so posts with a null
`account_id` are dropped from the platform breakdown while still counted in the overall totals —
the two numbers won't reconcile. Use a LEFT JOIN or an explicit "Unassigned" bucket.

## Not issues (verified)
- `routes/reddit.js` is solid: every route is `requireAuth`, it has a 60/min rate limiter, an in-memory
  OAuth token cache, and parameterized queries. Its posts list is a fixed `LIMIT 100` (not user-driven).
- `/social/footer-links` is intentionally public (feeds site footers) and only selects active rows.
- Social pages handle loading/error states (RedditManager 14 refs, PostsManager 11, Calendar 8).
- Reddit credentials come from env vars, not code.

## Proposed follow-up tasks (need approval before creating)
1. 🔵 Decide on `social_templates` orphaned table: build a templates feature or drop it — Chore · S
2. 🟢 Fix `/social/analytics` byPlatform to account for null-account posts (LEFT JOIN / Unassigned) — Enhancement · XS

(S1 is task #2308; R1–R4 are task #2309, whose scope now explicitly includes `reddit.js`.)
