import { Router } from 'express'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { requireAuth, requireAdmin, vStr, logActivity, sendError } from './_helpers.js'

// Release / deploy STATUS (#2762) — READ-ONLY. Reports each site repo's deployed
// commit vs origin + working-tree state. It only ever runs read-only git with a
// FIXED repo list and FIXED args (no user input reaches the command), and is
// admin-gated. It never deploys or mutates anything — that's #2763's concern.
const pexec = promisify(execFile)

const REPOS = [
  { site: 'denick', site_id: 3, path: '/Users/endimac/denick' },
  { site: 'cardsparky', site_id: 1, path: '/Users/endimac/cardsparky' },
  { site: 'cardvaultindex', site_id: 5, path: '/Users/endimac/cardvaultindex' },
  { site: 'casecipher', site_id: 2, path: '/Users/endimac/casecipher' },
  { site: 'soccerbeacon', site_id: 4, path: '/Users/endimac/soccerbeacon' },
  { site: 'darkhistoryamerica', site_id: 6, path: '/Users/endimac/darkhistoryamerica' },
]

// Read-only git. Returns stdout (trimmed) or null on any failure (missing repo,
// detached, no origin). Never throws, never writes.
const git = (cwd, args) => pexec('git', args, { cwd, timeout: 6000 }).then(r => r.stdout.trim()).catch(() => null)

export async function repoStatus(repo) {
  const head = await git(repo.path, ['rev-parse', '--short', 'HEAD'])
  if (head === null) return { site: repo.site, site_id: repo.site_id, available: false }
  const branch = await git(repo.path, ['rev-parse', '--abbrev-ref', 'HEAD'])
  const counts = await git(repo.path, ['rev-list', '--left-right', '--count', 'origin/main...HEAD'])
  let behind = 0, ahead = 0
  if (counts) { const m = counts.split(/\s+/); behind = parseInt(m[0], 10) || 0; ahead = parseInt(m[1], 10) || 0 }
  const porcelain = await git(repo.path, ['status', '--porcelain'])
  const dirtyCount = porcelain ? porcelain.split('\n').filter(Boolean).length : 0
  const lastCommitAt = await git(repo.path, ['log', '-1', '--format=%cI'])
  let state = 'synced'
  if (dirtyCount > 0) state = 'dirty'
  else if (ahead > 0) state = 'ahead'
  else if (behind > 0) state = 'behind'
  return { site: repo.site, site_id: repo.site_id, available: true, head, branch, ahead, behind, dirty: dirtyCount > 0, dirtyCount, state, lastCommitAt }
}

export default function releaseRoutes(pools) {
  const r = Router()
  // GET /release/status — per-site deployed-vs-origin + working-tree state.
  r.get('/release/status', requireAuth, async (req, res) => {
    try {
      const repos = []
      for (const repo of REPOS) repos.push(await repoStatus(repo))
      res.json({ repos })
    } catch (err) { sendError(res, err) }
  })

  // POST /release/deploy { site, confirm } — GUARDED one-click deploy (#2763).
  // This runs scripts/deploy.sh for a site = remote command execution, so every
  // guardrail is mandatory:
  //   - OFF by default (requires env ALLOW_UI_DEPLOY=1) so it can't fire unless
  //     a human explicitly enables it on the server.
  //   - admin-only.
  //   - site must be in the fixed allowlist (no arbitrary input to the command).
  //   - confirmation: body.confirm must equal the site name.
  //   - pre-flight: refuse unless the working tree is CLEAN and not BEHIND origin
  //     (the exact gate we enforce by hand — a dirty/stale tree is never shipped).
  //   - audit-logged.
  r.post('/release/deploy', requireAdmin, async (req, res) => {
    try {
      if (process.env.ALLOW_UI_DEPLOY !== '1') {
        return res.status(403).json({ error: 'UI deploy is disabled. Set ALLOW_UI_DEPLOY=1 on the server to enable.' })
      }
      const site = vStr(req.body?.site, 40)
      const repo = REPOS.find(x => x.site === site)
      if (!repo) return res.status(400).json({ error: 'Unknown site' })
      if (req.body?.confirm !== site) return res.status(400).json({ error: 'Confirmation mismatch — type the site name exactly to confirm.' })

      const st = await repoStatus(repo)
      if (!st.available) return res.status(409).json({ error: 'Repo unavailable on this host.' })
      if (st.dirty) return res.status(409).json({ error: `Refused: ${st.dirtyCount} uncommitted change(s). Commit or stash first.` })
      if (st.behind > 0) return res.status(409).json({ error: `Refused: ${st.behind} commit(s) behind origin. Pull first.` })

      const started = Date.now()
      let result
      try {
        result = await pexec('/Users/endimac/denick/scripts/deploy.sh', [site, '-y'], { cwd: repo.path, timeout: 600000, maxBuffer: 10 * 1024 * 1024 })
      } catch (e) {
        logActivity(pools, req.user?.name || 'admin', 'ui_deploy_failed', `UI deploy FAILED ${site} @ ${st.head}`).catch(() => {})
        return res.status(500).json({ error: 'Deploy failed', output: String(e.stdout || e.message || '').slice(-4000) })
      }
      logActivity(pools, req.user?.name || 'admin', 'ui_deploy', `UI deploy ${site} @ ${st.head} (${Math.round((Date.now() - started) / 1000)}s)`).catch(() => {})
      res.json({ ok: true, site, head: st.head, output: String(result.stdout || '').slice(-4000) })
    } catch (err) { sendError(res, err) }
  })

  return r
}
