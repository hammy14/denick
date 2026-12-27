import { Router } from 'express'
import net from 'net'
import { vStr, vInt, requireAuth, requireAdmin, sendError } from './_helpers.js'
import { logActivity } from './activity.js'

// Is something listening on a local TCP port? Used to tell whether a site's
// dev servers are running (only meaningful when the portal runs locally).
function portOpen(port, host = '127.0.0.1', timeout = 800) {
  return new Promise(resolve => {
    if (!port) return resolve(false)
    const socket = new net.Socket()
    let settled = false
    const done = v => { if (!settled) { settled = true; socket.destroy(); resolve(v) } }
    socket.setTimeout(timeout)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
    socket.connect(port, host)
  })
}

// Fallback sites if the database table doesn't exist yet
const FALLBACK_SITES = [
  { id: 1, name: 'CardSparky',     icon: '🃏', db_name: 'CardSparky',     icon_path: '/site-icons/cardsparky.svg',     domain: 'cardsparky.com',     local_port: 5173, db_prefix: '', theme_color: '#6366f1', is_active: 1, description: 'Card collecting platform with subscription model', directory: '/Users/endimac/cardsparky', backend_command: 'node server.js', backend_port: 3003, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5173, frontend_dir: '' },
  { id: 2, name: 'CaseCipher',     icon: '🔍', db_name: 'CaseCipher',     icon_path: '/site-icons/casecipher.svg',     domain: 'casecipher.com',     local_port: 5175, db_prefix: '', theme_color: '#ef4444', is_active: 1, description: 'True crime information database', directory: '/Users/endimac/casecipher', backend_command: 'node server.js', backend_port: 5001, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5175, frontend_dir: '' },
  { id: 3, name: 'Denick',         icon: '🛡️', db_name: 'Denick',         icon_path: '/site-icons/denick.svg',         domain: 'denick.com',         local_port: 5174, db_prefix: '', theme_color: '#3b82f6', is_active: 1, description: 'Admin portal for managing all sites', directory: '/Users/endimac/denick', backend_command: 'node server.js', backend_port: 3001, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5174, frontend_dir: '' },
  { id: 4, name: 'SoccerBeacon',   icon: '⚽', db_name: 'SoccerBeacon',   icon_path: '/site-icons/soccerbeacon.svg',   domain: 'soccerbeacon.com',   local_port: 3000, db_prefix: '', theme_color: '#10b981', is_active: 1, description: 'Global soccer coverage — leagues, stats, teams', directory: '/Users/endimac/soccerbeacon', backend_command: 'node server.js', backend_port: 5002, backend_dir: 'backend', frontend_command: 'npm run dev', frontend_port: 3000, frontend_dir: 'frontend' },
  { id: 5, name: 'CardVaultIndex', icon: '🔐', db_name: 'CardVaultIndex', icon_path: '/site-icons/cardvaultindex.svg', domain: 'cardvaultindex.com', local_port: 51762, db_prefix: '', theme_color: '#f59e0b', is_active: 1, description: 'Card indexing and pricing platform', directory: '/Users/endimac/cardvaultindex', backend_command: 'node server.js', backend_port: 3002, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 51762, frontend_dir: '' },
  { id: 6, name: 'Dark History America', icon: '📜', db_name: 'DarkHistoryAmerica', icon_path: '/site-icons/darkhistoryamerica.svg', domain: 'darkhistoryamerica.com', local_port: 5176, db_prefix: '', theme_color: '#6E1414', is_active: 1, description: 'Historical documentation and analysis platform', directory: '/Users/endimac/darkhistoryamerica', backend_command: 'node server.js', backend_port: 5007, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5176, frontend_dir: '' },
  { id: 9, name: 'CoachEric', icon: '🎯', db_name: '', icon_path: '', domain: 'coacheric.net', local_port: 5177, db_prefix: '', theme_color: '#14b8a6', is_active: 1, description: 'Coaching site — content, SEO, social, analytics', directory: '/Users/endimac/coacheric', backend_command: '', backend_port: null, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5177, frontend_dir: '' },
]

