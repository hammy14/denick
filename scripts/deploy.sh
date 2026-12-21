#!/usr/bin/env bash
#
# deploy.sh — push a built site to its VPS and restart it.
#
# Two site shapes:
#   KIND=spa  (denick, cardsparky, cardvaultindex, darkhistoryamerica, casecipher) — static SPA + one Express API:
#     frontend -> rsync dist/ into ~/public_html/ (served by Apache)
#     backend  -> rsync server.js + routes/ + src/ into ~/<app>/
#     restart  -> pm2 restart <api>
#   KIND=next (soccerbeacon) — Next.js server + Express API (monorepo):
#     backend  -> rsync backend/ files into ~/soccerbeacon-app/, pm2 restart api
#     frontend -> rsync Next standalone bundle into ~/soccerbeacon-web/, pm2 restart web
#     docroot  -> write ~/public_html/.htaccess reverse-proxy (api+socket -> api,
#                 everything else -> web). Same-domain, no CORS.
#
# Hosts come from ~/.ssh/config aliases (denick-vps, cardsparky-vps,
# cardvaultindex-vps, soccerbeacon-vps); no secrets live in this script.
# darkhistoryamerica is co-hosted on denick-vps. Run it from the site's repo root.
#
# Usage:
#   ./scripts/deploy.sh <denick|cardsparky|cardvaultindex|darkhistoryamerica|casecipher|soccerbeacon> [options]
#
# Options:
#   --dry-run         Print every action, change nothing.
#   --skip-build      Reuse the existing build (don't run npm run build).
#   --frontend-only   Push frontend only (no backend files, no api restart).
#   --backend-only    Push backend + restart only (no frontend).
#   --install         Run `npm install --omit=dev` on the server before restart.
#   -y, --yes         Skip the confirmation prompt (for non-interactive use).
#   -h, --help        Show this help.
#
set -euo pipefail

# ── Pretty output ─────────────────────────────────────────────────────────────
if [ -t 1 ]; then
  RED=$'\033[0;31m'; GREEN=$'\033[0;32m'; YELLOW=$'\033[1;33m'; BLUE=$'\033[0;34m'; BOLD=$'\033[1m'; NC=$'\033[0m'
else
  RED=''; GREEN=''; YELLOW=''; BLUE=''; BOLD=''; NC=''
fi
step() { printf '\n%s▶ %s%s\n' "$BLUE$BOLD" "$1" "$NC"; }
info() { printf '  %s\n' "$1"; }
ok()   { printf '  %s✓ %s%s\n' "$GREEN" "$1" "$NC"; }
warn() { printf '  %s! %s%s\n' "$YELLOW" "$1" "$NC"; }
die()  { printf '%s✗ %s%s\n' "$RED" "$1" "$NC" >&2; exit 1; }

# Strip the noisy OpenSSH post-quantum client notice from push output.
strip_noise() { grep -vE "post-quantum|store now.*decrypt|openssh\.com/pq|may need to (upgrade|update)|This session" || true; }

SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=15)

# node/pm2 are installed per-account under nvm, and a non-interactive
# `ssh host "cmd"` does not source the login shell, so PATH won't include them.
NVM_LOAD='export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh";'

# ── Parse args ────────────────────────────────────────────────────────────────
SITE=""; DRY=false; SKIP_BUILD=false; FRONTEND_ONLY=false; BACKEND_ONLY=false; DO_INSTALL=false; ASSUME_YES=false
for a in "$@"; do
  case "$a" in
    denick|cardsparky|cardvaultindex|darkhistoryamerica|casecipher|soccerbeacon) SITE="$a" ;;
    --dry-run)       DRY=true ;;
    --skip-build)    SKIP_BUILD=true ;;
    --frontend-only) FRONTEND_ONLY=true ;;
    --backend-only)  BACKEND_ONLY=true ;;
    --install)       DO_INSTALL=true ;;
    -y|--yes)        ASSUME_YES=true ;;
    -h|--help)       awk 'NR==1{next} /^#/{sub(/^# ?/,"");print;next} {exit}' "$0"; exit 0 ;;
    *) die "Unknown argument: $a (try --help)" ;;
  esac
done
[ -n "$SITE" ] || die "Which site? Usage: ./scripts/deploy.sh <denick|cardsparky|cardvaultindex|darkhistoryamerica|casecipher|soccerbeacon> [options]"
$FRONTEND_ONLY && $BACKEND_ONLY && die "--frontend-only and --backend-only are mutually exclusive"

