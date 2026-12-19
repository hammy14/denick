#!/usr/bin/env node
// Creates two linked projects:
//   B) Denick Content Hub - CardSparky News & Affiliate  (Site: Denick / id 3)  -- built first
//   A) CardSparky Home Tab Enhancements                  (Site: CardSparky / id 1)
// API-based (validation + activity log + shirt-size recalc happen server-side).
// est_hours = human estimate; actual_hours intentionally omitted (work-tasks flow fills it).
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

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

const base = { assignee: 'Eric', model: 'Auto', status: 'Backlog' }

// ───────────────────────────── PROJECT B (Denick) ─────────────────────────────
const PROJECT_B = {
  name: 'Denick Content Hub - CardSparky News & Affiliate 11302026',
  description: 'Admin/management side of the CardSparky Home revamp, built in the central Denick content hub (tex7275_Content, site-scoped). Adds a public read API so the sites can consume content, a hybrid manufacturer-news manager (RSS review queue + manual publish), and an affiliate manager with image support that absorbs CardSparky legacy affiliate_cards. Paired with the CardSparky Home Tab Enhancements project (Site 1); build this project first.',
  status: 'Active',
  site_id: 3
}

const TASKS_B = [
  { phase: 1, type: 'Enhancement', priority: 'High', shirt_size: 'S', est_hours: 3,
    title: 'Public read-only content endpoint (site-scoped, active-only)',
    description: 'All Denick content endpoints are auth-gated, so the sites cannot read announcements/tips/news. Add a public, read-only endpoint returning only active, non-deleted, in-window content for a given site, consumable cross-origin by CardSparky.',
    plan: '1. Add GET /api/content/public/:siteId in contentManagement route (no auth).\n2. Return announcements + tips filtered to active status, deleted_at IS NULL, and within start/end dates.\n3. Shape response to only public-safe fields (no created_by, audit, soft-delete internals).\n4. Add 60s cache headers and set permissive CORS for the known site domains.\n5. Keep news/affiliate out for now (added in their own tasks).\n6. Test with curl for site 1 returns published items only.' },

  { phase: 2, type: 'Enhancement', priority: 'High', shirt_size: 'L', est_hours: 12,
    title: 'Manufacturer News content type + CRUD + NewsManager admin UI',
    description: 'Add news as a third site-scoped content type in tex7275_Content, with admin CRUD and a NewsManager page consistent with AnnouncementsManager/TipsManager. Scoped per site; used for CardSparky (site 1).',
    plan: '1. Create news table in tex7275_Content (site_id, title, summary, url, source, image_url, published_at, status, created_by, timestamps, deleted_at) via CREATE TABLE IF NOT EXISTS.\n2. Add CRUD routes to contentManagement (requireAuth read, requireEditor write) mirroring announcements.\n3. Add contentManagementApi.newsApi service methods in the frontend.\n4. Build src/pages/content/NewsManager.jsx driven by useSite(), with list/search/filter + create/edit form.\n5. Register route + nav entry under the content section.\n6. Validate syntax + frontend and verify CRUD against the active site.' },

  { phase: 2, type: 'Enhancement', priority: 'High', shirt_size: 'L', est_hours: 14,
    title: 'RSS auto-fetch into review queue + approve/publish workflow',
    description: 'Hybrid news pipeline: pull headlines from top manufacturers (Topps, Panini, Upper Deck, Bowman, Leaf, and others) into a pending review queue; admin approves/edits/publishes from NewsManager. Keeps you in control while automating discovery.',
    plan: '1. Add a manufacturer_feeds config/table (name, rss_url, enabled) seeded with Topps, Panini, Upper Deck, Bowman, Leaf, etc.\n2. Write a fetch job that parses each RSS feed and inserts new items as status=pending (dedupe by url).\n3. Expose the job via an admin-triggered endpoint and an optional scheduled run.\n4. Add a Review Queue view in NewsManager: approve (publish), edit, or dismiss pending items.\n5. On approve, set status=published and published_at.\n6. Validate, then run one real fetch cycle and confirm items land in the queue.' },

  { phase: 2, type: 'Enhancement', priority: 'Medium', shirt_size: 'XS', est_hours: 1,
    title: 'Expose published news via the public read API',
    description: 'Extend the public content endpoint so CardSparky Home can read published, site-scoped news items.',
    plan: '1. Add published news to GET /api/content/public/:siteId (or a /news sub-path).\n2. Return only status=published, non-deleted items, newest first, with a sane limit.\n3. Include public-safe fields: title, summary, url, source, image_url, published_at.\n4. Keep the 60s cache + CORS behavior consistent.\n5. Test the endpoint returns CardSparky news only.' },

  { phase: 3, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Affiliate content type (+ image_url) and migrate CardSparky affiliate_cards in',
    description: 'Make affiliate cards a site-scoped content type in tex7275_Content with an image_url column, and migrate the existing CardSparky affiliate_cards rows into it so Denick becomes the single source of truth.',
    plan: '1. Create affiliate_cards table in tex7275_Content (site_id, icon, image_url, title, description, cta, href, tag, sort_order, is_active, timestamps, deleted_at).\n2. Write a one-time migration reading CardSparky Auth.affiliate_cards and inserting them as site_id=1.\n3. Verify row counts match and hrefs/titles are intact.\n4. Keep the migration idempotent (skip duplicates by href+title).\n5. Document the rollback (truncate migrated rows) in the script header.\n6. Confirm data queryable by site in tex7275_Content.' },

  { phase: 3, type: 'Enhancement', priority: 'High', shirt_size: 'L', est_hours: 12,
    title: 'Affiliate Manager admin UI (link, image, CTA, tag, sort, per-site)',
    description: 'Admin page to add/edit/remove affiliate cards per site, including image, CTA text, tag, destination URL, and sort order. This is how you add affiliate links and pictures going forward.',
    plan: '1. Add affiliateApi service methods (getAll by site, create, update, delete, reorder).\n2. Build src/pages/content/AffiliateManager.jsx driven by useSite().\n3. Form fields: title, href, image, icon fallback, cta, tag, sort_order, is_active, with validation on title+href.\n4. List view with inline edit, drag or numeric sort, and delete with confirm.\n5. Register route + nav entry under content.\n6. Validate and verify CRUD against site 1.' },

  { phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 6,
    title: 'Image upload/hosting for affiliate pictures',
    description: 'Support real product/brand pictures: let the admin paste an image URL or upload a file that is stored and served. Paste-URL works day one; upload is the richer option.',
    plan: '1. Add an upload endpoint that accepts an image, validates type/size, and stores it (local static dir or configured bucket).\n2. Return the public URL and set it as affiliate image_url.\n3. In AffiliateManager, support both paste-URL and file upload with a preview.\n4. Constrain dimensions/size and sanitize filenames.\n5. Serve uploaded images with correct cache headers.\n6. Test both paths render in the manager preview.' },

  { phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'XS', est_hours: 1,
    title: 'Expose affiliate cards via the public read API',
    description: 'Let CardSparky Home read active, site-scoped affiliate cards (with images) from the public content endpoint.',
    plan: '1. Add affiliate cards to GET /api/content/public/:siteId (or /affiliate sub-path).\n2. Return only is_active, non-deleted rows ordered by sort_order.\n3. Include public-safe fields: icon, image_url, title, description, cta, href, tag.\n4. Keep cache + CORS consistent.\n5. Test endpoint returns CardSparky affiliate cards only.' },
]

