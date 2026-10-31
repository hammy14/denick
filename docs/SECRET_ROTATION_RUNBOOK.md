# Secret Rotation & De-duplication Runbook (task 2102)

> Status: **runbook only — no secrets have been rotated.** Rotating live
> credentials logs users out and requires coordinated redeploys across every
> site, so it must be run deliberately by an operator, not automatically.

## Why this matters
All sites currently share the same values in their `.env` files:
- One `DB_USER` / `DB_PASSWORD` (the `tex7275_TexSparky` MySQL account) used by
  every site.
- One `JWT_SECRET` shared across sites.
- The `origin` git remote embeds a GitHub PAT in plaintext.

A leak of any one of these compromises all sites at once. Goals: give each
site a least-privilege DB user, use a distinct `JWT_SECRET` per deployment, and
remove the plaintext PAT.

## Pre-flight
1. Confirm the `.env*` files were never committed:
   `git log --all --full-history -- '.env' '.env.*'` (expect only `*.example`).
2. Take a backup of each site's current `.env`.
3. Schedule a short maintenance window (JWT rotation invalidates existing
   sessions; users must log in again).

## Part A — GitHub PAT (do first, lowest blast radius)
1. GitHub → Settings → Developer settings → revoke the exposed token.
2. Create a new fine-grained PAT scoped to the `hammy14/denick` repo only.
3. Update the remote without embedding the token in the URL (use a credential
   helper), or switch to SSH:
   - `git remote set-url origin git@github.com:hammy14/denick.git`
4. Verify: `git push` succeeds; `git remote -v` shows no token.

## Part B — Per-site least-privilege DB users
For each site, create a dedicated MySQL user limited to the databases it
actually uses (e.g. Denick needs `tex7275_Auth`, `tex7275_ProjectTracker`,
`tex7275_Content`, plus the TCG DBs it reads):
```sql
CREATE USER 'tex7275_denick'@'%' IDENTIFIED BY '<new-strong-password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON `tex7275_Auth`.*          TO 'tex7275_denick'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON `tex7275_ProjectTracker`.* TO 'tex7275_denick'@'%';
-- ...repeat for each DB this site needs; grant read-only where writes aren't needed
FLUSH PRIVILEGES;
```
Then update that site's `.env` `DB_USER` / `DB_PASSWORD` and restart it. Repeat
per site with its own user + password.

## Part C — Rotate the shared DB password
After every site has its own user, rotate (or disable) the old shared
`tex7275_TexSparky` password so the shared credential no longer works:
```sql
ALTER USER 'tex7275_TexSparky'@'%' IDENTIFIED BY '<new-password-or-disable>';
```
Confirm every site still connects with its new per-site user first.

## Part D — Per-deployment JWT secret
1. Generate a strong secret: `openssl rand -base64 48`.
2. Set a **distinct** `JWT_SECRET` in each deployment's `.env`.
3. Restart. Note: existing tokens/sessions become invalid — users re-login.
4. If sites are meant to share single-sign-on via the Auth DB, keep their
   `JWT_SECRET` identical **only** across those that must verify each other's
   tokens; otherwise keep them distinct.

## Verification checklist
- [ ] Each site connects with its own DB user (check `/api/health/detailed`).
- [ ] Old shared DB password no longer authenticates.
- [ ] Login works on each site; old sessions were invalidated as expected.
- [ ] `git remote -v` contains no plaintext token; `git push` works.
- [ ] Secrets stored in a managed secret store / deployment env, not in the repo.

## Rollback
Keep the pre-change `.env` backups. If a site fails to connect, restore its
previous `.env` and restart while you diagnose the grant/password.