# ── Per-site configuration ────────────────────────────────────────────────────
# Dirs use ~ so the remote shell expands them.
# SERVER_ENTRY is the backend entry file (relative to APP_DIR) used for the
# preflight check and the pm2 fallback start; most SPA sites keep server.js.
SERVER_ENTRY="server.js"
case "$SITE" in
  denick)
    KIND=spa; ALIAS="denick-vps"; DOMAIN="denick.com"; PM2_NAME="denick-api"
    APP_DIR="~/denick-app"; PUBLIC_DIR="~/public_html"
    BACKEND_PATHS=(server.js package.json package-lock.json routes src/services)
    ;;
  cardsparky)
    KIND=spa; ALIAS="cardsparky-vps"; DOMAIN="cardsparky.com"; PM2_NAME="cardsparky-api"
    APP_DIR="~/cardsparky-app"; PUBLIC_DIR="~/public_html"
    BACKEND_PATHS=(server.js package.json package-lock.json routes src)
    ;;
  cardvaultindex)
    KIND=spa; ALIAS="cardvaultindex-vps"; DOMAIN="cardvaultindex.com"; PM2_NAME="cardvaultindex-api"
    APP_DIR="~/cardvaultindex-app"; PUBLIC_DIR="~/public_html"
    # ESM backend; all server code lives under src/ (no top-level routes/).
    BACKEND_PATHS=(server.js package.json package-lock.json src)
    ;;
  darkhistoryamerica)
    # Addon domain inside the denick account (user tex7275): its own pm2 process
    # and app dir, but NOT its own cPanel account. Served at darkhistoryamerica.com;
    # the docroot folder is still named darkhistory.denick.com (its legacy name).
    KIND=spa; ALIAS="denick-vps"; DOMAIN="darkhistoryamerica.com"; PM2_NAME="darkhistory-api"
    APP_DIR="~/darkhistory-app"; PUBLIC_DIR="~/public_html/darkhistory.denick.com"
    # ESM backend; routes/ at repo root (no src/ on the server).
    BACKEND_PATHS=(server.js package.json package-lock.json routes)
    ;;
  casecipher)
    KIND=spa; ALIAS="casecipher-vps"; DOMAIN="casecipher.com"; PM2_NAME="casecipher-api"
    APP_DIR="~/casecipher-app"; PUBLIC_DIR="~/public_html"
    # ESM backend; entry + all server code live under server/ (no root server.js).
    SERVER_ENTRY="server/index.js"
    BACKEND_PATHS=(server package.json package-lock.json)
    ;;
  soccerbeacon)
    KIND=next; ALIAS="soccerbeacon-vps"; DOMAIN="soccerbeacon.com"
    PM2_WEB="soccerbeacon-web"; PM2_API="soccerbeacon-api"; WEB_PORT=3005; API_PORT=5102
    APP_DIR="~/soccerbeacon-app"; WEB_DIR="~/soccerbeacon-web"; PUBLIC_DIR="~/public_html"
    BACKEND_SRC="backend"
    BACKEND_PATHS=(server.js package.json package-lock.json routes controllers services middleware config)
    ;;
esac

# ── Preflight ─────────────────────────────────────────────────────────────────
step "Preflight ($SITE → $DOMAIN, kind=$KIND)"
if [ "$KIND" = "spa" ]; then
  [ -f package.json ] && [ -f "$SERVER_ENTRY" ] || die "Run this from the $SITE repo root (package.json + $SERVER_ENTRY not found in $(pwd))."
else
  [ -f frontend/package.json ] && [ -f backend/server.js ] || die "Run this from the $SITE repo root (frontend/ + backend/ not found in $(pwd))."
fi
REPO_NAME="$(basename "$PWD")"
[ "$REPO_NAME" = "$SITE" ] || die "Repo mismatch: you're in '$REPO_NAME' but asked to deploy '$SITE'. cd into the $SITE repo first."
info "Repo root: $(pwd)"
if [ "$KIND" = "spa" ]; then
  info "Target:    $ALIAS  (pm2: $PM2_NAME, app: $APP_DIR, web: $PUBLIC_DIR)"
else
  info "Target:    $ALIAS  (pm2: $PM2_WEB + $PM2_API, app: $APP_DIR, web: $WEB_DIR, docroot: $PUBLIC_DIR)"
fi
$DRY && warn "DRY RUN — no build, no changes will be pushed."

