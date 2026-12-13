#!/usr/bin/env bash
#
# deploy.sh — push a built site to its VPS and restart the API.
#
# Mechanism (matches the manual flow in shell history):
#   frontend  -> rsync dist/   into ~/public_html/   (served by Apache)
#   backend   -> rsync server.js + routes/ + src/services/ into ~/<app>/
#   restart   -> ssh <alias> "pm2 restart <api> --update-env && pm2 save"
#
# Hosts come from ~/.ssh/config aliases (denick-vps, cardsparky-vps); no
# secrets live in this script. Run it from the site's repo root.
#
# Usage:
#   ./scripts/deploy.sh <denick|cardsparky> [options]
#
# Options:
#   --dry-run         Print every action, change nothing (no build, no push).
#   --skip-build      Reuse the existing dist/ (don't run npm run build).
#   --frontend-only   Push dist/ only (no backend files, no restart).
#   --backend-only    Push backend files + restart only (no dist/).
#   --install         Run `npm install --omit=dev` on the server before restart
#                     (use when package.json / lockfile changed).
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
# Prepend this to any remote command that calls node/npm/pm2.
NVM_LOAD='export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh";'

# ── Parse args ────────────────────────────────────────────────────────────────
SITE=""; DRY=false; SKIP_BUILD=false; FRONTEND_ONLY=false; BACKEND_ONLY=false; DO_INSTALL=false; ASSUME_YES=false
for a in "$@"; do
  case "$a" in
    denick|cardsparky) SITE="$a" ;;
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
[ -n "$SITE" ] || die "Which site? Usage: ./scripts/deploy.sh <denick|cardsparky> [options]"
$FRONTEND_ONLY && $BACKEND_ONLY && die "--frontend-only and --backend-only are mutually exclusive"

# ── Per-site configuration ────────────────────────────────────────────────────
# APP_DIR / PUBLIC_DIR use ~ so the remote shell expands them.
case "$SITE" in
  denick)
    ALIAS="denick-vps"; DOMAIN="denick.com"; PM2_NAME="denick-api"
    APP_DIR="~/denick-app"; PUBLIC_DIR="~/public_html"
    BACKEND_PATHS=(server.js package.json package-lock.json routes src/services)
    ;;
  cardsparky)
    ALIAS="cardsparky-vps"; DOMAIN="cardsparky.com"; PM2_NAME="cardsparky-api"
    APP_DIR="~/cardsparky-app"; PUBLIC_DIR="~/public_html"
    BACKEND_PATHS=(server.js package.json package-lock.json routes src)
    ;;
esac

# ── Preflight ─────────────────────────────────────────────────────────────────
step "Preflight ($SITE → $DOMAIN)"
[ -f package.json ] && [ -f server.js ] || die "Run this from the $SITE repo root (package.json + server.js not found in $(pwd))."
# Guard against pushing one repo's files to another site's server.
REPO_NAME="$(basename "$PWD")"
[ "$REPO_NAME" = "$SITE" ] || die "Repo mismatch: you're in '$REPO_NAME' but asked to deploy '$SITE'. cd into the $SITE repo first."
info "Repo root: $(pwd)"
info "Target:    $ALIAS  (pm2: $PM2_NAME, app: $APP_DIR, web: $PUBLIC_DIR)"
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
    warn "--skip-build: reusing existing dist/"
  elif $DRY; then
    info "\$ npm run build"
  else
    npm run build
  fi
  [ "$SKIP_BUILD" = true ] || $DRY || [ -f dist/index.html ] || die "Build produced no dist/index.html"
  ASSET="$( { grep -oE 'assets/index-[^"]+\.js' dist/index.html 2>/dev/null || true; } | head -1)"
  [ -n "${ASSET:-}" ] && info "Built asset: $ASSET" || $DRY || warn "Could not read asset hash from dist/index.html"
fi

# ── Confirm (production is hard to reverse) ────────────────────────────────────
if ! $DRY && ! $ASSUME_YES; then
  step "Confirm"
  printf '  About to deploy to %s%s%s. Type the site name to proceed: ' "$BOLD" "$DOMAIN" "$NC"
  read -r reply
  [ "$reply" = "$SITE" ] || die "Confirmation did not match ('$reply' != '$SITE'). Aborted."
fi

# ── Backup current SPA, then push frontend ─────────────────────────────────────
if ! $BACKEND_ONLY; then
  TS="$(date +%Y%m%d-%H%M%S)"
  step "Backup live SPA on server"
  BACKUP_CMD="cd $PUBLIC_DIR && tar czf ~/public_html-spa-backup-$TS.tgz index.html assets 2>/dev/null && echo backed-up-$TS"
  if $DRY; then info "\$ ssh $ALIAS \"$BACKUP_CMD\""; else
    ssh "${SSH_OPTS[@]}" "$ALIAS" "$BACKUP_CMD" 2>&1 | strip_noise | sed 's/^/  /' || warn "Backup step reported an issue (continuing)"
    ok "Backup written to ~/public_html-spa-backup-$TS.tgz"
  fi

  step "Push frontend  (dist/ → $PUBLIC_DIR)"
  # No --delete: leaves .htaccess, .well-known and other server-only files intact.
  if $DRY; then
    info "\$ rsync -az --exclude=.DS_Store -e 'ssh ${SSH_OPTS[*]}' dist/ $ALIAS:$PUBLIC_DIR/"
  else
    rsync -az --exclude='.DS_Store' -e "ssh ${SSH_OPTS[*]}" dist/ "$ALIAS:$PUBLIC_DIR/" 2>&1 | strip_noise || die "Frontend rsync failed"
    ok "dist/ pushed"
  fi
fi

# ── Push backend ───────────────────────────────────────────────────────────────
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
  RESTART_CMD="$NVM_LOAD cd $APP_DIR && (pm2 restart $PM2_NAME --update-env || pm2 start server.js --name $PM2_NAME --update-env) && pm2 save >/dev/null && echo restarted-$PM2_NAME"
  if $DRY; then info "\$ ssh $ALIAS \"$RESTART_CMD\""; else
    ssh "${SSH_OPTS[@]}" "$ALIAS" "$RESTART_CMD" 2>&1 | strip_noise | sed 's/^/  /' || die "pm2 restart failed"
    ok "$PM2_NAME restarted"
  fi
fi

# ── Verify ─────────────────────────────────────────────────────────────────────
step "Verify https://$DOMAIN"
if $DRY; then
  info "\$ curl -s -o /dev/null -w '%{http_code}' https://$DOMAIN/"
  ${ASSET:+info "\$ curl -s -o /dev/null -w '%{http_code}' https://$DOMAIN/$ASSET"}
else
  ROOT_CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/?cb=$RANDOM" || echo 000)"
  [ "$ROOT_CODE" = "200" ] && ok "site root: 200" || warn "site root returned $ROOT_CODE"
  # The app opens ~29 DB pools on boot (several seconds), so poll health after a
  # restart rather than checking once — a single immediate check races the boot.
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