async function ensureSitesTable(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS sites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(10) DEFAULT '🌐',
    icon_path VARCHAR(255) DEFAULT '',
    db_name VARCHAR(100) DEFAULT '',
    domain VARCHAR(255) DEFAULT '',
    local_port INT DEFAULT 5173,
    db_prefix VARCHAR(50) DEFAULT '',
    theme_color VARCHAR(20) DEFAULT '#6366f1',
    is_active TINYINT(1) DEFAULT 1,
    description TEXT,
    directory VARCHAR(500) DEFAULT '',
    backend_command VARCHAR(255) DEFAULT '',
    backend_port INT DEFAULT NULL,
    backend_dir VARCHAR(255) DEFAULT '',
    frontend_command VARCHAR(255) DEFAULT '',
    frontend_port INT DEFAULT NULL,
    frontend_dir VARCHAR(255) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`).catch(() => {})

  // Capability model: a JSON map of module -> enabled. Drives which nav groups
  // and modules a site sees, so new sites propagate without code edits.
  // Idempotent: the ALTER is a no-op (and silently caught) if it already exists.
  await pool.query(`ALTER TABLE sites ADD COLUMN capabilities JSON`).catch(() => {})

  // Seed if empty
  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM sites').catch(() => [[{ cnt: 0 }]])
  if (rows[0].cnt === 0) {
    for (const s of FALLBACK_SITES) {
      await pool.query(
        'INSERT INTO sites (id, name, icon, icon_path, db_name, domain, local_port, db_prefix, theme_color, is_active, description, directory, backend_command, backend_port, backend_dir, frontend_command, frontend_port, frontend_dir) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [s.id, s.name, s.icon, s.icon_path, s.db_name, s.domain, s.local_port, s.db_prefix, s.theme_color, s.is_active, s.description, s.directory, s.backend_command, s.backend_port, s.backend_dir, s.frontend_command, s.frontend_port, s.frontend_dir]
      ).catch(() => {})
    }
  }

  // Backfill capabilities for any site missing them. Standard modules are
  // enabled for every site (so sites 5/6 and new ones get Content/Social/SEO/
  // Analytics/Monitoring); the soccer module is opt-in for SoccerBeacon only.
  await pool.query(
    `UPDATE sites SET capabilities = JSON_OBJECT(
        'content', true, 'social', true, 'seo', true, 'analytics', true,
        'monitoring', true, 'soccer', (name = 'SoccerBeacon'))
     WHERE capabilities IS NULL`
  ).catch(() => {})
}

// Default capabilities used for fallback responses and newly created sites.
export const DEFAULT_CAPABILITIES = { content: true, social: true, seo: true, analytics: true, monitoring: true, soccer: false }

// Standard social platforms seeded (empty + inactive) for a new site so the
// Social manager immediately lists the platforms to configure.
// icon is an ASCII slug (not an emoji) — the Social DB column is not utf8mb4.
const SOCIAL_PLACEHOLDERS = [
  { platform: 'Facebook',  icon: 'facebook' },
  { platform: 'Instagram', icon: 'instagram' },
  { platform: 'Twitter',   icon: 'twitter' },
  { platform: 'YouTube',   icon: 'youtube' },
  { platform: 'TikTok',    icon: 'tiktok' },
  { platform: 'Reddit',    icon: 'reddit' },
]

export default function sitesRoutes(pools) {
  const r = Router()
  // Get the Auth database pool - it's the first one in the list
  const getAuthPool = () => {
    const authPoolKey = Object.keys(pools).find(key => key.includes('Auth'))
    return pools[authPoolKey]
  }

  // Run migration once at startup
  ensureSitesTable(getAuthPool()).catch(() => {})

  // Normalize capabilities to a plain object regardless of how the driver
  // returns the JSON column (object, string, or null for legacy rows).
  const withCaps = site => {
    let caps = site.capabilities
    if (typeof caps === 'string') { try { caps = JSON.parse(caps) } catch { caps = null } }
    if (!caps || typeof caps !== 'object') {
      caps = { ...DEFAULT_CAPABILITIES, soccer: site.name === 'SoccerBeacon' }
    }
    return { ...site, capabilities: caps }
  }

  // Seed sensible, idempotent defaults for a newly created site so each enabled
  // module is immediately usable. Currently only social placeholders: the other
  // modules (content/SEO/monitoring) intentionally start empty, since seeding
  // dummy articles or keywords would just be noise the admin has to delete.
  const provisionSiteDefaults = async (siteId, caps) => {
    if (!caps?.social) return
    const social = pools['tex7275_Social']
    if (!social) return
    // Idempotent: only seed when the site has no social accounts yet.
    const [rows] = await social.query('SELECT COUNT(*) AS n FROM social_accounts WHERE site_id = ?', [siteId]).catch(() => [[{ n: 1 }]])
    if (rows[0].n !== 0) return
    for (let i = 0; i < SOCIAL_PLACEHOLDERS.length; i++) {
      const p = SOCIAL_PLACEHOLDERS[i]
      await social.query(
        'INSERT INTO social_accounts (site_id, platform, handle, profile_url, icon, is_active, display_order) VALUES (?, ?, ?, ?, ?, 0, ?)',
        [siteId, p.platform, '', '', p.icon, i]
      ).catch(() => {})
    }
  }

  // List all sites (no auth required - needed for site selector on login page)
  r.get('/sites', async (req, res) => {
    try {
      const [rows] = await getAuthPool().query('SELECT * FROM sites ORDER BY id')
      res.json(rows.map(withCaps))
    } catch {
      // Fallback if table doesn't exist
      res.json(FALLBACK_SITES.map(withCaps))
    }
  })

  // Live status of each site's production domain. Checked server-side (the
  // browser can't read cross-origin response codes) and cached briefly so
  // repeated page loads don't re-ping every domain. Returns a map keyed by
  // site id: { [id]: { id, domain, live, code } }.
  let statusCache = { data: null, exp: 0 }
  const STATUS_TTL_MS = 60 * 1000
  const probe = async (domain) => {
    const url = `https://${domain}/`
    try {
      const resp = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(7000) })
      return { live: resp.ok, code: resp.status }
    } catch {
      return { live: false, code: 0 }
    }
  }
  r.get('/sites/status', async (req, res) => {
    const now = Date.now()
    if (statusCache.data && statusCache.exp > now) return res.json(statusCache.data)
    try {
      let rows
      try { [rows] = await getAuthPool().query('SELECT id, domain FROM sites ORDER BY id') }
      catch { rows = FALLBACK_SITES.map(s => ({ id: s.id, domain: s.domain })) }
      const results = await Promise.all(rows.map(async s => {
        const r = s.domain ? await probe(s.domain) : { live: false, code: 0 }
        return { id: s.id, domain: s.domain || '', ...r }
      }))
      const data = results.reduce((m, r) => { m[r.id] = r; return m }, {})
      statusCache = { data, exp: now + STATUS_TTL_MS }
      res.json(data)
    } catch (err) { sendError(res, err) }
  })

  // Operational status for every site: local dev-server liveness (TCP port
  // open) + production domain reachability. Local checks only mean something
  // when the portal itself runs on the same machine as the sites (dev); on the
  // VPS they just reflect the VPS's own ports, so the UI hides them there.
  let opsCache = { data: null, exp: 0 }
  const OPS_TTL_MS = 12 * 1000
  r.get('/sites/ops-status', async (req, res) => {
    const now = Date.now()
    if (opsCache.data && opsCache.exp > now) return res.json(opsCache.data)
    try {
      let rows
      try { [rows] = await getAuthPool().query('SELECT id, name, domain, frontend_port, backend_port, local_port FROM sites ORDER BY id') }
      catch { rows = FALLBACK_SITES.map(s => ({ id: s.id, name: s.name, domain: s.domain, frontend_port: s.frontend_port, backend_port: s.backend_port, local_port: s.local_port })) }
      const out = {}
      await Promise.all(rows.map(async s => {
        const fePort = s.frontend_port || s.local_port || null
        const [feUp, beUp, prod] = await Promise.all([
          portOpen(fePort),
          portOpen(s.backend_port),
          s.domain ? probe(s.domain) : { live: false, code: 0 },
        ])
        out[s.id] = {
          id: s.id,
          name: s.name,
          domain: s.domain || '',
          local: { frontend: { port: fePort, up: feUp }, backend: { port: s.backend_port || null, up: beUp } },
          prod,
        }
      }))
      opsCache = { data: out, exp: now + OPS_TTL_MS }
      res.json(out)
    } catch (err) { sendError(res, err) }
  })

  // Create a site
  r.post('/sites', requireAdmin, async (req, res) => {
    const name = vStr(req.body.name, 100, true)
    if (!name) return res.status(400).json({ error: 'Name required' })
    try {
      const [result] = await getAuthPool().query(
        'INSERT INTO sites (name, icon, icon_path, db_name, domain, local_port, db_prefix, theme_color, is_active, description, directory, backend_command, backend_port, backend_dir, frontend_command, frontend_port, frontend_dir) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [
          name,
          vStr(req.body.icon, 10) || '🌐',
          vStr(req.body.icon_path, 255) || '',
          vStr(req.body.db_name, 100) || '',
          vStr(req.body.domain, 255) || '',
          vInt(req.body.local_port, 1, 65535) || 5173,
          vStr(req.body.db_prefix, 50) || '',
          vStr(req.body.theme_color, 20) || '#6366f1',
          req.body.is_active ? 1 : 0,
          vStr(req.body.description, 2000) || '',
          vStr(req.body.directory, 500) || '',
          vStr(req.body.backend_command, 255) || '',
          vInt(req.body.backend_port, 1, 65535) || null,
          vStr(req.body.backend_dir, 255) || '',
          vStr(req.body.frontend_command, 255) || '',
          vInt(req.body.frontend_port, 1, 65535) || null,
          vStr(req.body.frontend_dir, 255) || '',
        ]
      )
      // New sites get full default capabilities (unless the caller specifies a
      // set), so they immediately appear across every module.
      const caps = req.body.capabilities && typeof req.body.capabilities === 'object'
        ? req.body.capabilities
        : { ...DEFAULT_CAPABILITIES }
      await getAuthPool().query('UPDATE sites SET capabilities = ? WHERE id = ?', [JSON.stringify(caps), result.insertId]).catch(() => {})
      // Auto-provision module defaults (social placeholders) so the new site is
      // immediately usable. Non-fatal: a provisioning hiccup must not fail create.
      await provisionSiteDefaults(result.insertId, caps).catch(() => {})
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Update a site
  r.put('/sites/:id', requireAdmin, async (req, res) => {
    const name = vStr(req.body.name, 100, true)
    if (!name) return res.status(400).json({ error: 'Name required' })
    try {
      await getAuthPool().query(
        'UPDATE sites SET name=?, icon=?, icon_path=?, db_name=?, domain=?, local_port=?, db_prefix=?, theme_color=?, is_active=?, description=?, directory=?, backend_command=?, backend_port=?, backend_dir=?, frontend_command=?, frontend_port=?, frontend_dir=? WHERE id=?',
        [
          name,
          vStr(req.body.icon, 10) || '🌐',
          vStr(req.body.icon_path, 255) || '',
          vStr(req.body.db_name, 100) || '',
          vStr(req.body.domain, 255) || '',
          vInt(req.body.local_port, 1, 65535) || 5173,
          vStr(req.body.db_prefix, 50) || '',
          vStr(req.body.theme_color, 20) || '#6366f1',
          req.body.is_active ? 1 : 0,
          vStr(req.body.description, 2000) || '',
          vStr(req.body.directory, 500) || '',
          vStr(req.body.backend_command, 255) || '',
          vInt(req.body.backend_port, 1, 65535) || null,
          vStr(req.body.backend_dir, 255) || '',
          vStr(req.body.frontend_command, 255) || '',
          vInt(req.body.frontend_port, 1, 65535) || null,
          vStr(req.body.frontend_dir, 255) || '',
          req.params.id,
        ]
      )
      if (req.body.capabilities && typeof req.body.capabilities === 'object') {
        await getAuthPool().query('UPDATE sites SET capabilities = ? WHERE id = ?', [JSON.stringify(req.body.capabilities), req.params.id]).catch(() => {})
      }
      logActivity(getAuthPool(), { siteId: parseInt(req.params.id), userId: req.user?.id, action: 'site_updated', entityType: 'site', entityId: parseInt(req.params.id), message: `Site "${name}" updated` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Delete a site
  r.delete('/sites/:id', requireAdmin, async (req, res) => {
    try {
      await getAuthPool().query('DELETE FROM sites WHERE id = ?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // GET /sites/:id/sitemap-tree — fetch the site's live sitemap.xml (following one
  // level of a sitemap index) and group the URLs into a path tree for the Site Map
  // view. This reflects the real public-site structure, not the portal's tabs.
  const fetchText = async (url, ms = 10000) => {
    const ac = new AbortController()
    const t = setTimeout(() => ac.abort(), ms)
    try {
      const resp = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'User-Agent': 'DenickSiteMap/1.0' } })
      return { status: resp.status, text: await resp.text() }
    } catch (e) { return { status: 0, text: '', error: e.message } }
    finally { clearTimeout(t) }
  }
  const extractLocs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(m => m[1].trim().replace(/&amp;/g, '&'))
    .filter(u => /^https?:\/\//.test(u))

  r.get('/sites/:id/sitemap-tree', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.params.id, 1, 999999, true)
      const [rows] = await getAuthPool().query('SELECT name, domain FROM sites WHERE id = ?', [siteId])
      const site = rows[0]
      if (!site?.domain) return res.status(400).json({ error: 'That site has no domain configured.' })
      const base = `https://${String(site.domain).replace(/^https?:\/\//, '').replace(/\/+$/, '')}`

      const sm = await fetchText(`${base}/sitemap.xml`)
      if (sm.status !== 200) {
        return res.json({ site: site.name, base, ok: false, status: sm.status, urlCount: 0, tree: [], message: `sitemap.xml not reachable (status ${sm.status || 'error'})` })
      }
      // Many SPA sites answer /sitemap.xml with their index.html (200) via a
      // catch-all route. Treat anything that isn't an XML sitemap as "none".
      if (!/<urlset[\s>]|<sitemapindex[\s>]/i.test(sm.text)) {
        return res.json({ site: site.name, base, ok: false, status: 200, urlCount: 0, tree: [], message: 'No XML sitemap published at /sitemap.xml (the site returned a page, not a sitemap).' })
      }

      let locs = extractLocs(sm.text)
      // A <sitemapindex> lists child sitemaps rather than pages — fetch up to 15.
      if (/<sitemapindex[\s>]/i.test(sm.text)) {
        const children = locs.slice(0, 15)
        locs = []
        for (const c of children) {
          const cs = await fetchText(c)
          if (cs.status === 200) locs.push(...extractLocs(cs.text))
        }
      }
      locs = [...new Set(locs)]
      const CAP = 2000
      const capped = locs.length > CAP
      const useLocs = locs.slice(0, CAP)

      // Group pathnames into a nested tree. Each node: { __url?, __children }.
      const root = {}
      const ensure = (parent, key) => (parent[key] = parent[key] || { __children: {} })
      for (const u of useLocs) {
        let pathname
        try { pathname = new URL(u).pathname } catch { continue }
        const segs = pathname.split('/').filter(Boolean)
        if (segs.length === 0) { ensure(root, '/').__url = u; continue }
        let cursor = root
        segs.forEach((seg, i) => {
          const node = ensure(cursor, seg)
          if (i === segs.length - 1) node.__url = u
          cursor = node.__children
        })
      }
      const toArr = obj => Object.keys(obj).sort().map(k => ({
        segment: k === '/' ? '(home)' : k,
        url: obj[k].__url || null,
        children: toArr(obj[k].__children),
      }))

      res.json({ site: site.name, base, ok: true, urlCount: locs.length, capped, tree: toArr(root), fetchedAt: new Date().toISOString() })
    } catch (err) { sendError(res, err) }
  })

  // Get environment configuration for a site
  r.get('/sites/:id/environment', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.params.id, 1, 999999, true)
      
      // Get site info
      const [sites] = await getAuthPool().query('SELECT * FROM sites WHERE id = ?', [siteId])
      if (!sites.length) return res.status(404).json({ error: 'Site not found' })
      
      const site = withCaps(sites[0])
      const caps = site.capabilities || {}
      const on = v => v === true || v === 1
      const fePort = site.frontend_port || site.local_port || null
      const bePort = site.backend_port || null
      const feDir = site.frontend_dir ? `${site.directory}/${site.frontend_dir}` : site.directory
      const beDir = site.backend_dir ? `${site.directory}/${site.backend_dir}` : site.directory

      // Build environment response
      const envData = {
        apiUrls: {
          'Admin Portal': `http://localhost:${site.local_port}`,
          'Backend API': bePort ? `http://localhost:${bePort}` : 'N/A',
          'Frontend': fePort ? `http://localhost:${fePort}` : 'N/A',
          'Production Domain': site.domain ? `https://${site.domain}` : 'Not configured',
        },
        database: {
          'Database Name': site.db_name || 'Not configured',
          'Host': process.env.DB_HOST || 'localhost',
          'Port': process.env.DB_PORT || '3306',
          'Prefix': site.db_prefix || 'None',
        },
        // Real per-site module capabilities (not hardcoded). Always-on modules
        // are listed as enabled for every site; the rest come from the site's
        // capability flags.
        featureFlags: {
          'Projects': true,
          'Terminal Operations': true,
          'Content': on(caps.content) || caps.content === undefined,
          'Social Media': on(caps.social) || caps.social === undefined,
          'SEO': on(caps.seo) || caps.seo === undefined,
          'Analytics': on(caps.analytics) || caps.analytics === undefined,
          'Monitoring': on(caps.monitoring) || caps.monitoring === undefined,
          'Soccer Beacon': on(caps.soccer),
        },
        // Local development orchestration for this site, pulled from its record.
        // Gives the actual commands/paths to run it locally.
        localOps: {
          directory: site.directory || '',
          frontend: {
            port: fePort,
            command: site.frontend_command || '',
            dir: feDir || '',
            url: fePort ? `http://localhost:${fePort}` : '',
            startCommand: site.frontend_command ? `cd ${feDir} && ${site.frontend_command}` : '',
          },
          backend: {
            port: bePort,
            command: site.backend_command || '',
            dir: beDir || '',
            startCommand: site.backend_command ? `cd ${beDir} && ${site.backend_command}` : '',
          },
        },
        // Runtime of the Denick portal process itself (NOT the selected site) —
        // labelled as such so it isn't mistaken for per-site data.
        portalRuntime: {
          'NODE_ENV': process.env.NODE_ENV || 'development',
          'Node Version': process.version,
          'Platform': process.platform,
          'Portal Uptime': `${Math.floor(process.uptime() / 60)} minutes`,
          'Portal Memory': `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`,
        },
      }

      res.json(envData)
    } catch (err) { sendError(res, err) }
  })

  return r
}