// ───────────────────────────── PROJECT A (CardSparky) ─────────────────────────
const TASKS_A = [
  { phase: 1, type: 'Bug', priority: 'Medium', shirt_size: 'XS', est_hours: 1.5,
    title: 'Fix StatsSection array mutation and fetch race/cleanup',
    description: 'HomePage StatsSection mutates the fetched rows with .sort() and has no cleanup/abort when owner changes, risking stale state on fast switches. Fix both.',
    plan: '1. Copy rows before sorting (use [...rows].sort) when deriving topSport.\n2. Add an AbortController to the summary fetch and abort on owner change/unmount.\n3. Guard setState so a stale response cannot overwrite a newer one.\n4. Keep loading-skeleton behavior intact.\n5. Verify no console warnings and correct top-sport on rapid owner switches.' },

  { phase: 1, type: 'Change Request', priority: 'High', shirt_size: 'S', est_hours: 3,
    title: 'Retire/lock legacy unauthenticated affiliate CRUD endpoints',
    description: 'CardSparky POST/PUT/DELETE /api/affiliate/cards are unauthenticated (href injection / revenue hijack). Once Denick is the source of truth, retire or admin-lock them. Depends on Denick migration being complete.',
    plan: '1. Confirm Denick affiliate migration is done and serving data.\n2. Remove the write endpoints (or gate them behind the existing admin auth guard) in server.js.\n3. Point the read path at the Denick public affiliate API (see Phase 2 task).\n4. Leave a short-lived read fallback to the local table if Denick is unreachable.\n5. Syntax-check, build, deploy, and verify write endpoints now reject or are gone.' },

  { phase: 1, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Wire Home announcements + tips to Denick public API (replace localStorage)',
    description: 'Home reads cs_announcements/cs_tips from localStorage, which nothing populates, so the sections are always empty. Consume the Denick public content endpoint for site 1 instead. Depends on Denick public read endpoint.',
    plan: '1. Add a config value for the Denick content API base URL.\n2. Create a hook (useSiteContent) that fetches announcements + tips for site 1.\n3. Replace localStorage reads in AnnouncementsSection and RotatingTip with the hook data.\n4. Keep graceful empty/loading/error states; keep rotation behavior for tips.\n5. Remove the dead localStorage keys/paths.\n6. Build, deploy, and verify live content renders from Denick.' },

  { phase: 2, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Manufacturer News section on Home',
    description: 'New Home section showing published manufacturer news from the Denick public news API. Depends on Denick news + public API tasks.',
    plan: '1. Add a useManufacturerNews hook consuming the Denick public news endpoint for site 1.\n2. Build a News section component (card list with source, image, headline, date, outbound link).\n3. Add rel="noopener noreferrer" on outbound links and lazy-load images.\n4. Add the section to HomePage and to ROLE_HOME_SECTIONS for the right roles.\n5. Handle empty/loading/error states.\n6. Build, deploy, verify live.' },

  { phase: 2, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 7,
    title: 'Affiliate Shop & Grade: images + show to signed-in users',
    description: 'Switch FeaturedAffiliateSection to the Denick public affiliate API, render real images (fallback to emoji icon), and show the section to signed-in users too (currently guest-only). Depends on Denick affiliate + public API tasks.',
    plan: '1. Repoint useAffiliateCards (or a new hook) at the Denick public affiliate endpoint for site 1.\n2. Render image_url when present, fall back to the emoji icon.\n3. Keep rel="noopener noreferrer sponsored" and the Affiliate-links disclosure.\n4. Add featuredaffiliate to the user and admin entries in ROLE_HOME_SECTIONS.\n5. Verify layout for both image and icon cards.\n6. Build, deploy, verify live for guest and signed-in.' },

  { phase: 2, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 7,
    title: 'Market Movers public aggregate endpoint (anonymized)',
    description: 'Add a public, cached endpoint exposing aggregate trending data (most-added sets, biggest price movers) with no individual collection data, so the Home widget can show it to everyone including guests.',
    plan: '1. Design aggregate queries (counts/averages across users) with no per-owner identifiers.\n2. Add GET /api/public/movers in CardSparky server.js (no auth).\n3. Cache results (reuse the 60s cache middleware) to limit DB load.\n4. Return top gainers/losers and most-added sets with safe fields only.\n5. Confirm no personal/collection data leaks in the response.\n6. Deploy and verify endpoint returns 200 with aggregate data.' },

  { phase: 2, type: 'Enhancement', priority: 'High', shirt_size: 'M', est_hours: 6,
    title: 'Market Movers / Trending widget on Home',
    description: 'Home widget rendering the public movers endpoint: trending sets and biggest price movers, visible to guests and members. Depends on the movers endpoint task.',
    plan: '1. Add a useMarketMovers hook consuming /api/public/movers.\n2. Build a compact widget (gainers/losers + most-added) with sparkline or arrows (ASCII-safe labels).\n3. Add it to HomePage and ROLE_HOME_SECTIONS for all roles incl. guest.\n4. Handle empty/loading/error states and cache on the client briefly.\n5. Build, deploy, verify live.' },

  { phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 7,
    title: 'Community activity widget (aggregate, public)',
    description: 'Signs-of-life widget: popular sets, cards added this week, trending players, as aggregate counts only (privacy-safe). Drives return visits.',
    plan: '1. Add aggregate queries for community activity (counts only, no personal data).\n2. Expose via the public endpoint (extend /api/public/movers or a new /api/public/community).\n3. Cache results server-side.\n4. Build the Home widget and add to ROLE_HOME_SECTIONS.\n5. Verify no PII is exposed.\n6. Deploy and verify live.' },

  { phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 7,
    title: 'New Releases / Release Calendar section',
    description: 'Home section showing upcoming and recent set releases so collectors have a reason to check back. Source from existing set data and/or manufacturer news.',
    plan: '1. Identify a release-date source in existing set data (or derive from news items).\n2. Add an endpoint or reuse news with a release flag.\n3. Build a calendar/list section (upcoming + just-released).\n4. Add to HomePage + ROLE_HOME_SECTIONS.\n5. Handle empty/loading states.\n6. Build, deploy, verify live.' },

  { phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'S', est_hours: 4,
    title: 'Newsletter / email capture block',
    description: 'Home block to capture emails for a collecting newsletter, growing the return audience.',
    plan: '1. Add an email_subscribers table (email, source, created_at) with unique email.\n2. Add POST /api/newsletter/subscribe with validation + dedupe.\n3. Build a Home capture block with inline success/error.\n4. Basic spam guard (honeypot + rate limit).\n5. Add to ROLE_HOME_SECTIONS.\n6. Deploy and verify a test subscribe persists.' },

  { phase: 3, type: 'Enhancement', priority: 'Medium', shirt_size: 'M', est_hours: 6,
    title: 'Continue where you left off + server-backed recents',
    description: 'Recently-viewed is localStorage-only (per-browser). Persist recents server-side per user and add a Continue section so members resume quickly.',
    plan: '1. Add a recent_views table (user_id, item_type, item_key, viewed_at) with upsert.\n2. Add endpoints to record a view and fetch recents for the current user.\n3. Record views where users open sports/sets.\n4. Build a Continue section reading server recents (fallback to localStorage for guests).\n5. Add to ROLE_HOME_SECTIONS for members.\n6. Deploy and verify across devices for one user.' },

  { phase: 4, type: 'Enhancement', priority: 'Low', shirt_size: 'S', est_hours: 3,
    title: 'Home hero + social-proof refresh',
    description: 'Refresh the banner/hero with a clearer value prop and light social proof (e.g., total sets tracked) to improve first-visit conversion.',
    plan: '1. Revise hero copy and CTA hierarchy.\n2. Add a small social-proof stat line fed by a public aggregate.\n3. Ensure responsive layout on mobile.\n4. Keep brand styling and CSS variables.\n5. Build, deploy, verify live.' },

  { phase: 4, type: 'Enhancement', priority: 'Medium', shirt_size: 'S', est_hours: 4,
    title: 'SEO meta + Open Graph / social share for Home',
    description: 'Add proper title/description meta and Open Graph/Twitter tags so the Home page previews well when shared and ranks better.',
    plan: '1. Add meta title/description for the Home route.\n2. Add Open Graph + Twitter card tags with a share image.\n3. Ensure tags render for crawlers (SSR/prerender or static injection as applicable).\n4. Validate with a sharing debugger.\n5. Build, deploy, verify tags in page source.' },

  { phase: 4, type: 'Enhancement', priority: 'Low', shirt_size: 'S', est_hours: 3,
    title: 'Lazy-load Home sections + consolidate localStorage reads',
    description: 'Defer below-the-fold sections and centralize repeated localStorage reads to cut initial render cost.',
    plan: '1. Lazy-load heavy/below-the-fold sections (news, movers, community) with suspense/placeholders.\n2. Consolidate repeated localStorage reads into one prefs hook.\n3. Memoize derived data to avoid recompute on each render.\n4. Verify no layout shift and faster first paint.\n5. Build, deploy, verify live.' },
]

