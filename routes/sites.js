import { Router } from 'express'
import { vStr, vInt, requireAuth, requireAdmin, sendError } from './_helpers.js'
import { logActivity } from './activity.js'

// Fallback sites if the database table doesn't exist yet
const FALLBACK_SITES = [
  { id: 1, name: 'CardSparky',     icon: '🃏', db_name: 'CardSparky',     icon_path: '/site-icons/cardsparky.svg',     domain: 'cardsparky.com',     local_port: 5173, db_prefix: '', theme_color: '#6366f1', is_active: 1, description: 'Card collecting platform with subscription model', directory: '/Users/endimac/cardsparky', backend_command: 'node server.js', backend_port: 3003, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5173, frontend_dir: '' },
  { id: 2, name: 'CaseCipher',     icon: '🔍', db_name: 'CaseCipher',     icon_path: '/site-icons/casecipher.svg',     domain: 'casecipher.com',     local_port: 5175, db_prefix: '', theme_color: '#ef4444', is_active: 1, description: 'True crime information database', directory: '/Users/endimac/casecipher', backend_command: 'node server.js', backend_port: 5001, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5175, frontend_dir: '' },
  { id: 3, name: 'Denick',         icon: '🛡️', db_name: 'Denick',         icon_path: '/site-icons/denick.svg',         domain: 'denick.com',         local_port: 5174, db_prefix: '', theme_color: '#3b82f6', is_active: 1, description: 'Admin portal for managing all sites', directory: '/Users/endimac/denick', backend_command: 'node server.js', backend_port: 3001, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5174, frontend_dir: '' },
  { id: 4, name: 'SoccerBeacon',   icon: '⚽', db_name: 'SoccerBeacon',   icon_path: '/site-icons/soccerbeacon.svg',   domain: 'soccerbeacon.com',   local_port: 3000, db_prefix: '', theme_color: '#10b981', is_active: 1, description: 'Global soccer coverage — leagues, stats, teams', directory: '/Users/endimac/soccerbeacon', backend_command: 'node server.js', backend_port: 5002, backend_dir: 'backend', frontend_command: 'npm run dev', frontend_port: 3000, frontend_dir: 'frontend' },
  { id: 5, name: 'CardVaultIndex', icon: '🔐', db_name: 'CardVaultIndex', icon_path: '/site-icons/cardvaultindex.svg', domain: 'cardvaultindex.com', local_port: 51762, db_prefix: '', theme_color: '#f59e0b', is_active: 1, description: 'Card indexing and pricing platform', directory: '/Users/endimac/cardvaultindex', backend_command: 'node server.js', backend_port: 3002, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 51762, frontend_dir: '' },
  { id: 6, name: 'Dark History America', icon: '📚', db_name: 'DarkHistoryAmerica', icon_path: '/site-icons/darkhistoryamerica.svg', domain: 'darkhistoryamerica.com', local_port: 5176, db_prefix: '', theme_color: '#8b5cf6', is_active: 1, description: 'Historical documentation and analysis platform', directory: '/Users/endimac/darkhistoryamerica', backend_command: 'node server.js', backend_port: 5007, backend_dir: '', frontend_command: 'npm run dev', frontend_port: 5176, frontend_dir: '' },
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

  // Get environment configuration for a site
  r.get('/sites/:id/environment', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.params.id, 1, 999999, true)
      
      // Get site info
      const [sites] = await getAuthPool().query('SELECT * FROM sites WHERE id = ?', [siteId])
      if (!sites.length) return res.status(404).json({ error: 'Site not found' })
      
      const site = sites[0]
      const nodeVersion = process.version
      const environment = process.env.NODE_ENV || 'development'
      
      // Build environment response
      const envData = {
        apiUrls: {
          'Admin Portal': `http://localhost:${site.local_port}`,
          'Backend API': `http://localhost:${site.backend_port || 'N/A'}`,
          'Frontend': `http://localhost:${site.frontend_port || 'N/A'}`,
          'Production Domain': site.domain || 'Not configured',
        },
        database: {
          'Database Name': site.db_name || 'Not configured',
          'Host': process.env.DB_HOST || 'localhost',
          'Port': process.env.DB_PORT || '3306',
          'Prefix': site.db_prefix || 'None',
        },
        featureFlags: {
          'Terminal Monitoring': true,
          'Content Management': true,
          'Social Media Integration': true,
          'SEO Tools': true,
          'Analytics': true,
          'Project Tracking': true,
        },
        variables: {
          'NODE_ENV': environment,
          'API_BASE': process.env.API_BASE || 'http://localhost:3001',
          'LOG_LEVEL': process.env.LOG_LEVEL || 'info',
          'CORS_ORIGIN': process.env.CORS_ORIGIN || '*',
        },
        serverInfo: {
          'Node Version': nodeVersion,
          'Environment': environment,
          'Platform': process.platform,
          'Uptime': `${Math.floor(process.uptime() / 60)} minutes`,
          'Memory Usage': `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`,
        },
      }
      
      res.json(envData)
    } catch (err) { sendError(res, err) }
  })

  return r
}

