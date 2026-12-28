import { Router } from 'express'
import { vStr, vInt, vEnum, requireAuth, requireEditor, sendError } from './_helpers.js'
import { logActivity } from './activity.js'
import { writeFile, mkdir, unlink } from 'fs/promises'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import crypto from 'crypto'

const MEDIA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'uploads', 'learn')
const MEDIA_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' }
const MAX_MEDIA_BYTES = 5 * 1024 * 1024

// ── Learn Hub CMS (Denick portal) ────────────────────────────────────────────
// A CMS for long-form learning content ("Learn Hub"), authored once on Denick and
// flagged/published per site (CardSparky sports vs CardVaultIndex TCG, etc.), with
// per-site variant overrides. Mirrors the existing content system (tex7275_Content,
// /api/content/public/:siteId): public unauthenticated read for the render layers,
// authenticated admin CRUD for authoring.
//
// Data model (task #2640):
//   learn_articles       base article (slug, title, level, body with {{widget: key}}
//                         placeholders, SEO fields, status workflow, scheduled publish)
//   learn_article_sites  per-site publish flag + optional variant override (title/body),
//                         with base_synced_at for variant-drift detection (#2648)
//   learn_paths          ordered "classes" (learning paths)
//   learn_path_sites     per-site publish flag for a path
//   learn_path_items     ordered article membership in a path
//   learn_redirects      old→new slug redirects (honored by the public API)
//   learn_glossary       glossary terms (optionally site-scoped)
export const LEVELS = ['Beginner', 'Intermediate', 'Expert', 'All']
export const ARTICLE_STATUSES = ['draft', 'review', 'published', 'archived']