async function createProject(project, tasks) {
  const { id } = await api('/pt/projects', project)
  console.log(`\nCreated project ${id}: ${project.name}`)
  let n = 0
  for (const t of tasks) {
    await api('/pt/tasks', { ...base, ...t, project_id: id })
    n++
    console.log(`  + [P${t.phase}] ${t.title}`)
  }
  console.log(`Done - project ${id} created with ${n} tasks`)
  return id
}

async function main() {
  try {
    const bId = await createProject(PROJECT_B, TASKS_B)

    const PROJECT_A = {
      name: 'CardSparky Home Tab Enhancements 11302026',
      description: `Revamp the CardSparky Home tab into a destination page: fix the StatsSection bug, retire the unauthenticated affiliate endpoints, and consume Denick-managed content (announcements, tips, manufacturer news, affiliate cards with images) plus new public Market Movers and Community widgets, New Releases, newsletter capture, server-backed recents, and SEO/perf polish. Depends on the Denick Content Hub project (#${bId}, Site 3) for the public read API and admin managers; build that first.`,
      status: 'Active',
      site_id: 1
    }

    const aId = await createProject(PROJECT_A, TASKS_A)

    console.log(`\nAll done. Denick project #${bId} (${TASKS_B.length} tasks) + CardSparky project #${aId} (${TASKS_A.length} tasks).`)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

main()
