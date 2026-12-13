# Denick Admin Guide

How to operate the Denick admin portal: add and manage sites, control which
modules each site sees, handle login access, and troubleshoot the common
issues. Written for whoever runs the portal day to day.

## 1. Sites are the single source of truth

Every site lives as a row in the `sites` table (Auth database). A site row
carries its name, domain, theme color, icon, service/port info, and a
**`capabilities`** JSON column that decides which modules the site can use.
Nothing about a site is hardcoded in the app anymore — add or change a site in
one place and it propagates everywhere (navigation, icons, module visibility).

The active site is chosen in the **site switcher** (top-left). Almost every
page loads data for the active site.

## 2. Adding a new site (the wizard)

**Site Management → ✨ New Site Wizard.** Five steps:

1. **Basics** — name (required, must be unique), domain, description. A URL
   *slug* is derived from the name automatically (e.g. "Dark History America"
   → `darkhistoryamerica`); it must also be unique.
2. **Branding** — theme color, an emoji fallback, and an optional icon path.
   The path defaults to `/site-icons/<slug>.svg`.
3. **Services** — repo directory, database name/prefix, and the local /
   backend / frontend ports and start commands (used for reference and
   monitoring).
4. **Capabilities** — tick which modules the site can manage (see §3).
5. **Review** — confirm, then **Create Site**.

On creation the wizard:
- saves the chosen capabilities, so the site immediately appears in the
  matching nav groups;
- **auto-provisions social placeholders** — six standard platforms
  (Facebook, Instagram, Twitter, YouTube, TikTok, Reddit) are added as empty,
  inactive accounts so the Social manager lists them to fill in (they stay
  hidden from public footers until you activate them);
- refreshes the site list and switches you to the new site;
- shows a completion screen listing every module the site now appears in.

**Quick Add** (next to the wizard button) is a single-form shortcut for the
same thing, and is also what the Edit action uses.

> New sites intentionally start **empty** in Content, SEO, and Monitoring —
> those hold real content/research/data, so nothing dummy is seeded there.

## 3. Capabilities — how modules are gated

A site's `capabilities` is a map of module → on/off:

| Capability | Controls the nav group / module |
|------------|---------------------------------|
| `content`    | Content (announcements, tips, news, affiliates) |
| `social`     | Social Media (accounts, posts, calendar, analytics, Reddit) |
| `seo`        | SEO (research, audit) |
| `analytics`  | Analytics (content analytics) |
| `monitoring` | Monitoring (rank tracking, Search Console, user behavior) |
| `soccer`     | Soccer Beacon (leagues/teams/players) — **opt-in**, off by default |

New sites default to everything on **except `soccer`**. Overview, Project
Tracker, Terminal Operations, and Site Management always show regardless of
capabilities. To change a site's capabilities, edit the site (the wizard sets
them on create; the API accepts a `capabilities` object on create/update).

## 4. Icons

Icon resolution, in order: the site's **`icon_path`** → a bundled SVG at
**`/public/site-icons/<slug>.svg`** → the site's **emoji** → a generic globe.
If an image fails to load it falls back to the emoji (never a broken image).

To brand a site: drop an SVG named after its slug into
`public/site-icons/`, or set the `icon_path` in the site's Edit form.

## 5. Login & access (current model)

Each user (Site Management → Users) has **one** `site_id`, or **All Sites**
(no site set). All-Sites users are admins who see every site; single-site
users see only theirs.

> **Per-email multi-site grants** (giving one person access to a specific
> subset of sites) are planned but **not yet implemented** (tracker #2004).
> Until then, use a single site or All Sites. Prefer single-site accounts for
> people who shouldn't see everything, rather than granting All Sites.

## 6. Where each cross-site area lives

All of these are scoped by the active site:

- **Project Tracker** (Projects) — projects/tasks, optionally tied to a site.
- **Content** — announcements, tips, news, affiliates.
- **Social Media** — accounts, posts, calendar, analytics, Reddit.
- **SEO** — keyword research and audit.
- **Analytics** — content analytics.
- **Monitoring** — rank tracking, Search Console, user behavior.
- **Terminal Operations** and **Site Management** — portal-wide (all sites).

## 7. Verifying a new site is fully wired up

After adding a site, confirm it propagated into every module:

```bash
node scripts/verify-site-propagation.mjs <siteId>
```

It prints a checklist (registration, icon, capabilities, login access, and
each enabled module's backing tables + row counts) and exits non-zero if it
finds a gap. The wizard's completion screen is the in-UI version of this.

## 8. Troubleshooting

- **Logo is wrong / a broken image** — add `public/site-icons/<slug>.svg` or
  fix the site's `icon_path`. With neither, it correctly falls back to the
  emoji.
- **A module is missing from the nav** — its capability is off for the active
  site. Edit the site and enable it.
- **A monitoring page is empty** — usually just no data yet; the pages are
  authenticated and scoped to the active site. If *every* page 401s, you're
  not logged in.
- **A new site or a status change doesn't show** — the projects/sites APIs
  cache responses ~60s per user. Hard-refresh (Cmd+Shift+R) and wait a moment.
- **A completed project vanished from the list** — check the status filter;
  Completed projects may be hidden from the default Active view.

## 9. Deploying changes

See `.kiro/steering/deploy.md` (and `deploy-to-godaddy.md` for the denick VPS
specifics). In short: `./scripts/deploy.sh denick` builds, backs up, pushes,
restarts the API, and verifies.
