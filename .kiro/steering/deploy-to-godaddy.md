---
inclusion: manual
---

# Deploying Denick to GoDaddy VPS

Use this whenever the user says something like "deploy", "push to GoDaddy",
"push to production", or "update the live site". Confirm with the user before
running these steps if they didn't explicitly ask to deploy.

## Environment

- **VPS**: `132.148.76.22`, cPanel account `tex7275` (denick.com's cPanel
  username does **not** match the domain name — this is a pre-existing
  account, not a naming mistake).
- **SSH shortcut**: `ssh denick-vps` (configured in local `~/.ssh/config`,
  reuses the same key as cardsparky: `~/.ssh/cardsparky_deploy`, no
  passphrase). Works from any local terminal on this Mac.
- **Node/pm2**: installed via nvm under this account specifically (each
  cPanel account is isolated — cardsparky's nvm/Node/pm2 install does not
  carry over). Node v20.20.2, pm2 v7.0.3. Load nvm before running node/pm2
  commands over SSH:
  ```bash
  export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  ```
- **Frontend document root**: `~/public_html/` on the VPS — static files only
  (the built `dist/` output goes here directly, not nested in a subfolder).
  `index.html` must sit at the root.
- **Backend app directory**: `~/denick-app/` on the VPS — **outside**
  `public_html`, never web-servable. Contains `server.js`, `routes/`,
  `src/services/`, `package.json`, `package-lock.json`, `node_modules/`, and
  `.env` (chmod 600, real production secrets).
- **Backend process manager**: `pm2`, process name `denick-api`, listens on
  port 3001 internally. No systemd/sudo startup registered (no sudo access
  on this account) — if the whole VPS reboots (rare), SSH in, load nvm, and
  run `pm2 resurrect` once.
- **Routing**: `~/public_html/.htaccess` proxies `/api/*` to
  `http://127.0.0.1:3001/api/*` via `mod_rewrite` + `[P,L]`, and falls back to
  `index.html` for any other unmatched path (SPA routing for React Router).
  Don't touch the cPanel-generated PHP handler block at the top of that file.

## Deploy: Frontend-only change

Anything under `src/` (React components, pages, styles) with no `server.js`
or `routes/`/`src/services/` changes.

```bash
cd /Users/endimac/denick
npx vite build --mode production
scp -r dist/* denick-vps:~/public_html/
```

Then verify the new hashed asset filenames are actually referenced and live:
```bash
curl -sk "https://denick.com/" | grep -o "index-[A-Za-z0-9_]*\.\(js\|css\)"
```
Optionally clean up old hashed asset files left behind in
`~/public_html/assets/` from the previous build (Vite renames on every build,
so stale ones just sit there unused — harmless but worth tidying):
```bash
ssh denick-vps "ls ~/public_html/assets/"
# then rm any filenames that don't match the new build's output
```

## Deploy: Backend-only change

Anything in `server.js`, `routes/*.js`, `src/services/*.js`.

```bash
cd /Users/endimac/denick
scp server.js denick-vps:~/denick-app/server.js
# if routes/ or src/services/ changed, upload those too, e.g.:
# scp routes/<changed-file>.js denick-vps:~/denick-app/routes/
# scp src/services/<changed-file>.js denick-vps:~/denick-app/src/services/
ssh denick-vps 'export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"; pm2 restart denick-api && sleep 2 && pm2 status'
```

If `package.json` dependencies changed, also run on the VPS after uploading
the new `package.json`/`package-lock.json`:
```bash
scp package.json package-lock.json denick-vps:~/denick-app/
ssh denick-vps 'export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"; cd ~/denick-app && npm install --omit=dev'
```

## Deploy: Both frontend and backend changed

Run the frontend steps, then the backend steps, in either order — they're
independent (frontend is static files, backend is a separate pm2 process).

## .env / secrets changes

`.env.production` locally mirrors `~/denick-app/.env` on the VPS. If you
update a secret locally (DB password, JWT secret, etc.), push it and restart:
```bash
scp .env.production denick-vps:~/denick-app/.env
ssh denick-vps 'chmod 600 ~/denick-app/.env; export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"; pm2 restart denick-api'
```
**Never** upload `.env` into `public_html` — it must only ever live in
`~/denick-app/.env`, outside the web-servable directory.

## Post-deploy verification (always do this)

1. Confirm pm2 is `online` with no crash-loop (`↺` restart count shouldn't
   jump unexpectedly):
   ```bash
   ssh denick-vps 'export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"; pm2 status'
   ```
2. Confirm the API responds with real data:
   ```bash
   curl -sk "https://denick.com/api/sites"
   ```
3. Confirm the root page loads:
   ```bash
   curl -sk -o /dev/null -w "%{http_code}\n" https://denick.com/
   ```
4. If anything looks wrong, check the pm2 error log before assuming it's a
   caching issue:
   ```bash
   ssh denick-vps 'export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"; pm2 logs denick-api --lines 30 --nostream'
   ```
   Note: pm2 log files are append-only across restarts — old stale errors
   from a previous failed deploy will still show at the top of the tail.
   Look at the *timestamp/order*, not just presence of an error line.

## Known gotchas (things that already bit us once)

- `server.js` imports from `./routes/*.js` and `./src/services/*.js` — those
  directories must exist on the VPS or the app will crash-loop with
  `ERR_MODULE_NOT_FOUND`. If a fresh file in either folder is added locally,
  it must be uploaded too.
- `zod` and `node-fetch` are used by `src/services/apiDataGov.js` but were
  originally missing from `package.json` (only present locally as phantom
  transitive deps in `node_modules`) — fixed by adding them as pinned direct
  dependencies. If a fresh `ERR_MODULE_NOT_FOUND` for a package (not a local
  file) shows up after deploy, check whether it's actually declared in
  `package.json` — don't assume it's just a missing upload.
- `pm2 restart` sometimes doesn't pick up a truly fresh filesystem state if
  files were uploaded *after* the process was already crash-looping — if
  restart doesn't fix a `MODULE_NOT_FOUND` error, use `pm2 delete
  denick-api` then `pm2 start server.js --name denick-api` instead of just
  `restart`.
- Never leave `.env`, `server.js`, `package.json`, or any source folder
  inside `~/public_html/` — only the built `dist/` output belongs there.
- Shell access for this account (`tex7275`) was disabled by default in WHM
  (Manage Shell Access) — if SSH ever starts rejecting the key again with no
  clear reason, check that first before assuming the key itself is broken.
