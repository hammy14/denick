---
inclusion: manual
---

# Deploy playbook (all sites)

Use this when the user says "deploy", "push to production", "push to
GoDaddy", "update the live site", or names a site to deploy. This is the
multi-site orchestration layer on top of `scripts/deploy.sh`. For the
denick VPS's low-level specifics and hard-won gotchas, also read
`deploy-to-godaddy.md`.

## Golden rules

1. **Never deploy without an explicit go-ahead.** Production is hard to
   reverse. If the user hasn't clearly asked to deploy, ask first.
2. **Confirm the target out loud** (which site, which domain) before pushing.
3. **Dry-run first for any site you haven't deployed before**, or after
   changing the script: `./scripts/deploy.sh <site> --dry-run`.
4. **Build is non-negotiable and lint is not a gate.** The script runs
   `npm run build`; never substitute `npm start`/`start-safe.sh` (they gate on
   `npm run lint`, which fails on pre-existing errors).
5. **Secrets stay put.** Don't push `.env` unless asked, and never into a
   web-servable docroot.
6. **Shared database.** All sites share one GoDaddy MySQL, and a restart
   re-runs the `ensure*` migrations against it. Treat schema changes as
   production changes even when "just testing".

## How to deploy

Run from the site's own repo root (the script refuses a repo/site mismatch):

```bash
cd ~/<site> && ./scripts/deploy.sh <site>
```

Common flags: `--dry-run`, `--skip-build`, `--frontend-only`,
`--backend-only`, `--install` (when `package.json`/lockfile changed),
`-y` (skip the confirm prompt — only for unattended use).

The script does: preflight (repo match + SSH reachable) → build → confirm →
back up the live SPA → rsync frontend to the docroot → rsync backend to the
app dir → `pm2 restart` (with nvm loaded) → verify (`/`, `/api/health`, new
asset reachable, live HTML references the new build).

After deploying, sanity-check in the browser or with `curl` and report the
verify output. If pm2 shows a crash loop or `ERR_MODULE_NOT_FOUND`, see the
gotchas in `deploy-to-godaddy.md` (most often a new `routes/` or
`src/services/` file that wasn't uploaded, or a dep missing from
`package.json`).

## Site registry

Only sites marked ✅ are wired into `scripts/deploy.sh`. Keep this table and
the script's `case "$SITE"` block in sync.

| Site | Repo | SSH alias | Domain | App dir | pm2 | Docroot | Status |
|------|------|-----------|--------|---------|-----|---------|--------|
| denick | `~/denick` | `denick-vps` | denick.com | `~/denick-app` | `denick-api` | `~/public_html` | ✅ configured |
| cardsparky | `~/cardsparky` | `cardsparky-vps` | cardsparky.com | `~/cardsparky-app` | `cardsparky-api` | `~/public_html` | ✅ configured |
| cardvaultindex | `~/cardvaultindex` | _none yet_ | cardvaultindex.com | _tbd_ | _tbd_ | _tbd_ | ⏳ pending — has root `server.js` (easy) |
| darkhistoryamerica | `~/darkhistoryamerica` | _none yet_ | darkhistoryamerica.com | _tbd_ | _tbd_ | _tbd_ | ⏳ pending — has root `server.js` (easy) |
| casecipher | `~/casecipher` | _none yet_ | casecipher.com | _tbd_ | _tbd_ | _tbd_ | ⏳ pending — no root `server.js`, needs backend-path override |
| soccerbeacon | `~/soccerbeacon` | _none yet_ | soccerbeacon.com | _tbd_ | _tbd_ | _tbd_ | ⏳ pending — split `frontend/`+`backend/`, needs build/path overrides |

Context: the pending four appear **co-hosted on the `cardsparky-vps` box**
(a history probe checked their nginx docroots from there), so the mechanism
is almost certainly the same — different docroots, app dirs, and pm2 names.

## Adding a new domain

Do these in order, then flip the registry row to ✅:

1. **SSH alias.** Ensure `~/.ssh/config` has a `Host <site>-vps` entry (or
   decide it reuses `cardsparky-vps`). Verify: `ssh <alias> "echo ok"`.
2. **Discover server paths (read-only).** On the box, find the domain's
   docroot, its app dir, and pm2 name — don't guess:
   ```bash
   ssh <alias> 'export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"; pm2 list; ls -d ~/*app* ~/public_html* 2>/dev/null'
   ```
3. **Add a `case` entry** in `scripts/deploy.sh` with `ALIAS`, `DOMAIN`,
   `PM2_NAME`, `APP_DIR`, `PUBLIC_DIR`, and `BACKEND_PATHS`. For a split repo
   (e.g. soccerbeacon) also adjust where the build runs and where `dist/`
   lives — the script currently assumes build-at-root and root `dist/`.
4. **Dry-run:** `cd ~/<site> && ./scripts/deploy.sh <site> --dry-run` and read
   every path carefully.
5. **First real deploy** with the user watching; confirm the verify checks pass.
6. **Update the registry table above** (alias, app dir, pm2, docroot, status).

Keep the script as a single parameterized file with one `case` block per
site. At this scale, don't turn it into a config-file framework.