step "Checking SSH connectivity"
if $DRY; then
  info "\$ ssh ${ALIAS} \"echo CONNECTED\""
else
  if ssh "${SSH_OPTS[@]}" "$ALIAS" "echo CONNECTED" 2>&1 | strip_noise | grep -q CONNECTED; then
    ok "$ALIAS reachable"
  else
    die "Cannot reach $ALIAS over SSH. Check ~/.ssh/config and your key/agent."
  fi
fi

# ── Build ─────────────────────────────────────────────────────────────────────
if ! $BACKEND_ONLY; then
  step "Build frontend"
  if $SKIP_BUILD; then
    warn "--skip-build: reusing existing build"
  elif $DRY; then
    info "\$ npm run build"
  else
    if [ "$KIND" = "next" ]; then
      # Force the prod same-domain API URL so a local .env.local can't bake
      # http://localhost into the production bundle.
      NEXT_PUBLIC_API_URL="https://$DOMAIN" npm run build
    else
      npm run build
    fi
  fi
  if [ "$KIND" = "spa" ]; then
    [ "$SKIP_BUILD" = true ] || $DRY || [ -f dist/index.html ] || die "Build produced no dist/index.html"
    ASSET="$( { grep -oE 'assets/index-[^"]+\.js' dist/index.html 2>/dev/null || true; } | head -1)"
    [ -n "${ASSET:-}" ] && info "Built asset: $ASSET" || $DRY || warn "Could not read asset hash from dist/index.html"
  else
    [ "$SKIP_BUILD" = true ] || $DRY || [ -d frontend/.next/standalone ] || die "No frontend/.next/standalone — is output:'standalone' set in next.config.js?"
    $DRY || info "Next standalone bundle ready"
  fi
fi

# ── Confirm (production is hard to reverse) ────────────────────────────────────
if ! $DRY && ! $ASSUME_YES; then
  step "Confirm"
  printf '  About to deploy to %s%s%s. Type the site name to proceed: ' "$BOLD" "$DOMAIN" "$NC"
  read -r reply
  [ "$reply" = "$SITE" ] || die "Confirmation did not match ('$reply' != '$SITE'). Aborted."
fi