export async function ensureLearnTables(pool) {
  if (!pool) return
  // Base article. body holds prose with {{widget: key}} placeholders (widgets are
  // rendered by the site, not migrated here). status supports the full editorial
  // workflow (#2645); publish_at supports scheduled publish.
  await pool.query(`CREATE TABLE IF NOT EXISTS learn_articles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(200) NOT NULL,
    title VARCHAR(300) NOT NULL,
    level ENUM('Beginner','Intermediate','Expert','All') NOT NULL DEFAULT 'All',
    excerpt VARCHAR(500) DEFAULT '',
    body MEDIUMTEXT,
    seo_title VARCHAR(300) DEFAULT '',
    seo_description VARCHAR(500) DEFAULT '',
    status ENUM('draft','review','published','archived') NOT NULL DEFAULT 'draft',
    publish_at DATETIME NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uniq_learn_slug (slug),
    INDEX idx_learn_status (status),
    INDEX idx_learn_level (level)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  // Per-site publish flag + optional variant override. variant_body/variant_title
  // NULL => the site uses the base article. base_synced_at records the base
  // article's updated_at at the moment the variant was last reconciled; drift
  // (#2648) = base.updated_at > base_synced_at while a variant override exists.
  await pool.query(`CREATE TABLE IF NOT EXISTS learn_article_sites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    article_id INT NOT NULL,
    site_id INT NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 0,
    variant_title VARCHAR(300) NULL,
    variant_body MEDIUMTEXT NULL,
    variant_updated_at DATETIME NULL,
    base_synced_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_article_site (article_id, site_id),
    INDEX idx_las_site_pub (site_id, is_published),
    FOREIGN KEY (article_id) REFERENCES learn_articles(id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  await pool.query(`CREATE TABLE IF NOT EXISTS learn_paths (
    id INT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(200) NOT NULL,
    title VARCHAR(300) NOT NULL,
    description TEXT,
    level ENUM('Beginner','Intermediate','Expert','All') NOT NULL DEFAULT 'All',
    sort_order INT NOT NULL DEFAULT 0,
    status ENUM('draft','review','published','archived') NOT NULL DEFAULT 'draft',
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uniq_path_slug (slug)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  await pool.query(`CREATE TABLE IF NOT EXISTS learn_path_sites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    path_id INT NOT NULL,
    site_id INT NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 0,
    UNIQUE KEY uniq_path_site (path_id, site_id),
    INDEX idx_ps_site_pub (site_id, is_published),
    FOREIGN KEY (path_id) REFERENCES learn_paths(id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  await pool.query(`CREATE TABLE IF NOT EXISTS learn_path_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    path_id INT NOT NULL,
    article_id INT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    UNIQUE KEY uniq_path_article (path_id, article_id),
    INDEX idx_pi_path (path_id, sort_order),
    FOREIGN KEY (path_id) REFERENCES learn_paths(id) ON DELETE CASCADE,
    FOREIGN KEY (article_id) REFERENCES learn_articles(id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  // Old→new slug redirects. site_id NULL = applies to every site. The public API
  // resolves a requested slug through this table before 404ing.
  await pool.query(`CREATE TABLE IF NOT EXISTS learn_redirects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NULL,
    from_slug VARCHAR(200) NOT NULL,
    to_slug VARCHAR(200) NOT NULL,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_redirect_from (from_slug)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  await pool.query(`CREATE TABLE IF NOT EXISTS learn_glossary (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NULL,
    term VARCHAR(200) NOT NULL,
    definition TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_glossary_site (site_id)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  // Media library (#2647): uploaded images/diagrams reused across articles, with
  // alt text (feeds accessibility + SEO).
  await pool.query(`CREATE TABLE IF NOT EXISTS learn_media (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    url VARCHAR(1000) NOT NULL,
    mime VARCHAR(60) DEFAULT '',
    bytes INT DEFAULT 0,
    alt_text VARCHAR(500) DEFAULT '',
    uploaded_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_media_created (created_at)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  // Widget registry (#2646): which {{widget: key}} tools exist and on which sites.
  // site_ids JSON NULL = available on every site.
  await pool.query(`CREATE TABLE IF NOT EXISTS learn_widgets (
    widget_key VARCHAR(80) PRIMARY KEY,
    label VARCHAR(160) DEFAULT '',
    site_ids JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})

  // Per-save version snapshots for restore + a who/when/what audit trail (#2645).
  await pool.query(`CREATE TABLE IF NOT EXISTS learn_article_versions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    article_id INT NOT NULL,
    title VARCHAR(300),
    level VARCHAR(20),
    excerpt VARCHAR(500),
    body MEDIUMTEXT,
    seo_title VARCHAR(300),
    seo_description VARCHAR(500),
    status VARCHAR(20),
    saved_by VARCHAR(100),
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    note VARCHAR(200),
    INDEX idx_ver_article (article_id, saved_at),
    FOREIGN KEY (article_id) REFERENCES learn_articles(id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
}

export default function learnHubRoutes(pools) {
  const r = Router()
  const content = () => pools['tex7275_Content']
  const authPool = () => pools['tex7275_Auth']
  // Seed the widget registry after the tables exist (idempotent). site_ids NULL =
  // available on every site. Edit learn_widgets to scope a widget to specific sites.
  const SEED_WIDGETS = [
    ['price-calculator', 'Price Calculator'], ['grading-roi', 'Grading ROI'],
    ['trade-calculator', 'Trade Calculator'], ['deck-value', 'Deck Value'],
    ['set-checklist', 'Set Checklist'], ['population-report', 'Population Report'],
  ]
  ensureLearnTables(content()).then(async () => {
    for (const [k, l] of SEED_WIDGETS) await content().query('INSERT IGNORE INTO learn_widgets (widget_key, label) VALUES (?,?)', [k, l]).catch(() => {})
  }).catch(() => {})

  // Snapshot an article's current content into learn_article_versions (#2645),
  // forming the per-save history + who/when/what audit trail. Best-effort.
  async function snapshotArticle(id, savedBy, note) {
    try {
      const [[a]] = await content().query(
        'SELECT title, level, excerpt, body, seo_title, seo_description, status FROM learn_articles WHERE id = ?', [id]
      )
      if (!a) return
      await content().query(
        `INSERT INTO learn_article_versions (article_id, title, level, excerpt, body, seo_title, seo_description, status, saved_by, note)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [id, a.title, a.level, a.excerpt, a.body, a.seo_title, a.seo_description, a.status, savedBy || null, (note || '').slice(0, 200)]
      )
    } catch { /* history is best-effort; never block a save */ }
  }

  // ── Public read API (no auth) — consumed by the site render layers ──────────
  // Mirrors /content/public/:siteId. Returns only articles/paths flagged AND
  // published for the site, with the site-appropriate variant resolved, levels,
  // and sort order. An article is live when its base status is 'published', its
  // publish_at is null/past (scheduled publish), and its per-site flag is on.
  const LIVE = `a.deleted_at IS NULL AND a.status = 'published' AND (a.publish_at IS NULL OR a.publish_at <= NOW())`
  const parseSite = req => { const n = parseInt(req.params.siteId, 10); return Number.isInteger(n) && n > 0 ? n : null }

  // List: published articles (metadata, no full body) + published paths for the site.
  r.get('/content/learn/:siteId', async (req, res) => {
    try {
      const siteId = parseSite(req)
      if (!siteId) return res.status(400).json({ error: 'Valid numeric siteId required' })
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Cache-Control', 'public, max-age=60')
      const [articles] = await content().query(
        `SELECT a.slug, COALESCE(las.variant_title, a.title) AS title, a.level, a.excerpt, a.sort_order, a.updated_at
           FROM learn_articles a
           JOIN learn_article_sites las ON las.article_id = a.id AND las.site_id = ? AND las.is_published = 1
          WHERE ${LIVE}
          ORDER BY a.sort_order, title`,
        [siteId]
      )
      const [paths] = await content().query(
        `SELECT p.id, p.slug, p.title, p.description, p.level, p.sort_order
           FROM learn_paths p
           JOIN learn_path_sites ps ON ps.path_id = p.id AND ps.site_id = ? AND ps.is_published = 1
          WHERE p.deleted_at IS NULL AND p.status = 'published'
          ORDER BY p.sort_order, p.title`,
        [siteId]
      )
      // Attach each path's ordered article slugs (only those live for this site).
      for (const p of paths) {
        const [items] = await content().query(
          `SELECT a.slug
             FROM learn_path_items pi
             JOIN learn_articles a ON a.id = pi.article_id
             JOIN learn_article_sites las ON las.article_id = a.id AND las.site_id = ? AND las.is_published = 1
            WHERE pi.path_id = ? AND ${LIVE}
            ORDER BY pi.sort_order`,
          [siteId, p.id]
        )
        p.articleSlugs = items.map(i => i.slug)
        delete p.id
      }
      res.json({ siteId, levels: LEVELS, articles, paths })
    } catch (err) { sendError(res, err) }
  })

  // Single published article by slug, variant resolved. Honors redirects: if the
  // slug isn't live but has a redirect, returns { redirect: toSlug } for the
  // render layer to 301.
  r.get('/content/learn/:siteId/articles/:slug', async (req, res) => {
    try {
      const siteId = parseSite(req)
      if (!siteId) return res.status(400).json({ error: 'Valid numeric siteId required' })
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Cache-Control', 'public, max-age=60')
      const slug = vStr(req.params.slug, 200)
      const [rows] = await content().query(
        `SELECT a.slug, COALESCE(las.variant_title, a.title) AS title, a.level, a.excerpt,
                COALESCE(las.variant_body, a.body) AS body, a.seo_title, a.seo_description,
                a.quiz, a.updated_at, las.variant_body IS NOT NULL AS is_variant
           FROM learn_articles a
           JOIN learn_article_sites las ON las.article_id = a.id AND las.site_id = ? AND las.is_published = 1
          WHERE a.slug = ? AND ${LIVE}
          LIMIT 1`,
        [siteId, slug]
      )
      if (rows.length) {
        const article = rows[0]
        // MariaDB returns JSON columns as strings — parse quiz so the client gets an object.
        if (typeof article.quiz === 'string') { try { article.quiz = JSON.parse(article.quiz) } catch { article.quiz = null } }
        return res.json({ article })
      }
      // Not live — resolve a redirect (site-specific first, then global).
      const [[redir]] = await content().query(
        `SELECT to_slug FROM learn_redirects WHERE from_slug = ? AND (site_id = ? OR site_id IS NULL)
          ORDER BY site_id IS NULL LIMIT 1`,
        [slug, siteId]
      )
      if (redir) return res.json({ redirect: redir.to_slug })
      res.status(404).json({ error: 'Article not found' })
    } catch (err) { sendError(res, err) }
  })

  // Single published path by slug, with its ordered live articles for the site.
  r.get('/content/learn/:siteId/paths/:slug', async (req, res) => {
    try {
      const siteId = parseSite(req)
      if (!siteId) return res.status(400).json({ error: 'Valid numeric siteId required' })
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Cache-Control', 'public, max-age=60')
      const slug = vStr(req.params.slug, 200)
      const [[path]] = await content().query(
        `SELECT p.id, p.slug, p.title, p.description, p.level
           FROM learn_paths p
           JOIN learn_path_sites ps ON ps.path_id = p.id AND ps.site_id = ? AND ps.is_published = 1
          WHERE p.slug = ? AND p.deleted_at IS NULL AND p.status = 'published'
          LIMIT 1`,
        [siteId, slug]
      )
      if (!path) return res.status(404).json({ error: 'Path not found' })
      const [items] = await content().query(
        `SELECT a.slug, COALESCE(las.variant_title, a.title) AS title, a.level, a.excerpt
           FROM learn_path_items pi
           JOIN learn_articles a ON a.id = pi.article_id
           JOIN learn_article_sites las ON las.article_id = a.id AND las.site_id = ? AND las.is_published = 1
          WHERE pi.path_id = ? AND ${LIVE}
          ORDER BY pi.sort_order`,
        [siteId, path.id]
      )
      delete path.id
      res.json({ path: { ...path, articles: items } })
    } catch (err) { sendError(res, err) }
  })

  // ── Admin API ───────────────────────────────────────────────────────────────
  // GET /learn/articles — authoring list with per-site publish state + filters
  // (site flag, level, status) and a title/slug search. This is the authoring home.
  r.get('/learn/articles', requireAuth, async (req, res) => {
    try {
      const level = vEnum(req.query.level, LEVELS)
      const status = vEnum(req.query.status, ARTICLE_STATUSES)
      const site = req.query.site ? vInt(req.query.site, 1, 999999) : null
      const q = vStr(req.query.q, 200)
      const where = ['a.deleted_at IS NULL']
      const params = []
      if (level) { where.push('a.level = ?'); params.push(level) }
      if (status) { where.push('a.status = ?'); params.push(status) }
      if (q) { where.push('(a.title LIKE ? OR a.slug LIKE ?)'); params.push(`%${q}%`, `%${q}%`) }
      const [articles] = await content().query(
        `SELECT a.id, a.slug, a.title, a.level, a.status, a.excerpt, a.publish_at, a.sort_order, a.updated_at, a.updated_by
           FROM learn_articles a WHERE ${where.join(' AND ')} ORDER BY a.sort_order, a.title`,
        params
      )
      // Attach per-site publish state at a glance (which sites, published?, has a variant?).
      const [flags] = await content().query(
        'SELECT article_id, site_id, is_published, (variant_body IS NOT NULL OR variant_title IS NOT NULL) AS has_variant FROM learn_article_sites'
      )
      const byArticle = {}
      for (const f of flags) (byArticle[f.article_id] ||= []).push({ site_id: f.site_id, is_published: !!f.is_published, has_variant: !!f.has_variant })
      let out = articles.map(a => ({ ...a, site_flags: byArticle[a.id] || [] }))
      if (site) out = out.filter(a => a.site_flags.some(f => f.site_id === site))
      res.json({ articles: out, levels: LEVELS, statuses: ARTICLE_STATUSES })
    } catch (err) { sendError(res, err) }
  })

  // GET one article (base fields + all its per-site flags/variants) for the editor.
  r.get('/learn/articles/:id', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const [[article]] = await content().query('SELECT * FROM learn_articles WHERE id = ? AND deleted_at IS NULL', [id])
      if (!article) return res.status(404).json({ error: 'Article not found' })
      const [sites] = await content().query(
        'SELECT site_id, is_published, variant_title, variant_body, variant_updated_at, base_synced_at FROM learn_article_sites WHERE article_id = ?', [id]
      )
      res.json({ article, sites })
    } catch (err) { sendError(res, err) }
  })

  // Validate + normalize the editable base fields from a request body.
  const readArticleBody = b => ({
    slug: vStr(b.slug, 200, true),
    title: vStr(b.title, 300, true),
    level: vEnum(b.level, LEVELS) ?? 'All',
    excerpt: vStr(b.excerpt, 500) || '',
    body: vStr(b.body, 200000) || '',
    seo_title: vStr(b.seo_title, 300) || '',
    seo_description: vStr(b.seo_description, 500) || '',
    status: vEnum(b.status, ARTICLE_STATUSES) ?? 'draft',
    publish_at: b.publish_at ? vStr(b.publish_at, 40) : null,
  })

  // Create a base article.
  r.post('/learn/articles', requireEditor, async (req, res) => {
    try {
      const a = readArticleBody(req.body)
      if (!a.slug || !a.title) return res.status(400).json({ error: 'title and slug required' })
      const [dupe] = await content().query('SELECT id FROM learn_articles WHERE slug = ? AND deleted_at IS NULL', [a.slug])
      if (dupe.length) return res.status(409).json({ error: `slug "${a.slug}" already exists` })
      const [r1] = await content().query(
        `INSERT INTO learn_articles (slug, title, level, excerpt, body, seo_title, seo_description, status, publish_at, created_by, updated_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [a.slug, a.title, a.level, a.excerpt, a.body, a.seo_title, a.seo_description, a.status, a.publish_at, req.user?.name || null, req.user?.name || null]
      )
      await snapshotArticle(r1.insertId, req.user?.name, 'created')
      logActivity(authPool(), { siteId: 3, userId: req.user?.id, action: 'learn_article_created', entityType: 'learn_article', entityId: r1.insertId, message: `Learn article created: "${a.title}"` })
      res.json({ ok: true, id: r1.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Update a base article.
  r.put('/learn/articles/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const a = readArticleBody(req.body)
      if (!a.slug || !a.title) return res.status(400).json({ error: 'title and slug required' })
      const [dupe] = await content().query('SELECT id FROM learn_articles WHERE slug = ? AND id <> ? AND deleted_at IS NULL', [a.slug, id])
      if (dupe.length) return res.status(409).json({ error: `slug "${a.slug}" already exists` })
      const [r1] = await content().query(
        `UPDATE learn_articles SET slug=?, title=?, level=?, excerpt=?, body=?, seo_title=?, seo_description=?, status=?, publish_at=?, updated_by=?
         WHERE id=? AND deleted_at IS NULL`,
        [a.slug, a.title, a.level, a.excerpt, a.body, a.seo_title, a.seo_description, a.status, a.publish_at, req.user?.name || null, id]
      )
      if (!r1.affectedRows) return res.status(404).json({ error: 'Article not found' })
      await snapshotArticle(id, req.user?.name, `edit (${a.status})`)
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Version history + restore (#2645). GET lists snapshots (who/when/what);
  // restore copies a snapshot's content back onto the article (and snapshots that).
  r.get('/learn/articles/:id/versions', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const [rows] = await content().query(
        'SELECT id, status, saved_by, saved_at, note FROM learn_article_versions WHERE article_id = ? ORDER BY saved_at DESC, id DESC LIMIT 100', [id]
      )
      res.json({ versions: rows })
    } catch (err) { sendError(res, err) }
  })

  r.post('/learn/articles/:id/versions/:versionId/restore', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const vid = vInt(req.params.versionId, 1, 999999999)
      const [[v]] = await content().query('SELECT * FROM learn_article_versions WHERE id = ? AND article_id = ?', [vid, id])
      if (!v) return res.status(404).json({ error: 'Version not found' })
      await content().query(
        `UPDATE learn_articles SET title=?, level=?, excerpt=?, body=?, seo_title=?, seo_description=?, status=?, updated_by=? WHERE id=? AND deleted_at IS NULL`,
        [v.title, v.level, v.excerpt, v.body, v.seo_title, v.seo_description, v.status, req.user?.name || null, id]
      )
      await snapshotArticle(id, req.user?.name, `restored from v#${vid}`)
      logActivity(authPool(), { siteId: 3, userId: req.user?.id, action: 'learn_article_restored', entityType: 'learn_article', entityId: id, message: `Learn article #${id} restored from version #${vid}` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Soft-delete a base article (per-site rows cascade on hard delete; here we keep them).
  r.delete('/learn/articles/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      await content().query('UPDATE learn_articles SET deleted_at = NOW() WHERE id = ?', [id])
      logActivity(authPool(), { siteId: 3, userId: req.user?.id, action: 'learn_article_deleted', entityType: 'learn_article', entityId: id, message: `Learn article #${id} deleted` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Upsert an article's per-site state: publish flag + optional variant override.
  // Clearing both variant fields removes the override (site uses the base).
  // base_synced_at is set to the base article's current updated_at so variant-drift
  // (#2648) can later tell whether the base changed since this variant was reconciled.
  r.put('/learn/articles/:id/sites/:siteId', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const siteId = vInt(req.params.siteId, 1, 999999)
      const [[base]] = await content().query('SELECT id FROM learn_articles WHERE id = ? AND deleted_at IS NULL', [id])
      if (!base) return res.status(404).json({ error: 'Article not found' })
      const isPublished = req.body.is_published ? 1 : 0
      const hasVariant = !!(req.body.variant_title || req.body.variant_body)
      const variantTitle = hasVariant ? (vStr(req.body.variant_title, 300) || null) : null
      const variantBody = hasVariant ? (vStr(req.body.variant_body, 200000) || null) : null
      await content().query(
        `INSERT INTO learn_article_sites (article_id, site_id, is_published, variant_title, variant_body, variant_updated_at)
         VALUES (?,?,?,?,?, ${hasVariant ? 'NOW()' : 'NULL'})
         ON DUPLICATE KEY UPDATE is_published = VALUES(is_published), variant_title = VALUES(variant_title),
           variant_body = VALUES(variant_body), variant_updated_at = ${hasVariant ? 'NOW()' : 'NULL'}`,
        [id, siteId, isPublished, variantTitle, variantBody]
      )
      // Set base_synced_at from the DB's own stored updated_at (never a JS Date —
      // round-tripping a Date skews it across the server/client clock gap and
      // breaks drift detection). This marks the variant reconciled with the base.
      await content().query(
        'UPDATE learn_article_sites SET base_synced_at = (SELECT updated_at FROM learn_articles WHERE id = ?) WHERE article_id = ? AND site_id = ?',
        [id, id, siteId]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // AI-assisted variant drafting (#2662): adapt a base article's domain terms
  // (sports <-> TCG) into a per-site DRAFT variant for an editor to review + edit.
  // Rules-based today (no LLM configured); the term maps are the pluggable seam.
  // Always writes is_published=0 — it never auto-publishes. Returns base + draft
  // so the editor can diff before publishing manually.
  const TERM_MAPS = {
    // base (sports) -> target (TCG), applied when drafting for a TCG site (e.g. 5)
    toTCG: [
      [/\bsports\s+cards?\b/gi, 'trading cards'], [/\bsportscards?\b/gi, 'trading cards'],
      [/\brookie\s+cards?\b/gi, 'first-edition cards'], [/\brookies?\b/gi, 'debuts'],
      [/\bteams?\b/gi, 'decks'], [/\brosters?\b/gi, 'collections'],
      [/\bseasons?\b/gi, 'sets'], [/\bleagues?\b/gi, 'formats'], [/\bathletes?\b/gi, 'characters'],
    ],
    // base (TCG) -> target (sports), applied when drafting for a sports site (e.g. 1)
    toSports: [
      [/\btrading\s+cards?\b/gi, 'sports cards'], [/\bfirst[-\s]edition\s+cards?\b/gi, 'rookie cards'],
      [/\bdecks?\b/gi, 'teams'], [/\bformats?\b/gi, 'leagues'],
    ],
  }
  const applyMap = (text, pairs) => pairs.reduce((s, [re, rep]) => String(s || '').replace(re, rep), text || '')

  r.post('/learn/articles/:id/draft-variant', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const targetSiteId = vInt(req.body.targetSiteId, 1, 999999)
      const [[base]] = await content().query(
        'SELECT id, title, body, updated_at FROM learn_articles WHERE id = ? AND deleted_at IS NULL', [id])
      if (!base) return res.status(404).json({ error: 'Article not found' })
      // Direction by target: TCG sites (e.g. CardVaultIndex=5) get a TCG draft;
      // sports sites (e.g. CardSparky=1) get a sports draft.
      const direction = targetSiteId === 5 ? 'toTCG' : targetSiteId === 1 ? 'toSports' : null
      const pairs = direction ? TERM_MAPS[direction] : []
      const banner = `<!-- AI-assisted draft variant (${direction || 'copy'}). Rules-based domain term adaptation — REVIEW and edit before publishing. Generated ${new Date().toISOString().slice(0, 10)}. -->\n\n`
      const variantTitle = (applyMap(base.title, pairs) || base.title).slice(0, 300)
      const variantBody = (banner + applyMap(base.body, pairs)).slice(0, 200000)
      // Store as a DRAFT variant (is_published forced to 0 — never auto-publish).
      await content().query(
        `INSERT INTO learn_article_sites (article_id, site_id, is_published, variant_title, variant_body, variant_updated_at)
         VALUES (?,?,0,?,?, NOW())
         ON DUPLICATE KEY UPDATE is_published = 0, variant_title = VALUES(variant_title),
           variant_body = VALUES(variant_body), variant_updated_at = NOW()`,
        [id, targetSiteId, variantTitle, variantBody]
      )
      await content().query(
        'UPDATE learn_article_sites SET base_synced_at = (SELECT updated_at FROM learn_articles WHERE id = ?) WHERE article_id = ? AND site_id = ?',
        [id, id, targetSiteId]
      )
      res.json({ ok: true, targetSiteId, direction, draft: { variant_title: variantTitle, variant_body: variantBody }, base: { title: base.title, body: base.body } })
    } catch (err) { sendError(res, err) }
  })

  // ── Learning paths ("classes") — ordered sequences of articles (#2644) ───────
  r.get('/learn/paths', requireAuth, async (req, res) => {
    try {
      const [paths] = await content().query(
        `SELECT p.*, (SELECT COUNT(*) FROM learn_path_items pi WHERE pi.path_id = p.id) AS item_count
           FROM learn_paths p WHERE p.deleted_at IS NULL ORDER BY p.sort_order, p.title`
      )
      const [flags] = await content().query('SELECT path_id, site_id, is_published FROM learn_path_sites')
      const byPath = {}
      for (const f of flags) (byPath[f.path_id] ||= []).push({ site_id: f.site_id, is_published: !!f.is_published })
      res.json({ paths: paths.map(p => ({ ...p, site_flags: byPath[p.id] || [] })) })
    } catch (err) { sendError(res, err) }
  })

  r.get('/learn/paths/:id', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const [[path]] = await content().query('SELECT * FROM learn_paths WHERE id = ? AND deleted_at IS NULL', [id])
      if (!path) return res.status(404).json({ error: 'Path not found' })
      const [items] = await content().query(
        `SELECT pi.article_id, pi.sort_order, a.title, a.slug, a.level
           FROM learn_path_items pi JOIN learn_articles a ON a.id = pi.article_id
          WHERE pi.path_id = ? AND a.deleted_at IS NULL ORDER BY pi.sort_order`, [id]
      )
      const [sites] = await content().query('SELECT site_id, is_published FROM learn_path_sites WHERE path_id = ?', [id])
      res.json({ path, items, sites })
    } catch (err) { sendError(res, err) }
  })

  const readPathBody = b => ({
    slug: vStr(b.slug, 200, true), title: vStr(b.title, 300, true),
    description: vStr(b.description, 2000) || '', level: vEnum(b.level, LEVELS) ?? 'All',
    status: vEnum(b.status, ARTICLE_STATUSES) ?? 'draft',
  })

  r.post('/learn/paths', requireEditor, async (req, res) => {
    try {
      const p = readPathBody(req.body)
      if (!p.slug || !p.title) return res.status(400).json({ error: 'title and slug required' })
      const [dupe] = await content().query('SELECT id FROM learn_paths WHERE slug = ? AND deleted_at IS NULL', [p.slug])
      if (dupe.length) return res.status(409).json({ error: `path slug "${p.slug}" already exists` })
      const [r1] = await content().query(
        'INSERT INTO learn_paths (slug, title, description, level, status, created_by) VALUES (?,?,?,?,?,?)',
        [p.slug, p.title, p.description, p.level, p.status, req.user?.name || null]
      )
      res.json({ ok: true, id: r1.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/learn/paths/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const p = readPathBody(req.body)
      if (!p.slug || !p.title) return res.status(400).json({ error: 'title and slug required' })
      const [dupe] = await content().query('SELECT id FROM learn_paths WHERE slug = ? AND id <> ? AND deleted_at IS NULL', [p.slug, id])
      if (dupe.length) return res.status(409).json({ error: `path slug "${p.slug}" already exists` })
      const [r1] = await content().query('UPDATE learn_paths SET slug=?, title=?, description=?, level=?, status=? WHERE id=? AND deleted_at IS NULL',
        [p.slug, p.title, p.description, p.level, p.status, id])
      if (!r1.affectedRows) return res.status(404).json({ error: 'Path not found' })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/learn/paths/:id', requireEditor, async (req, res) => {
    try {
      await content().query('UPDATE learn_paths SET deleted_at = NOW() WHERE id = ?', [vInt(req.params.id, 1, 999999999)])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Replace a path's ordered article membership. Body: { articleIds: [id, …] } in
  // the desired order; reassigns sort_order 0..n.
  r.put('/learn/paths/:id/items', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const ids = (Array.isArray(req.body.articleIds) ? req.body.articleIds : []).map(n => vInt(n, 1, 999999999, true)).filter(Boolean)
      await content().query('DELETE FROM learn_path_items WHERE path_id = ?', [id])
      for (let i = 0; i < ids.length; i++) {
        await content().query('INSERT INTO learn_path_items (path_id, article_id, sort_order) VALUES (?,?,?)', [id, ids[i], i]).catch(() => {})
      }
      res.json({ ok: true, count: ids.length })
    } catch (err) { sendError(res, err) }
  })

  r.put('/learn/paths/:id/sites/:siteId', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const siteId = vInt(req.params.siteId, 1, 999999)
      await content().query(
        `INSERT INTO learn_path_sites (path_id, site_id, is_published) VALUES (?,?,?)
         ON DUPLICATE KEY UPDATE is_published = VALUES(is_published)`,
        [id, siteId, req.body.is_published ? 1 : 0]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Widget registry list (for the editor's insert palette + reference).
  r.get('/learn/widgets', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT widget_key, label, site_ids FROM learn_widgets ORDER BY widget_key')
      res.json({ widgets: rows })
    } catch (err) { sendError(res, err) }
  })

  // Pre-publish lint (#2646): check content for unknown/unavailable widget keys,
  // broken internal /learn/<slug> links, and missing SEO fields. Operates on the
  // posted (possibly unsaved) content so the editor can check before publishing.
  // Warns (returns issues); the editor decides whether to block.
  r.post('/learn/lint', requireAuth, async (req, res) => {
    try {
      const body = vStr(req.body.body, 200000) || ''
      const siteId = req.body.siteId ? vInt(req.body.siteId, 1, 999999) : null
      const issues = { unknownWidgets: [], brokenLinks: [], missingSeo: [] }

      // Widget keys referenced as {{widget: key}}.
      const keys = [...body.matchAll(/\{\{\s*widget:\s*([a-z0-9-]+)\s*\}\}/gi)].map(m => m[1].toLowerCase())
      if (keys.length) {
        const [reg] = await content().query('SELECT widget_key, site_ids FROM learn_widgets')
        const map = new Map(reg.map(r => [r.widget_key, r.site_ids]))
        for (const k of [...new Set(keys)]) {
          if (!map.has(k)) issues.unknownWidgets.push(k)
          else {
            const sids = map.get(k) // JSON array or null (=all sites)
            if (siteId && Array.isArray(sids) && !sids.includes(siteId)) issues.unknownWidgets.push(`${k} (not available on this site)`)
          }
        }
      }

      // Internal links written as markdown ](/learn/<slug>).
      const linked = [...body.matchAll(/\]\(\s*\/learn\/([a-z0-9-]+)\s*\)/gi)].map(m => m[1].toLowerCase())
      if (linked.length) {
        const uniq = [...new Set(linked)]
        const [exist] = await content().query(
          `SELECT slug FROM learn_articles WHERE deleted_at IS NULL AND slug IN (${uniq.map(() => '?').join(',')})`, uniq
        )
        const have = new Set(exist.map(r => r.slug))
        for (const s of uniq) if (!have.has(s)) issues.brokenLinks.push(`/learn/${s}`)
      }

      if (!(vStr(req.body.seo_title, 300) || '').trim()) issues.missingSeo.push('SEO title')
      if (!(vStr(req.body.seo_description, 500) || '').trim()) issues.missingSeo.push('SEO description')

      const clean = !issues.unknownWidgets.length && !issues.brokenLinks.length && !issues.missingSeo.length
      res.json({ ok: true, clean, issues })
    } catch (err) { sendError(res, err) }
  })

  // ── Media library (#2647) ─────────────────────────────────────────────────
  r.get('/learn/media', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT id, filename, url, mime, bytes, alt_text, uploaded_by, created_at FROM learn_media ORDER BY created_at DESC LIMIT 500')
      res.json({ media: rows })
    } catch (err) { sendError(res, err) }
  })

  // Upload an image (base64 data URL or { data, type }). Stored under /uploads/learn.
  r.post('/learn/media', requireEditor, async (req, res) => {
    try {
      let { dataUrl, data, type, alt_text } = req.body || {}
      let b64, mime
      if (dataUrl && /^data:/.test(dataUrl)) {
        const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/s)
        if (!m) return res.status(400).json({ error: 'Invalid data URL' })
        mime = m[1].toLowerCase(); b64 = m[2]
      } else if (data) { b64 = data; mime = (type || 'image/png').toLowerCase() }
      else return res.status(400).json({ error: 'No image data provided' })
      const ext = MEDIA_EXT[mime]
      if (!ext) return res.status(400).json({ error: 'Unsupported type (png, jpg, webp, gif, svg)' })
      const buf = Buffer.from(b64, 'base64')
      if (!buf.length) return res.status(400).json({ error: 'Empty image' })
      if (buf.length > MAX_MEDIA_BYTES) return res.status(400).json({ error: 'Image exceeds 5MB' })
      await mkdir(MEDIA_DIR, { recursive: true })
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`
      await writeFile(join(MEDIA_DIR, name), buf)
      const url = `${req.protocol}://${req.get('host')}/uploads/learn/${name}`
      const [r1] = await content().query(
        'INSERT INTO learn_media (filename, url, mime, bytes, alt_text, uploaded_by) VALUES (?,?,?,?,?,?)',
        [name, url, mime, buf.length, vStr(alt_text, 500) || '', req.user?.name || null]
      )
      res.json({ ok: true, id: r1.insertId, url })
    } catch (err) { sendError(res, err) }
  })

  r.put('/learn/media/:id', requireEditor, async (req, res) => {
    try {
      await content().query('UPDATE learn_media SET alt_text = ? WHERE id = ?', [vStr(req.body.alt_text, 500) || '', vInt(req.params.id, 1, 999999999)])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/learn/media/:id', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const [[row]] = await content().query('SELECT filename FROM learn_media WHERE id = ?', [id])
      await content().query('DELETE FROM learn_media WHERE id = ?', [id])
      if (row?.filename) await unlink(join(MEDIA_DIR, row.filename)).catch(() => {})
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── Variant-drift detection (#2648) ──────────────────────────────────────────
  // A site variant "drifts" when the base article changed after the variant was
  // last reconciled (base.updated_at > base_synced_at) while an override exists.
  // Editing base + variant together (the editor save) reconciles; editing only the
  // base surfaces drift so an editor can reconcile the per-site copy.
  r.get('/learn/drift', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query(
        `SELECT a.id AS article_id, a.slug, a.title, a.updated_at AS base_updated_at,
                las.site_id, las.base_synced_at, las.variant_updated_at
           FROM learn_article_sites las
           JOIN learn_articles a ON a.id = las.article_id
          WHERE a.deleted_at IS NULL
            AND (las.variant_body IS NOT NULL OR las.variant_title IS NOT NULL)
            AND (las.base_synced_at IS NULL OR a.updated_at > las.base_synced_at)
          ORDER BY a.updated_at DESC`
      )
      res.json({ drifted: rows, count: rows.length })
    } catch (err) { sendError(res, err) }
  })

  // GET /learn/health — content-health dashboard aggregation (#2660): counts by
  // status/level, per-site publish state, variant drift, stale + orphan articles,
  // basic lint (missing excerpt/SEO), and completion leaders/laggards from the
  // central progress store. One read-only snapshot to keep the hub healthy.
  r.get('/learn/health', requireAuth, async (req, res) => {
    try {
      const [statusCounts] = await content().query(
        `SELECT status, COUNT(*) n FROM learn_articles WHERE deleted_at IS NULL GROUP BY status`)
      const [levelCounts] = await content().query(
        `SELECT level, COUNT(*) n FROM learn_articles WHERE deleted_at IS NULL GROUP BY level`)
      const [siteCounts] = await content().query(
        `SELECT las.site_id,
                SUM(las.is_published = 1) AS published,
                COUNT(*) AS total,
                SUM(las.variant_body IS NOT NULL OR las.variant_title IS NOT NULL) AS variants
           FROM learn_article_sites las
           JOIN learn_articles a ON a.id = las.article_id AND a.deleted_at IS NULL
          GROUP BY las.site_id ORDER BY las.site_id`)
      const [[drift]] = await content().query(
        `SELECT COUNT(*) n FROM learn_article_sites las JOIN learn_articles a ON a.id = las.article_id
          WHERE a.deleted_at IS NULL AND (las.variant_body IS NOT NULL OR las.variant_title IS NOT NULL)
            AND (las.base_synced_at IS NULL OR a.updated_at > las.base_synced_at)`)
      const [stale] = await content().query(
        `SELECT id, slug, title, updated_at FROM learn_articles
          WHERE deleted_at IS NULL AND status = 'published' AND updated_at < (NOW() - INTERVAL 6 MONTH)
          ORDER BY updated_at LIMIT 50`)
      const [orphan] = await content().query(
        `SELECT a.id, a.slug, a.title FROM learn_articles a
          WHERE a.deleted_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM learn_path_items pi WHERE pi.article_id = a.id)
          ORDER BY a.title LIMIT 100`)
      const [needsMeta] = await content().query(
        `SELECT id, slug, title FROM learn_articles
          WHERE deleted_at IS NULL AND status = 'published'
            AND (excerpt IS NULL OR excerpt = '' OR seo_description IS NULL OR seo_description = '')
          ORDER BY title LIMIT 100`)
      // Completion leaders/laggards from the central progress store (per site + key).
      let completion = { top: [], bottom: [] }
      try {
        const [rows] = await authPool().query(
          `SELECT site_id, section_key, COUNT(*) AS completions
             FROM learn_progress GROUP BY site_id, section_key ORDER BY completions DESC`)
        completion = { top: rows.slice(0, 10), bottom: rows.length > 10 ? rows.slice(-10).reverse() : [] }
      } catch { /* progress store optional */ }
      res.json({ statusCounts, levelCounts, siteCounts, drift: drift.n, stale, orphan, needsMeta, completion })
    } catch (err) { sendError(res, err) }
  })

  // GET /nav/counts — small badge counts for the sidebar (#2759). Each sub-count
  // is independently fail-soft so one bad query never blanks the others.
  r.get('/nav/counts', requireAuth, async (req, res) => {
    const out = { learnReview: 0, learnDrift: 0, planRequests: 0 }
    try { const [[a]] = await content().query(`SELECT COUNT(*) n FROM learn_articles WHERE deleted_at IS NULL AND status='review'`); out.learnReview = a.n } catch { /* ignore */ }
    try {
      const [[d]] = await content().query(
        `SELECT COUNT(*) n FROM learn_article_sites las JOIN learn_articles a ON a.id = las.article_id
          WHERE a.deleted_at IS NULL AND (las.variant_body IS NOT NULL OR las.variant_title IS NOT NULL)
            AND (las.base_synced_at IS NULL OR a.updated_at > las.base_synced_at)`)
      out.learnDrift = d.n
    } catch { /* ignore */ }
    try { const [[p]] = await authPool().query(`SELECT COUNT(*) n FROM plan_requests`); out.planRequests = p.n } catch { /* ignore */ }
    res.json(out)
  })

  // Acknowledge a variant as reconciled with the current base (stops flagging it)
  // without changing the variant content — for when the base edit didn't affect it.
  r.post('/learn/articles/:id/sites/:siteId/reconcile', requireEditor, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      const siteId = vInt(req.params.siteId, 1, 999999)
      const [[base]] = await content().query('SELECT id FROM learn_articles WHERE id = ? AND deleted_at IS NULL', [id])
      if (!base) return res.status(404).json({ error: 'Article not found' })
      // Set from the DB's stored updated_at (SQL, not a JS Date) to avoid clock skew.
      const [r1] = await content().query(
        'UPDATE learn_article_sites SET base_synced_at = (SELECT updated_at FROM learn_articles WHERE id = ?) WHERE article_id = ? AND site_id = ?',
        [id, id, siteId]
      )
      if (!r1.affectedRows) return res.status(404).json({ error: 'Variant not found' })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  return r
}
