import { Router } from 'express'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import { vStr, vInt, requireAuth, requireAdmin, sendError } from './_helpers.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Private document store: OUTSIDE the public /uploads dir (so admin documents
// are never reachable without auth) and OUTSIDE the deploy rsync paths (so it
// survives redeploys). Binaries live here; markdown/links live in the DB.
const DOC_STORE = path.join(__dirname, '..', 'doc-store')
try { fs.mkdirSync(DOC_STORE, { recursive: true }) } catch { /* ignore */ }

const MAX_BYTES = 12 * 1024 * 1024 // ~10MB target with headroom
const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml',
  'text/plain', 'text/markdown', 'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
])

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DOC_STORE),
  filename: (req, file, cb) => {
    const safe = (file.originalname || 'file').replace(/[^\w.\-]+/g, '_').slice(-80)
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`)
  },
})
const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES },
  fileFilter: (req, file, cb) => cb(null, ALLOWED_MIME.has(file.mimetype)),
})

const CATEGORIES = ['qrg', 'admin_doc', 'screenshot', 'link', 'other']

async function ensureTable(pool) {
  if (!pool) return
  await pool.query(`CREATE TABLE IF NOT EXISTS site_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NULL,
    category VARCHAR(20) NOT NULL DEFAULT 'other',
    kind VARCHAR(12) NOT NULL DEFAULT 'markdown',
    title VARCHAR(255) NOT NULL,
    description VARCHAR(1000) DEFAULT '',
    tags VARCHAR(500) DEFAULT '',
    content MEDIUMTEXT NULL,
    file_name VARCHAR(255) DEFAULT '',
    file_path VARCHAR(255) DEFAULT '',
    mime_type VARCHAR(120) DEFAULT '',
    size_bytes INT DEFAULT 0,
    url VARCHAR(1000) DEFAULT '',
    sort_order INT DEFAULT 0,
    uploaded_by VARCHAR(120) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_site (site_id),
    INDEX idx_cat (category)
  )`).catch(() => {})
}

// Columns returned in list responses (omits the heavy `content` and the
// internal `file_path`).
const META = 'id, site_id, category, kind, title, description, tags, file_name, mime_type, size_bytes, url, sort_order, uploaded_by, created_at, updated_at'

export default function siteDocumentsRoutes(pools) {
  const r = Router()
  const content = () => pools['tex7275_Content']
  ensureTable(content()).catch(() => {})

  const siteIdFromBody = v => (v === 'shared' || v === null || v === undefined || v === '') ? null : vInt(v, 1, 999999)
  const who = req => req.user?.name || req.user?.email || ''

  // List documents for a site (plus shared docs where site_id IS NULL).
  r.get('/site-documents', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.site_id, 1, 999999)
      const includeShared = req.query.include_shared !== '0'
      let sql = `SELECT ${META} FROM site_documents`
      const args = []
      if (siteId) {
        sql += includeShared ? ' WHERE (site_id = ? OR site_id IS NULL)' : ' WHERE site_id = ?'
        args.push(siteId)
      }
      sql += ' ORDER BY category, sort_order, created_at DESC'
      const [rows] = await content().query(sql, args)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // One document including its markdown content (for viewing/editing text docs).
  r.get('/site-documents/:id', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT * FROM site_documents WHERE id = ?', [vInt(req.params.id, 1, 999999, true)])
      if (!rows.length) return res.status(404).json({ error: 'Not found' })
      const d = { ...rows[0] }
      delete d.file_path // internal only
      res.json(d)
    } catch (err) { sendError(res, err) }
  })

  // Stream a file document's binary. Auth-gated (the global /api guard plus
  // requireAuth); the browser sends the httpOnly cookie, and the frontend
  // fetches it as a blob for inline display or download.
  r.get('/site-documents/:id/file', requireAuth, async (req, res) => {
    try {
      const [rows] = await content().query('SELECT * FROM site_documents WHERE id = ?', [vInt(req.params.id, 1, 999999, true)])
      if (!rows.length || rows[0].kind !== 'file') return res.status(404).json({ error: 'Not found' })
      const d = rows[0]
      const full = path.join(DOC_STORE, path.basename(d.file_path || ''))
      if (!d.file_path || !fs.existsSync(full)) return res.status(404).json({ error: 'File missing' })
      res.setHeader('Content-Type', d.mime_type || 'application/octet-stream')
      const disp = req.query.download === '1' ? 'attachment' : 'inline'
      res.setHeader('Content-Disposition', `${disp}; filename="${String(d.file_name || 'file').replace(/"/g, '')}"`)
      fs.createReadStream(full).pipe(res)
    } catch (err) { sendError(res, err) }
  })

  // Create a markdown or link document (JSON body).
  r.post('/site-documents', requireAdmin, async (req, res) => {
    try {
      const title = vStr(req.body.title, 255, true)
      if (!title) return res.status(400).json({ error: 'Title required' })
      const category = CATEGORIES.includes(req.body.category) ? req.body.category : 'other'
      const kind = ['markdown', 'link'].includes(req.body.kind) ? req.body.kind : 'markdown'
      const siteId = siteIdFromBody(req.body.site_id)
      const [result] = await content().query(
        `INSERT INTO site_documents (site_id, category, kind, title, description, tags, content, url, uploaded_by)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [siteId, category, kind, title, vStr(req.body.description, 1000) || '', vStr(req.body.tags, 500) || '',
          kind === 'markdown' ? (req.body.content || '') : null,
          kind === 'link' ? (vStr(req.body.url, 1000) || '') : '',
          who(req)]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Upload a file document (multipart/form-data, field name `file`).
  r.post('/site-documents/upload', requireAdmin, (req, res) => {
    upload.single('file')(req, res, async (err) => {
      if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File exceeds 10MB' : (err.message || 'Upload failed') })
      if (!req.file) return res.status(400).json({ error: 'No file received (unsupported type or over size limit)' })
      try {
        const title = vStr(req.body.title, 255) || req.file.originalname
        const category = CATEGORIES.includes(req.body.category) ? req.body.category : 'other'
        const siteId = siteIdFromBody(req.body.site_id)
        const [result] = await content().query(
          `INSERT INTO site_documents (site_id, category, kind, title, description, tags, file_name, file_path, mime_type, size_bytes, uploaded_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
          [siteId, category, 'file', title, vStr(req.body.description, 1000) || '', vStr(req.body.tags, 500) || '',
            String(req.file.originalname).slice(0, 255), req.file.filename, req.file.mimetype, req.file.size, who(req)]
        )
        res.json({ ok: true, id: result.insertId })
      } catch (e) {
        fs.unlink(path.join(DOC_STORE, req.file.filename), () => {})
        sendError(res, e)
      }
    })
  })

  // Update metadata / markdown content.
  r.put('/site-documents/:id', requireAdmin, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999, true)
      const [rows] = await content().query('SELECT * FROM site_documents WHERE id = ?', [id])
      if (!rows.length) return res.status(404).json({ error: 'Not found' })
      const cur = rows[0]
      const title = vStr(req.body.title, 255) || cur.title
      const category = CATEGORIES.includes(req.body.category) ? req.body.category : cur.category
      await content().query(
        `UPDATE site_documents SET title=?, category=?, description=?, tags=?, content=?, url=? WHERE id=?`,
        [title, category,
          req.body.description !== undefined ? vStr(req.body.description, 1000) : cur.description,
          req.body.tags !== undefined ? vStr(req.body.tags, 500) : cur.tags,
          cur.kind === 'markdown' && req.body.content !== undefined ? req.body.content : cur.content,
          cur.kind === 'link' && req.body.url !== undefined ? vStr(req.body.url, 1000) : cur.url,
          id]
      )
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Delete a document (and its file, if any).
  r.delete('/site-documents/:id', requireAdmin, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999, true)
      const [rows] = await content().query('SELECT file_path FROM site_documents WHERE id = ?', [id])
      await content().query('DELETE FROM site_documents WHERE id = ?', [id])
      if (rows.length && rows[0].file_path) {
        fs.unlink(path.join(DOC_STORE, path.basename(rows[0].file_path)), () => {})
      }
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  return r
}