# ════════════════════════════════════════════════════════════════════════════════
# KIND=next (soccerbeacon): backend + Next standalone + docroot .htaccess, two pm2s
# ════════════════════════════════════════════════════════════════════════════════
if [ "$KIND" = "next" ]; then
  # Pass the remote command straight to ssh (no eval) so $NVM_DIR etc. expand on
  # the server, not locally (which would trip `set -u`).
  run() { if $DRY; then info "\$ ssh $ALIAS \"$1\""; else ssh "${SSH_OPTS[@]}" "$ALIAS" "$1" 2>&1 | strip_noise | sed 's/^/  /'; fi; }

  if ! $FRONTEND_ONLY; then
    step "Push backend  (backend/ → $APP_DIR)"
    for p in "${BACKEND_PATHS[@]}"; do
      sp="$BACKEND_SRC/$p"
      if [ ! -e "$sp" ]; then warn "skip $p (not present)"; continue; fi
      if [ -d "$sp" ]; then src="$sp/"; dest="$ALIAS:$APP_DIR/$p/"; else src="$sp"; dest="$ALIAS:$APP_DIR/$p"; fi
      if $DRY; then info "\$ rsync -az --exclude=.DS_Store -e 'ssh ${SSH_OPTS[*]}' $src $dest"
      else rsync -az --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" "$src" "$dest" 2>&1 | strip_noise || die "Backend rsync failed for $p"; ok "$p"; fi
    done
    if $DO_INSTALL; then
      step "Install backend dependencies"
      run "$NVM_LOAD cd $APP_DIR && npm install --omit=dev 2>&1 | tail -3"
    fi
    step "Restart API  (pm2: $PM2_API, port $API_PORT)"
    run "$NVM_LOAD cd $APP_DIR && (pm2 restart $PM2_API --update-env || pm2 start server.js --name $PM2_API --update-env) && pm2 save >/dev/null && echo restarted-$PM2_API"
  fi

  if ! $BACKEND_ONLY; then
    TS="$(date +%Y%m%d-%H%M%S)"
    step "Backup docroot .htaccess + push Next bundle (→ $WEB_DIR)"
    run "cd $PUBLIC_DIR && cp -f .htaccess ~/htaccess-backup-$TS.txt 2>/dev/null; mkdir -p $WEB_DIR/.next $WEB_DIR/public; echo prepped"
    # Next standalone layout: server + traced node_modules in .next/standalone,
    # static assets in .next/static, and public/ served as-is.
    if $DRY; then
      info "\$ rsync -az .../frontend/.next/standalone/ $ALIAS:$WEB_DIR/"
      info "\$ rsync -az .../frontend/.next/static/   $ALIAS:$WEB_DIR/.next/static/"
      info "\$ rsync -az .../frontend/public/         $ALIAS:$WEB_DIR/public/"
    else
      rsync -az --delete --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" frontend/.next/standalone/ "$ALIAS:$WEB_DIR/" 2>&1 | strip_noise || die "standalone rsync failed"
      rsync -az --delete --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" frontend/.next/static/ "$ALIAS:$WEB_DIR/.next/static/" 2>&1 | strip_noise || die "static rsync failed"
      [ -d frontend/public ] && rsync -az --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" frontend/public/ "$ALIAS:$WEB_DIR/public/" 2>&1 | strip_noise
      ok "Next bundle pushed"
    fi

    step "Install docroot .htaccess (reverse proxy)"
    if $DRY; then info "\$ rsync deploy/soccerbeacon.htaccess $ALIAS:$PUBLIC_DIR/.htaccess"
    else rsync -az -e "ssh ${SSH_OPTS[*]}" deploy/soccerbeacon.htaccess "$ALIAS:$PUBLIC_DIR/.htaccess" 2>&1 | strip_noise || die "htaccess push failed"; ok ".htaccess installed"; fi

    step "Restart web  (pm2: $PM2_WEB, port $WEB_PORT)"
    run "$NVM_LOAD cd $WEB_DIR && (PORT=$WEB_PORT pm2 restart $PM2_WEB --update-env || PORT=$WEB_PORT pm2 start server.js --name $PM2_WEB --update-env) && pm2 save >/dev/null && echo restarted-$PM2_WEB"
  fi

  step "Verify (server localhost, then public)"
  if $DRY; then
    info "\$ ssh $ALIAS \"curl -s -o /dev/null -w '%{http_code}' localhost:$API_PORT/api/health\""
    info "\$ ssh $ALIAS \"curl -s -o /dev/null -w '%{http_code}' localhost:$WEB_PORT/\""
    info "\$ curl -s -o /dev/null -w '%{http_code}' https://$DOMAIN/"
  else
    LH="$(ssh "${SSH_OPTS[@]}" "$ALIAS" "a=\$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 localhost:$API_PORT/api/health); w=\$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 localhost:$WEB_PORT/); echo api=\$a web=\$w" 2>&1 | strip_noise | tr -d '\r')"
    info "server: $LH"
    case "$LH" in *api=200*) ok "backend healthy on :$API_PORT" ;; *) warn "backend not 200 on :$API_PORT (ssh $ALIAS; pm2 logs $PM2_API)" ;; esac
    case "$LH" in *web=200*) ok "web healthy on :$WEB_PORT" ;; *) warn "web not 200 on :$WEB_PORT (ssh $ALIAS; pm2 logs $PM2_WEB)" ;; esac
    PUB="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://$DOMAIN/?cb=$RANDOM" 2>/dev/null || true)"; PUB="${PUB:-000}"
    [ "$PUB" = "200" ] && ok "public https://$DOMAIN: 200" || warn "public https://$DOMAIN returned $PUB (expected until DNS A record points to the VPS)"
  fi

  step "Done"
  $DRY && info "Dry run complete — nothing was changed." || ok "$SITE deployed (web+api on $ALIAS)"
  exit 0
fi

# ════════════════════════════════════════════════════════════════════════════════
# KIND=spa (denick, cardsparky, cardvaultindex, darkhistoryamerica, casecipher):
# static SPA + one Express API — shared flow (SERVER_ENTRY varies per site)
# ════════════════════════════════════════════════════════════════════════════════
if ! $BACKEND_ONLY; then
  TS="$(date +%Y%m%d-%H%M%S)"
  step "Backup live SPA on server"
  BACKUP_CMD="cd $PUBLIC_DIR && tar czf ~/public_html-spa-backup-$TS.tgz index.html assets 2>/dev/null && echo backed-up-$TS"
  if $DRY; then info "\$ ssh $ALIAS \"$BACKUP_CMD\""; else
    ssh "${SSH_OPTS[@]}" "$ALIAS" "$BACKUP_CMD" 2>&1 | strip_noise | sed 's/^/  /' || warn "Backup step reported an issue (continuing)"
    ok "Backup written to ~/public_html-spa-backup-$TS.tgz"
  fi

  step "Push frontend  (dist/ → $PUBLIC_DIR)"
  if $DRY; then
    info "\$ rsync -az --exclude=.DS_Store -e 'ssh ${SSH_OPTS[*]}' dist/ $ALIAS:$PUBLIC_DIR/"
  else
    rsync -az --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" dist/ "$ALIAS:$PUBLIC_DIR/" 2>&1 | strip_noise || die "Frontend rsync failed"
    ok "dist/ pushed"
  fi
fi

if ! $FRONTEND_ONLY; then
  step "Push backend  (→ $APP_DIR)"
  for p in "${BACKEND_PATHS[@]}"; do
    if [ ! -e "$p" ]; then warn "skip $p (not present)"; continue; fi
    if [ -d "$p" ]; then src="$p/"; dest="$ALIAS:$APP_DIR/$p/"; else src="$p"; dest="$ALIAS:$APP_DIR/$p"; fi
    if $DRY; then
      info "\$ rsync -az --exclude=.DS_Store -e 'ssh ${SSH_OPTS[*]}' $src $dest"
    else
      rsync -az --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" "$src" "$dest" 2>&1 | strip_noise || die "Backend rsync failed for $p"
      ok "$p"
    fi
  done

  if $DO_INSTALL; then
    step "Install server dependencies"
    INSTALL_CMD="$NVM_LOAD cd $APP_DIR && npm install --omit=dev 2>&1 | tail -3"
    if $DRY; then info "\$ ssh $ALIAS \"$INSTALL_CMD\""; else
      ssh "${SSH_OPTS[@]}" "$ALIAS" "$INSTALL_CMD" 2>&1 | strip_noise | sed 's/^/  /'
    fi
  fi

  step "Restart API  (pm2: $PM2_NAME)"
  RESTART_CMD="$NVM_LOAD cd $APP_DIR && (pm2 restart $PM2_NAME --update-env || pm2 start $SERVER_ENTRY --name $PM2_NAME --update-env) && pm2 save >/dev/null && echo restarted-$PM2_NAME"
  if $DRY; then info "\$ ssh $ALIAS \"$RESTART_CMD\""; else
    ssh "${SSH_OPTS[@]}" "$ALIAS" "$RESTART_CMD" 2>&1 | strip_noise | sed 's/^/  /' || die "pm2 restart failed"
    ok "$PM2_NAME restarted"
  fi
fi

step "Verify https://$DOMAIN"
if $DRY; then
  info "\$ curl -s -o /dev/null -w '%{http_code}' https://$DOMAIN/"
  ${ASSET:+info "\$ curl -s -o /dev/null -w '%{http_code}' https://$DOMAIN/$ASSET"}
else
  ROOT_CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/?cb=$RANDOM" || echo 000)"
  [ "$ROOT_CODE" = "200" ] && ok "site root: 200" || warn "site root returned $ROOT_CODE"
  API_CODE=000
  for i in $(seq 1 10); do
    API_CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/api/health?cb=$RANDOM" || echo 000)"
    [ "$API_CODE" = "200" ] && break
    [ "$i" -eq 1 ] && info "waiting for API to come up…"
    sleep 3
  done
  [ "$API_CODE" = "200" ] && ok "/api/health: 200" || warn "/api/health returned $API_CODE after ~30s (check: ssh $ALIAS, then pm2 logs $PM2_NAME)"
  if [ -n "${ASSET:-}" ] && ! $BACKEND_ONLY; then
    A_CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/$ASSET" || echo 000)"
    [ "$A_CODE" = "200" ] && ok "new asset reachable: $ASSET" || warn "new asset $ASSET returned $A_CODE"
    LIVE_ASSET="$(curl -s "https://$DOMAIN/?cb=$RANDOM" | grep -oE 'assets/index-[^"]+\.js' | head -1 || true)"
    [ "$LIVE_ASSET" = "$ASSET" ] && ok "live HTML references the new build" || warn "live HTML references ${LIVE_ASSET:-none} (expected $ASSET)"
  fi
fi

step "Done"
$DRY && info "Dry run complete — nothing was changed." || ok "$SITE deployed to https://$DOMAIN"
