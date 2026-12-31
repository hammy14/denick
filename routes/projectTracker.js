import { Router } from 'express'
import { vStr, vInt, vFloat, vEnum, requireAuth, sendError, getPool } from './_helpers.js'
import { logActivity } from './activity.js'
import { planTimingTransition, measuredActualHours } from './taskTiming.js'

const PT_SHIRT_WEIGHTS = { XS: 1, S: 3, M: 8, L: 20, XL: 40 }
// Curated base list; unioned at request time with models actually recorded on
// tasks, so a new Kiro model self-registers the first time it's used.
const PT_BASE_MODELS = ['Auto','Claude Opus 4.8','Claude Sonnet 4.5','Claude Sonnet 4','Claude Haiku 4.5','Deepseek 3.2','MiniMax M2.5','MiniMac M2.1','GLM 5','Qwen3 Coder Next']
const PT_SHIRT_LABEL = score =>
  score <= 10 ? 'XS' : score <= 25 ? 'S' : score <= 50 ? 'M' : score <= 100 ? 'L' : 'XL'

async function ensureProjectTracker(pool) {
  // Per-site Idea Bucket: a persistent staging list of raw ideas, separate from
  // committed Idea-tasks. utf8mb4 so arrows/emoji in ideas are safe.
  await pool.query(`CREATE TABLE IF NOT EXISTS idea_bucket_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    site_id INT NOT NULL,
    text VARCHAR(1000) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_site (site_id)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).catch(() => {})
  // Optional nav context (Tab / Sub-tab-or-Page) so ideas carry structured
  // location hints, chosen from the site's nav config.
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN nav_group VARCHAR(100) DEFAULT NULL`).catch(() => {})
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN nav_item VARCHAR(100) DEFAULT NULL`).catch(() => {})
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN nav_path VARCHAR(255) DEFAULT NULL`).catch(() => {})
  // Lifecycle + history: status New/Considering/Planned/Declined/Asked; asked_at
  // stamps when an idea was turned into a prompt. impact/effort (1-5) for ranking.
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN status VARCHAR(20) DEFAULT 'New'`).catch(() => {})
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN asked_at DATETIME DEFAULT NULL`).catch(() => {})
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN impact INT DEFAULT NULL`).catch(() => {})
  await pool.query(`ALTER TABLE idea_bucket_items ADD COLUMN effort INT DEFAULT NULL`).catch(() => {})
  await pool.query(`ALTER TABLE releases ADD COLUMN release_notes TEXT`).catch(() => {})
  await pool.query(`ALTER TABLE tasks MODIFY COLUMN status ENUM('Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled') DEFAULT 'Idea'`).catch(() => {})
  // 'Blocked' tracks a task waiting on a dependency (distinct from priority); 'Chore'/'Spike' cover non-feature work.
  await pool.query(`ALTER TABLE tasks MODIFY COLUMN type ENUM('Enhancement','Bug','Change Request','Chore','Spike') DEFAULT 'Enhancement'`).catch(() => {})
  // Reconcile projects.status with the API (it accepted 'In Progress' but the column ENUM did not).
  await pool.query(`ALTER TABLE projects MODIFY COLUMN status ENUM('Active','In Progress','On Hold','Completed','Cancelled') DEFAULT 'Active'`).catch(() => {})
  // Model is a free-text label (not an ENUM) so new Kiro models never need a migration.
  await pool.query(`ALTER TABLE tasks MODIFY COLUMN model VARCHAR(100) DEFAULT 'Auto'`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD COLUMN plan TEXT`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD COLUMN done TEXT`).catch(() => {})
  // Persisted work-task timing so actual_hours survives a new Kiro session and
  // resumes without inventing a start or counting idle/blocked time.
  // started_at = first time the task went In Progress; work_started_at = the
  // current running interval's start (NULL when not actively being worked);
  // accumulated_seconds = measured work time banked across closed intervals.
  await pool.query(`ALTER TABLE tasks ADD COLUMN started_at DATETIME NULL`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD COLUMN work_started_at DATETIME NULL`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD COLUMN accumulated_seconds INT NOT NULL DEFAULT 0`).catch(() => {})
  await pool.query(`ALTER TABLE projects ADD COLUMN site_id INT`).catch(() => {})
  await pool.query(`ALTER TABLE projects ADD INDEX idx_site_id (site_id)`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD COLUMN work_id INT`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE SET NULL`).catch(() => {})
  await pool.query(`ALTER TABLE tasks ADD INDEX idx_work_id (work_id)`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS projects (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, description TEXT, status ENUM('Active','In Progress','On Hold','Completed','Cancelled') DEFAULT 'Active', shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'XS', site_id INT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, INDEX idx_site_id (site_id))`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS works (id INT AUTO_INCREMENT PRIMARY KEY, project_id INT NOT NULL, name VARCHAR(255) NOT NULL, description TEXT, status ENUM('Backlog','In Progress','In Review','Done','Cancelled') DEFAULT 'Backlog', priority ENUM('Low','Medium','High','Critical') DEFAULT 'Medium', lead VARCHAR(100), shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'M', sort_order INT DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE, INDEX idx_project_id (project_id))`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS releases (id INT AUTO_INCREMENT PRIMARY KEY, project_id INT NOT NULL, version VARCHAR(50) NOT NULL, name VARCHAR(255), description TEXT, release_date DATE, status ENUM('Planning','In Progress','Released') DEFAULT 'Planning', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS tasks (id INT AUTO_INCREMENT PRIMARY KEY, project_id INT NOT NULL, work_id INT, release_id INT, title VARCHAR(255) NOT NULL, description TEXT, plan TEXT, done TEXT, type ENUM('Enhancement','Bug','Change Request','Chore','Spike') DEFAULT 'Enhancement', status ENUM('Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled') DEFAULT 'Idea', priority ENUM('Low','Medium','High','Critical') DEFAULT 'Medium', shirt_size ENUM('XS','S','M','L','XL') DEFAULT 'S', assignee VARCHAR(255), phase INT, sort_order INT DEFAULT 0, impact INT, effort INT, est_hours DECIMAL(10,2), actual_hours DECIMAL(10,2), model VARCHAR(100), checklist JSON, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE, FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE SET NULL, FOREIGN KEY (release_id) REFERENCES releases(id) ON DELETE SET NULL, INDEX idx_project_id (project_id), INDEX idx_work_id (work_id), INDEX idx_status (status))`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS comments (id INT AUTO_INCREMENT PRIMARY KEY, task_id INT NOT NULL, user_name VARCHAR(100), message TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE, INDEX idx_task_id (task_id))`).catch(() => {})
  await pool.query(`CREATE TABLE IF NOT EXISTS project_templates (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL UNIQUE, description TEXT, works JSON NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`).catch(() => {})
}

async function recalcProjectShirt(pool, projectId) {
  const [tasks] = await pool.query('SELECT shirt_size FROM tasks WHERE project_id = ?', [projectId])
  const score = tasks.reduce((sum, t) => sum + (PT_SHIRT_WEIGHTS[t.shirt_size] ?? 3), 0)
  await pool.query('UPDATE projects SET shirt_size = ? WHERE id = ?', [PT_SHIRT_LABEL(score), projectId])
}

export default function projectTrackerRoutes(pools) {
  const r = Router()
  const pt = () => getPool(pools, 'tex7275_ProjectTracker')
  const authPool = () => getPool(pools, 'Auth')

  // Run migrations once at startup
  ensureProjectTracker(pt()).catch(() => {})

  // Model options: curated base list unioned with values already used on tasks.
  // New Kiro models appear automatically — no schema change, no code edit.
  r.get('/pt/models', requireAuth, async (req, res) => {
    try {
      const [rows] = await pt().query(`SELECT DISTINCT model FROM tasks WHERE model IS NOT NULL AND model <> ''`)
      const used = rows.map(row => row.model)
      const merged = [...new Set([...PT_BASE_MODELS, ...used])]
      const rest = merged.filter(m => m !== 'Auto').sort((a, b) => a.localeCompare(b))
      res.json(['Auto', ...rest])
    } catch (err) {
      sendError(res, err)
    }
  })

  // Projects
  r.get('/pt/projects', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id
      // If site_id is provided, show projects for that site OR projects with no site_id assigned
      // This allows viewing all projects when filtering by site, including unassigned ones
      const where = site_id ? 'WHERE (p.site_id = ? OR p.site_id IS NULL)' : ''
      const params = site_id ? [site_id] : []
      const [rows] = await pt().query(`SELECT p.*, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Done') AS done_count, (SELECT COUNT(*) FROM releases r WHERE r.project_id = p.id) AS release_count FROM projects p ${where} ORDER BY p.created_at DESC`, params)
      res.json(rows)
    } catch (err) {
      sendError(res, err)
    }
  })

  r.post('/pt/projects', requireAuth, async (req, res) => {
    const name = vStr(req.body.name, 255, true)
    const description = vStr(req.body.description, 2000)
    const status = vEnum(req.body.status, ['Active','In Progress','On Hold','Completed','Cancelled']) ?? 'Active'
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    if (!name) return res.status(400).json({ error: 'Name required' })
    try {
      const [result] = await pt().query('INSERT INTO projects (name, description, status, site_id) VALUES (?, ?, ?, ?)', [name, description, status, site_id])
      logActivity(authPool(), { siteId: site_id, userId: req.user?.id, action: 'project_created', entityType: 'project', entityId: result.insertId, message: `Project "${name}" created` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/pt/projects/:id', requireAuth, async (req, res) => {
    const name = vStr(req.body.name, 255, true)
    const description = vStr(req.body.description, 2000)
    const status = vEnum(req.body.status, ['Active','In Progress','On Hold','Completed','Cancelled']) ?? 'Active'
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    if (!name) return res.status(400).json({ error: 'Name required' })
    try {
      await pt().query('UPDATE projects SET name=?, description=?, status=?, site_id=? WHERE id=?', [name, description, status, site_id, req.params.id])
      logActivity(authPool(), { siteId: site_id, userId: req.user?.id, action: 'project_updated', entityType: 'project', entityId: parseInt(req.params.id), message: `Project "${name}" updated (${status})` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/pt/projects/:id', requireAuth, async (req, res) => {
    try { await pt().query('DELETE FROM projects WHERE id=?', [req.params.id]); res.json({ ok: true }) }
    catch (err) { sendError(res, err) }
  })

  // Tasks
  r.get('/pt/tasks', requireAuth, async (req, res) => {
    const { project_id, release_id, status, type, site_id } = req.query
    const where = []; const params = []
    if (project_id) { where.push('t.project_id = ?'); params.push(project_id) }
    if (release_id) { where.push('t.release_id = ?'); params.push(release_id) }
    if (status) { where.push('t.status = ?'); params.push(status) }
    if (type) { where.push('t.type = ?'); params.push(type) }
    if (site_id) { where.push('p.site_id = ?'); params.push(site_id) }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
    try {
      // LEFT JOIN the parent project so every task carries its project_name,
      // regardless of the active-site filter on the client.
      const [rows] = await pt().query(
        `SELECT t.*, p.name AS project_name FROM tasks t LEFT JOIN projects p ON p.id = t.project_id ${whereSql} ORDER BY t.created_at DESC`,
        params
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  r.post('/pt/tasks', requireAuth, async (req, res) => {
    const project_id = vInt(req.body.project_id, 1)
    const release_id = req.body.release_id ? vInt(req.body.release_id, 1) : null
    const title = vStr(req.body.title, 255, true)
    const description = vStr(req.body.description, 2000)
    const plan = vStr(req.body.plan, 5000)
    const done = vStr(req.body.done, 5000)
    const type = vEnum(req.body.type, ['Enhancement','Bug','Change Request','Chore','Spike']) ?? 'Enhancement'
    const status = vEnum(req.body.status, ['Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled']) ?? 'Idea'
    const priority = vEnum(req.body.priority, ['Low','Medium','High','Critical']) ?? 'Medium'
    const shirt_size = vEnum(req.body.shirt_size, ['XS','S','M','L','XL']) ?? 'S'
    // Default assignee to 'Eric' when the caller leaves it blank — the creation
    // steering treats Eric as the default owner, but older scripts omitted the
    // field and stored "" / null. Enforce it here so it's never empty.
    const assignee = vStr(req.body.assignee, 100) || 'Eric'
    const phase = req.body.phase ? vInt(req.body.phase, 1, 10) : null
    const sort_order = vInt(req.body.sort_order, 0) || 0
    const impact = req.body.impact ? vInt(req.body.impact, 1, 5) : null
    const effort = req.body.effort ? vInt(req.body.effort, 1, 5) : null
    const est_hours = req.body.est_hours != null && req.body.est_hours !== '' ? vFloat(req.body.est_hours, 0) : null
    const actual_hours = req.body.actual_hours != null && req.body.actual_hours !== '' ? vFloat(req.body.actual_hours, 0) : null
    const model = vStr(req.body.model, 100) || 'Auto'
    if (!project_id || !title) return res.status(400).json({ error: 'project_id and title required' })
    try {
      const [result] = await pt().query('INSERT INTO tasks (project_id, release_id, title, description, plan, done, type, status, priority, shirt_size, assignee, phase, sort_order, impact, effort, est_hours, actual_hours, model) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [project_id, release_id, title, description, plan, done, type, status, priority, shirt_size, assignee, phase, sort_order, impact, effort, est_hours, actual_hours, model])
      await recalcProjectShirt(pt(), project_id)
      logActivity(authPool(), { userId: req.user?.id, action: 'task_created', entityType: 'task', entityId: result.insertId, message: `Task "${title}" created` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/pt/tasks/:id', requireAuth, async (req, res) => {
    const project_id = vInt(req.body.project_id, 1)
    const release_id = req.body.release_id ? vInt(req.body.release_id, 1) : null
    const title = vStr(req.body.title, 255, true)
    const description = vStr(req.body.description, 2000)
    const plan = vStr(req.body.plan, 5000)
    const done = vStr(req.body.done, 5000)
    const type = vEnum(req.body.type, ['Enhancement','Bug','Change Request','Chore','Spike']) ?? 'Enhancement'
    const status = vEnum(req.body.status, ['Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled']) ?? 'Backlog'
    const priority = vEnum(req.body.priority, ['Low','Medium','High','Critical']) ?? 'Medium'
    const shirt_size = vEnum(req.body.shirt_size, ['XS','S','M','L','XL']) ?? 'S'
    const assignee = vStr(req.body.assignee, 100)
    const phase = req.body.phase ? vInt(req.body.phase, 1, 10) : null
    const sort_order = vInt(req.body.sort_order, 0) || 0
    const impact = req.body.impact ? vInt(req.body.impact, 1, 5) : null
    const effort = req.body.effort ? vInt(req.body.effort, 1, 5) : null
    const est_hours = req.body.est_hours != null && req.body.est_hours !== '' ? vFloat(req.body.est_hours, 0) : null
    const actual_hours = req.body.actual_hours != null && req.body.actual_hours !== '' ? vFloat(req.body.actual_hours, 0) : null
    const model = req.body.model != null && req.body.model !== '' ? vStr(req.body.model, 100) : null
    const checklist = req.body.checklist ? JSON.stringify(req.body.checklist) : null
    if (!title) return res.status(400).json({ error: 'Title required' })
    try {
      await pt().query('UPDATE tasks SET project_id=?, release_id=?, title=?, description=?, plan=?, done=?, type=?, status=?, priority=?, shirt_size=?, assignee=?, phase=?, sort_order=?, impact=?, effort=?, est_hours=?, actual_hours=?, model=COALESCE(?, model), checklist=? WHERE id=?', [project_id, release_id, title, description, plan, done, type, status, priority, shirt_size, assignee, phase, sort_order, impact, effort, est_hours, actual_hours, model, checklist, req.params.id])
      await recalcProjectShirt(pt(), project_id)
      if (status === 'Done') {
        logActivity(authPool(), { userId: req.user?.id, action: 'task_completed', entityType: 'task', entityId: parseInt(req.params.id), message: `Task #${req.params.id} "${title}" marked Done` })
      } else {
        logActivity(authPool(), { userId: req.user?.id, action: 'task_updated', entityType: 'task', entityId: parseInt(req.params.id), message: `Task #${req.params.id} "${title}" → ${status}` })
      }
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Lightweight progress update — used by the "work tasks" flow to record
  // measured execution time and status without resending the whole task body.
  r.put('/pt/tasks/:id/progress', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999)
      // Validate the task exists before any timing math, so a stale/wrong id
      // fails cleanly instead of silently updating nothing.
      const [[task]] = await pt().query(
        'SELECT id, status, started_at, work_started_at, accumulated_seconds FROM tasks WHERE id = ?', [id]
      )
      if (!task) return res.status(404).json({ error: 'Task not found' })

      let nextStatus = null
      if (req.body.status !== undefined) {
        nextStatus = vEnum(req.body.status, ['Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled'])
        if (!nextStatus) return res.status(400).json({ error: 'invalid status' })
      }

      const fields = []
      const params = []
      const wasRunning = !!task.work_started_at

      // ── Timing state machine (decisions in routes/taskTiming.js) ──────────
      // All elapsed math uses the DATABASE clock (NOW()/TIMESTAMPDIFF) — never the
      // JS/client clock — so server/client clock skew can't corrupt the total.
      const plan = planTimingTransition(wasRunning, nextStatus)
      if (nextStatus) {
        if (plan.anchor) fields.push('work_started_at = NOW()')
        if (plan.setStartedAt) fields.push('started_at = COALESCE(started_at, NOW())')
        if (plan.bank) {
          fields.push('accumulated_seconds = accumulated_seconds + GREATEST(0, TIMESTAMPDIFF(SECOND, work_started_at, NOW()))')
          fields.push('work_started_at = NULL')
        }
        fields.push('status = ?'); params.push(nextStatus)
      }

      // actual_hours: an explicit value always wins (manual override / backfill).
      // On Done with no explicit value, derive it from measured time AFTER the
      // final interval is banked below.
      let explicitActual = null
      if (req.body.actual_hours !== undefined && req.body.actual_hours !== '' && req.body.actual_hours !== null) {
        explicitActual = vFloat(req.body.actual_hours, 0)
        fields.push('actual_hours = ?'); params.push(explicitActual)
      }

      if (req.body.done !== undefined) { fields.push('done = ?'); params.push(vStr(req.body.done, 5000)) }

      if (!fields.length) return res.status(400).json({ error: 'No valid fields to update' })
      params.push(id)
      await pt().query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`, params)

      // Derive measured actual_hours on Done when none was supplied (the final
      // interval is already banked into accumulated_seconds by the update above).
      let actualHours = explicitActual
      if (plan.deriveActualOnDone && explicitActual === null) {
        const [[row]] = await pt().query('SELECT accumulated_seconds FROM tasks WHERE id = ?', [id])
        actualHours = measuredActualHours(row.accumulated_seconds)
        await pt().query('UPDATE tasks SET actual_hours = ? WHERE id = ?', [actualHours, id])
      }

      const isDone = nextStatus === 'Done'
      logActivity(authPool(), {
        userId: req.user?.id,
        action: isDone ? 'task_completed' : 'task_updated',
        entityType: 'task',
        entityId: id,
        message: isDone
          ? `Task #${id} marked Done${actualHours != null ? ` (${actualHours}h actual)` : ''}`
          : `Task #${id} -> ${nextStatus || 'progress updated'}`
      })

      // Return timing state so a later session can resume without guessing.
      const [[fresh]] = await pt().query(
        'SELECT status, started_at, work_started_at, accumulated_seconds, actual_hours FROM tasks WHERE id = ?', [id]
      )
      res.json({ ok: true, timing: {
        status: fresh.status,
        started_at: fresh.started_at,
        running: !!fresh.work_started_at,
        accumulated_seconds: Number(fresh.accumulated_seconds || 0),
        actual_hours: fresh.actual_hours,
      } })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/pt/tasks/:id', requireAuth, async (req, res) => {
    try {
      const [[task]] = await pt().query('SELECT project_id FROM tasks WHERE id=?', [req.params.id])
      await pt().query('DELETE FROM tasks WHERE id=?', [req.params.id])
      if (task) await recalcProjectShirt(pt(), task.project_id)
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Releases
  r.get('/pt/releases', requireAuth, async (req, res) => {
    const { project_id, site_id } = req.query
    const where = []; const params = []
    if (project_id) { where.push('r.project_id = ?'); params.push(project_id) }
    if (site_id) { where.push('p.site_id = ?'); params.push(site_id) }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
    try {
      const [rows] = await pt().query(`SELECT r.*, (SELECT COUNT(*) FROM tasks t WHERE t.release_id = r.id) AS task_count, (SELECT COUNT(*) FROM tasks t WHERE t.release_id = r.id AND t.status = 'Done') AS done_count FROM releases r LEFT JOIN projects p ON p.id = r.project_id ${whereSql} ORDER BY r.created_at DESC`, params)
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  r.post('/pt/releases', requireAuth, async (req, res) => {
    const project_id = vInt(req.body.project_id, 1)
    const version = vStr(req.body.version, 50, true)
    const name = vStr(req.body.name, 255)
    const description = vStr(req.body.description, 2000)
    const release_date = req.body.release_date || null
    const status = vEnum(req.body.status, ['Planning','In Progress','Released']) ?? 'Planning'
    const release_notes = vStr(req.body.release_notes, 5000)
    if (!project_id || !version) return res.status(400).json({ error: 'project_id and version required' })
    try {
      // Guard against a duplicate version within the same project.
      const [dup] = await pt().query('SELECT id FROM releases WHERE project_id = ? AND version = ?', [project_id, version])
      if (dup.length) return res.status(409).json({ error: `Version ${version} already exists for this project` })
      const [result] = await pt().query('INSERT INTO releases (project_id, version, name, description, release_date, status, release_notes) VALUES (?,?,?,?,?,?,?)', [project_id, version, name, description, release_date, status, release_notes])
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.put('/pt/releases/:id', requireAuth, async (req, res) => {
    const version = vStr(req.body.version, 50, true)
    const name = vStr(req.body.name, 255)
    const description = vStr(req.body.description, 2000)
    const release_date = req.body.release_date || null
    const status = vEnum(req.body.status, ['Planning','In Progress','Released']) ?? 'Planning'
    const release_notes = vStr(req.body.release_notes, 5000)
    if (!version) return res.status(400).json({ error: 'Version required' })
    try {
      await pt().query('UPDATE releases SET version=?, name=?, description=?, release_date=?, status=?, release_notes=? WHERE id=?', [version, name, description, release_date, status, release_notes, req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/pt/releases/:id', requireAuth, async (req, res) => {
    try {
      await pt().query('DELETE FROM releases WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Comments on tasks
  r.get('/pt/tasks/:id/comments', requireAuth, async (req, res) => {
    try {
      const [rows] = await pt().query('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at ASC', [req.params.id])
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  r.post('/pt/tasks/:id/comments', requireAuth, async (req, res) => {
    const message = vStr(req.body.message, 2000, true)
    if (!message) return res.status(400).json({ error: 'Message required' })
    const user_name = req.user?.name || req.body.user_name || 'Anonymous'
    try {
      const [result] = await pt().query('INSERT INTO comments (task_id, user_name, message) VALUES (?,?,?)', [req.params.id, user_name, message])
      logActivity(authPool(), { userId: req.user?.id, action: 'comment_added', entityType: 'task', entityId: parseInt(req.params.id), message: `Comment on task #${req.params.id}: "${message.slice(0, 60)}"` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/pt/comments/:id', requireAuth, async (req, res) => {
    try {
      await pt().query('DELETE FROM comments WHERE id = ?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Bulk import ideas
  r.post('/pt/tasks/bulk', requireAuth, async (req, res) => {
    const { ideas, project_id, model } = req.body
    if (!Array.isArray(ideas) || !ideas.length) return res.status(400).json({ error: 'ideas array required' })
    try {
      const pid = project_id ? vInt(project_id, 1) : null
      const mdl = model || 'Auto'
      for (const title of ideas) {
        const t = title.trim()
        if (!t) continue
        // Support "idea text | Model Name" syntax
        let taskTitle = t
        let taskModel = mdl
        if (t.includes('|')) {
          const parts = t.split('|')
          taskTitle = parts[0].trim()
          taskModel = parts[1].trim() || mdl
        }
        await pt().query(
          'INSERT INTO tasks (project_id, title, type, status, priority, shirt_size, assignee, model) VALUES (?,?,?,?,?,?,?,?)',
          [pid, taskTitle, 'Enhancement', 'Idea', 'Medium', 'S', 'Eric', taskModel]
        )
      }
      logActivity(authPool(), { userId: req.user?.id, action: 'bulk_import', entityType: 'task', message: `Imported ${ideas.length} ideas` })
      res.json({ ok: true, count: ideas.length })
    } catch (err) { sendError(res, err) }
  })

  // Bulk update tasks (Task 581)
  r.put('/pt/tasks/bulk-update', requireAuth, async (req, res) => {
    const { taskIds, updates } = req.body
    if (!Array.isArray(taskIds) || !taskIds.length) return res.status(400).json({ error: 'taskIds array required' })
    if (!updates || typeof updates !== 'object') return res.status(400).json({ error: 'updates object required' })
    
    try {
      const updateFields = []
      const updateParams = []
      
      // Validate and prepare update fields
      if (updates.status) {
        const status = vEnum(updates.status, ['Idea','Backlog','In Progress','In Review','Done','Cancelled'])
        if (status) {
          updateFields.push('status = ?')
          updateParams.push(status)
        }
      }
      if (updates.priority) {
        const priority = vEnum(updates.priority, ['Low','Medium','High','Critical'])
        if (priority) {
          updateFields.push('priority = ?')
          updateParams.push(priority)
        }
      }
      if (updates.assignee !== undefined) {
        const assignee = vStr(updates.assignee, 100)
        updateFields.push('assignee = ?')
        updateParams.push(assignee)
      }
      if (updates.shirt_size) {
        const shirt_size = vEnum(updates.shirt_size, ['XS','S','M','L','XL'])
        if (shirt_size) {
          updateFields.push('shirt_size = ?')
          updateParams.push(shirt_size)
        }
      }
      if (updates.type) {
        const type = vEnum(updates.type, ['Enhancement','Bug','Change Request'])
        if (type) {
          updateFields.push('type = ?')
          updateParams.push(type)
        }
      }
      
      if (!updateFields.length) return res.status(400).json({ error: 'No valid updates provided' })
      
      // Get affected project IDs for recalculation
      const [affectedTasks] = await pt().query(
        `SELECT DISTINCT project_id FROM tasks WHERE id IN (${taskIds.map(() => '?').join(',')})`,
        taskIds
      )
      const projectIds = [...new Set(affectedTasks.map(t => t.project_id))]
      
      // Perform bulk update
      const updateSql = `UPDATE tasks SET ${updateFields.join(', ')} WHERE id IN (${taskIds.map(() => '?').join(',')})`
      await pt().query(updateSql, [...updateParams, ...taskIds])
      
      // Recalculate project shirt sizes
      for (const projectId of projectIds) {
        await recalcProjectShirt(pt(), projectId)
      }
      
      logActivity(authPool(), { userId: req.user?.id, action: 'bulk_update', entityType: 'task', message: `Bulk updated ${taskIds.length} tasks: ${Object.keys(updates).join(', ')}` })
      res.json({ ok: true, updated: taskIds.length })
    } catch (err) { sendError(res, err) }
  })

  // Analysis
  r.get('/pt/analysis', requireAuth, async (req, res) => {
    try {
      const site_id = req.query.site_id
      const siteJoin = site_id ? 'JOIN projects p ON t.project_id = p.id' : ''
      const siteWhere = site_id ? 'WHERE p.site_id = ?' : ''
      const projWhere = site_id ? 'WHERE site_id = ?' : ''
      const params = site_id ? [site_id] : []

      const [tasksByStatus] = await pt().query(`SELECT t.status, COUNT(*) as cnt FROM tasks t ${siteJoin} ${siteWhere} GROUP BY t.status`, params)
      const [tasksByType] = await pt().query(`SELECT t.type, COUNT(*) as cnt FROM tasks t ${siteJoin} ${siteWhere} GROUP BY t.type`, params)
      const [tasksByPriority] = await pt().query(`SELECT t.priority, COUNT(*) as cnt FROM tasks t ${siteJoin} ${siteWhere} GROUP BY t.priority`, params)
      const [tasksByShirt] = await pt().query(`SELECT t.shirt_size, COUNT(*) as cnt FROM tasks t ${siteJoin} ${siteWhere} GROUP BY t.shirt_size`, params)
      const [projectStats] = await pt().query(`SELECT status, COUNT(*) as cnt FROM projects ${projWhere} GROUP BY status`, params)
      const [releaseStats] = await pt().query(`SELECT p.name, COUNT(r.id) as releases FROM releases r JOIN projects p ON r.project_id = p.id ${site_id ? 'WHERE p.site_id = ?' : ''} GROUP BY p.name`, params)
      const [projectsWithShirt] = await pt().query(`SELECT p.*, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Done') AS done_count FROM projects p ${projWhere} ORDER BY p.name`, params)

      // Velocity: tasks completed per week (last 12 weeks)
      const velocitySql = site_id
        ? `SELECT YEARWEEK(t.updated_at, 1) as yw, COUNT(*) as cnt FROM tasks t JOIN projects p ON t.project_id = p.id WHERE t.status = 'Done' AND p.site_id = ? AND t.updated_at >= DATE_SUB(NOW(), INTERVAL 12 WEEK) GROUP BY yw ORDER BY yw`
        : `SELECT YEARWEEK(updated_at, 1) as yw, COUNT(*) as cnt FROM tasks WHERE status = 'Done' AND updated_at >= DATE_SUB(NOW(), INTERVAL 12 WEEK) GROUP BY yw ORDER BY yw`
      const [velocity] = await pt().query(velocitySql, site_id ? [site_id] : [])

      // Estimate (human) vs actual (AI) hours, over completed+timed tasks only
      // (actual_hours is only recorded when a task is worked via #work-tasks).
      const [hoursByProject] = await pt().query(
        `SELECT p.id AS project_id, p.name,
                ROUND(SUM(t.est_hours), 2)    AS est,
                ROUND(SUM(t.actual_hours), 2) AS actual,
                COUNT(*)                      AS tasks
         FROM projects p JOIN tasks t ON t.project_id = p.id
         WHERE t.status = 'Done' AND t.actual_hours IS NOT NULL ${site_id ? 'AND p.site_id = ?' : ''}
         GROUP BY p.id, p.name HAVING actual > 0 ORDER BY p.name`,
        site_id ? [site_id] : []
      )
      const totalEst = hoursByProject.reduce((s, r) => s + Number(r.est || 0), 0)
      const totalActual = hoursByProject.reduce((s, r) => s + Number(r.actual || 0), 0)
      const hours = {
        byProject: hoursByProject.map(r => ({ project_id: r.project_id, name: r.name, est: Number(r.est || 0), actual: Number(r.actual || 0), tasks: Number(r.tasks) })),
        totalEst: Math.round(totalEst * 100) / 100,
        totalActual: Math.round(totalActual * 100) / 100,
        // ratio of AI actual to human estimate (e.g. 0.1 = AI took 10% of the human estimate)
        ratio: totalEst > 0 ? Math.round((totalActual / totalEst) * 1000) / 1000 : null,
      }

      res.json({ tasksByStatus, tasksByType, tasksByPriority, tasksByShirt, projectStats, releaseStats, projectsWithShirt, velocity, hours })
    } catch (err) { sendError(res, err) }
  })

  // ── Weekly Digest ─────────────────────────────────────────────────────────────
  r.get('/pt/weekly-digest', requireAuth, async (req, res) => {
    const site_id = req.query.site_id
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 7, 1), 90) // validated int, safe to interpolate
    try {
      const siteJoin = site_id ? 'JOIN projects p ON t.project_id = p.id' : ''
      const siteWhere = site_id ? 'WHERE p.site_id = ?' : ''
      const params = site_id ? [site_id] : []

      // Tasks completed this week
      const [completed] = await pt().query(
        `SELECT t.id, t.title, t.status, t.shirt_size, t.project_id, t.updated_at FROM tasks t ${siteJoin} ${site_id ? 'WHERE p.site_id = ? AND' : 'WHERE'} t.status = 'Done' AND t.updated_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY) ORDER BY t.updated_at DESC`,
        params
      )

      // Tasks created this week
      const [created] = await pt().query(
        `SELECT t.id, t.title, t.status, t.shirt_size, t.project_id, t.created_at FROM tasks t ${siteJoin} ${site_id ? 'WHERE p.site_id = ? AND' : 'WHERE'} t.created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY) ORDER BY t.created_at DESC`,
        params
      )

      // Projects progressed (any task updated this week)
      const [progressed] = await pt().query(
        `SELECT DISTINCT p.id, p.name, p.status, p.shirt_size, (SELECT COUNT(*) FROM tasks t2 WHERE t2.project_id = p.id) as task_count, (SELECT COUNT(*) FROM tasks t2 WHERE t2.project_id = p.id AND t2.status = 'Done') as done_count FROM projects p JOIN tasks t ON t.project_id = p.id WHERE t.updated_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY) ${site_id ? 'AND p.site_id = ?' : ''} ORDER BY p.name`,
        params
      )

      // Ideas added this week
      const [ideas] = await pt().query(
        `SELECT t.id, t.title, t.project_id, t.created_at FROM tasks t ${siteJoin} ${site_id ? 'WHERE p.site_id = ? AND' : 'WHERE'} t.status = 'Idea' AND t.created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY) ORDER BY t.created_at DESC`,
        params
      )

      // Tasks completed in the PRIOR window (last week), so the Last Week KPI can
      // drill down to its rows, not just show a count (#2815).
      const [completedLastWeek] = await pt().query(
        `SELECT t.id, t.title, t.status, t.shirt_size, t.project_id, t.updated_at FROM tasks t ${siteJoin} ${site_id ? 'WHERE p.site_id = ? AND' : 'WHERE'} t.status = 'Done' AND t.updated_at >= DATE_SUB(NOW(), INTERVAL ${days * 2} DAY) AND t.updated_at < DATE_SUB(NOW(), INTERVAL ${days} DAY) ORDER BY t.updated_at DESC`,
        params
      )

      // Velocity comparison (this week vs last week)
      const [thisWeek] = await pt().query(
        `SELECT COUNT(*) as cnt FROM tasks t ${siteJoin} ${site_id ? 'WHERE p.site_id = ? AND' : 'WHERE'} t.status = 'Done' AND t.updated_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)`,
        params
      )
      const [lastWeek] = await pt().query(
        `SELECT COUNT(*) as cnt FROM tasks t ${siteJoin} ${site_id ? 'WHERE p.site_id = ? AND' : 'WHERE'} t.status = 'Done' AND t.updated_at >= DATE_SUB(NOW(), INTERVAL ${days * 2} DAY) AND t.updated_at < DATE_SUB(NOW(), INTERVAL ${days} DAY)`,
        params
      )

      res.json({
        completed,
        completedLastWeek,
        created,
        progressed,
        ideas,
        velocity: { thisWeek: thisWeek[0]?.cnt || 0, lastWeek: lastWeek[0]?.cnt || 0 },
        days,
      })
    } catch (err) { sendError(res, err) }
  })

  // ── AI Task Size Estimation ───────────────────────────────────────────────────
  r.post('/pt/suggest-size', requireAuth, async (req, res) => {
    const title = vStr(req.body.title, 255)
    const description = vStr(req.body.description, 2000)
    if (!title) return res.status(400).json({ error: 'Title required' })
    try {
      // Find completed tasks with actual hours to build estimation model
      const [doneTasks] = await pt().query(
        `SELECT title, shirt_size, est_hours, actual_hours FROM tasks WHERE status = 'Done' AND shirt_size IS NOT NULL ORDER BY created_at DESC LIMIT 200`
      )

      // Simple heuristic: score based on title length, keywords, and similar task patterns
      const text = `${title} ${description || ''}`.toLowerCase()
      let score = 0

      // Length-based scoring
      if (text.length < 30) score += 1
      else if (text.length < 80) score += 2
      else if (text.length < 150) score += 3
      else score += 4

      // Keyword scoring
      const bigWords = ['refactor', 'migration', 'redesign', 'overhaul', 'architecture', 'infrastructure', 'integration', 'comprehensive', 'full', 'complete', 'all pages', 'entire']
      const medWords = ['add', 'create', 'implement', 'build', 'setup', 'configure', 'update', 'improve']
      const smallWords = ['fix', 'typo', 'rename', 'tweak', 'adjust', 'minor', 'small', 'quick', 'simple']

      if (bigWords.some(w => text.includes(w))) score += 3
      if (medWords.some(w => text.includes(w))) score += 1
      if (smallWords.some(w => text.includes(w))) score -= 1

      // Look at similar completed tasks for calibration
      const titleWords = title.toLowerCase().split(/\s+/).filter(w => w.length > 3)
      const similar = doneTasks.filter(t => {
        const tTitle = t.title.toLowerCase()
        return titleWords.some(w => tTitle.includes(w))
      })

      if (similar.length > 0) {
        const sizeScores = { XS: 1, S: 2, M: 3, L: 4, XL: 5 }
        const avgSize = similar.reduce((sum, t) => sum + (sizeScores[t.shirt_size] || 2), 0) / similar.length
        score = Math.round((score + avgSize * 2) / 3)
      }

      // Map score to shirt size
      let suggested
      if (score <= 1) suggested = 'XS'
      else if (score <= 2) suggested = 'S'
      else if (score <= 3) suggested = 'M'
      else if (score <= 4) suggested = 'L'
      else suggested = 'XL'

      // Estimate hours based on completed tasks with same size
      const sameSize = doneTasks.filter(t => t.shirt_size === suggested && t.actual_hours)
      const avgHours = sameSize.length > 0
        ? Math.round(sameSize.reduce((s, t) => s + Number(t.actual_hours), 0) / sameSize.length * 10) / 10
        : null

      res.json({
        suggested,
        confidence: similar.length > 3 ? 'high' : similar.length > 0 ? 'medium' : 'low',
        basedOn: similar.length,
        estimatedHours: avgHours,
        reasoning: similar.length > 0
          ? `Based on ${similar.length} similar completed task${similar.length > 1 ? 's' : ''}`
          : 'Based on task complexity analysis'
      })
    } catch (err) { sendError(res, err) }
  })

  // ── Project Health Score ──────────────────────────────────────────────────────
  r.get('/pt/project-health', requireAuth, async (req, res) => {
    const site_id = req.query.site_id
    try {
      const where = site_id ? 'WHERE p.site_id = ?' : ''
      const params = site_id ? [site_id] : []

      const [projects] = await pt().query(
        `SELECT p.id, p.name, p.status, p.created_at,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Done') as done_tasks,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status IN ('In Progress','In Review')) as active_tasks,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY) AND t.status NOT IN ('Done','Cancelled','Idea')) as stale_tasks,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Done' AND t.updated_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as completed_this_week,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'Done' AND t.updated_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND t.updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY)) as completed_last_week
        FROM projects p WHERE p.status = 'Active' ${site_id ? 'AND p.site_id = ?' : ''}
        ORDER BY p.name`,
        params
      )

      const health = projects.map(p => {
        const total = p.total_tasks || 1
        const progressPct = Math.round((p.done_tasks / total) * 100)
        const stalePct = Math.round(((p.stale_tasks || 0) / Math.max(total - p.done_tasks, 1)) * 100)
        const velocityTrend = p.completed_this_week - (p.completed_last_week || 0)

        // Health score: 0-100
        let score = 70 // base
        score += Math.min(progressPct / 5, 10) // progress bonus (up to +10)
        score -= Math.min(stalePct / 2, 20) // stale penalty (up to -20)
        score += Math.min(velocityTrend * 5, 15) // velocity bonus (up to +15)
        score -= Math.max(-velocityTrend * 3, 0) // velocity penalty
        if (p.active_tasks > 0) score += 5 // activity bonus
        score = Math.max(0, Math.min(100, Math.round(score)))

        return {
          id: p.id,
          name: p.name,
          score,
          progressPct,
          staleTasks: p.stale_tasks || 0,
          velocityTrend,
          totalTasks: p.total_tasks,
          doneTasks: p.done_tasks,
          activeTasks: p.active_tasks,
        }
      })

      res.json(health)
    } catch (err) { sendError(res, err) }
  })

  // ── Built-in Starter Presets (hardcoded) ──────────────────────────────────────
  // Distinct from user-defined DB templates (/pt/templates). These are read-only
  // starter checklists applied to an existing project via /pt/apply-starter.
  r.get('/pt/starter-templates', requireAuth, (req, res) => {
    res.json([
      {
        id: 'new-site-launch',
        name: 'New Site Launch',
        icon: '🚀',
        description: 'Full checklist for launching a new website',
        tasks: [
          { title: 'Domain & hosting setup', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Design system & branding', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 1 },
          { title: 'Core page layouts (Home, About, Contact)', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Navigation & routing', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 2 },
          { title: 'Responsive design pass', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3 },
          { title: 'SEO meta tags & sitemap', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Analytics integration', type: 'Enhancement', priority: 'Medium', shirt_size: 'XS', phase: 3 },
          { title: 'Performance optimization', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 4 },
          { title: 'Cross-browser testing', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 4 },
          { title: 'Launch & DNS cutover', type: 'Enhancement', priority: 'Critical', shirt_size: 'S', phase: 5 },
        ]
      },
      {
        id: 'feature-build',
        name: 'Feature Build',
        icon: '🛠️',
        description: 'Standard feature development workflow',
        tasks: [
          { title: 'Requirements & acceptance criteria', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Technical design & approach', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Database/API changes', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Core implementation', type: 'Enhancement', priority: 'High', shirt_size: 'L', phase: 2 },
          { title: 'UI/UX implementation', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3 },
          { title: 'Error handling & edge cases', type: 'Bug', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Testing & QA', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 4 },
          { title: 'Documentation', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 4 },
          { title: 'Deploy & monitor', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 5 },
        ]
      },
      {
        id: 'bug-fix-sprint',
        name: 'Bug Fix Sprint',
        icon: '🐛',
        description: 'Focused sprint to squash bugs',
        tasks: [
          { title: 'Triage & prioritize bug backlog', type: 'Bug', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Critical bugs (P1)', type: 'Bug', priority: 'Critical', shirt_size: 'M', phase: 1 },
          { title: 'High-priority bugs (P2)', type: 'Bug', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Medium-priority bugs (P3)', type: 'Bug', priority: 'Medium', shirt_size: 'M', phase: 2 },
          { title: 'Regression testing', type: 'Bug', priority: 'High', shirt_size: 'S', phase: 3 },
          { title: 'Deploy fixes', type: 'Bug', priority: 'High', shirt_size: 'XS', phase: 3 },
        ]
      },
      {
        id: 'api-integration',
        name: 'API Integration',
        icon: '🔌',
        description: 'Integrate with a third-party API',
        tasks: [
          { title: 'API documentation review', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Authentication & API keys setup', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Build API client/wrapper', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Data mapping & transformation', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 2 },
          { title: 'Error handling & retries', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Rate limiting & caching', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Integration testing', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 4 },
          { title: 'Monitoring & alerting', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 4 },
        ]
      },
    ])
  })

  // Apply a built-in starter preset to an EXISTING project (adds its tasks)
  r.post('/pt/apply-starter', requireAuth, async (req, res) => {
    const project_id = vInt(req.body.project_id, 1)
    const templateId = req.body.template_id
    if (!project_id || !templateId) return res.status(400).json({ error: 'project_id and template_id required' })

    try {
      // Fetch templates
      const templates = [
        { id: 'new-site-launch', tasks: [
          { title: 'Domain & hosting setup', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Design system & branding', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 1 },
          { title: 'Core page layouts (Home, About, Contact)', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Navigation & routing', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 2 },
          { title: 'Responsive design pass', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3 },
          { title: 'SEO meta tags & sitemap', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Analytics integration', type: 'Enhancement', priority: 'Medium', shirt_size: 'XS', phase: 3 },
          { title: 'Performance optimization', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 4 },
          { title: 'Cross-browser testing', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 4 },
          { title: 'Launch & DNS cutover', type: 'Enhancement', priority: 'Critical', shirt_size: 'S', phase: 5 },
        ]},
        { id: 'feature-build', tasks: [
          { title: 'Requirements & acceptance criteria', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Technical design & approach', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Database/API changes', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Core implementation', type: 'Enhancement', priority: 'High', shirt_size: 'L', phase: 2 },
          { title: 'UI/UX implementation', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 3 },
          { title: 'Error handling & edge cases', type: 'Bug', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Testing & QA', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 4 },
          { title: 'Documentation', type: 'Enhancement', priority: 'Low', shirt_size: 'S', phase: 4 },
          { title: 'Deploy & monitor', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 5 },
        ]},
        { id: 'bug-fix-sprint', tasks: [
          { title: 'Triage & prioritize bug backlog', type: 'Bug', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Critical bugs (P1)', type: 'Bug', priority: 'Critical', shirt_size: 'M', phase: 1 },
          { title: 'High-priority bugs (P2)', type: 'Bug', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Medium-priority bugs (P3)', type: 'Bug', priority: 'Medium', shirt_size: 'M', phase: 2 },
          { title: 'Regression testing', type: 'Bug', priority: 'High', shirt_size: 'S', phase: 3 },
          { title: 'Deploy fixes', type: 'Bug', priority: 'High', shirt_size: 'XS', phase: 3 },
        ]},
        { id: 'api-integration', tasks: [
          { title: 'API documentation review', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Authentication & API keys setup', type: 'Enhancement', priority: 'High', shirt_size: 'S', phase: 1 },
          { title: 'Build API client/wrapper', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 2 },
          { title: 'Data mapping & transformation', type: 'Enhancement', priority: 'Medium', shirt_size: 'M', phase: 2 },
          { title: 'Error handling & retries', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Rate limiting & caching', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 3 },
          { title: 'Integration testing', type: 'Enhancement', priority: 'High', shirt_size: 'M', phase: 4 },
          { title: 'Monitoring & alerting', type: 'Enhancement', priority: 'Medium', shirt_size: 'S', phase: 4 },
        ]},
      ]

      const template = templates.find(t => t.id === templateId)
      if (!template) return res.status(404).json({ error: 'Template not found' })

      let created = 0
      for (let i = 0; i < template.tasks.length; i++) {
        const t = template.tasks[i]
        await pt().query(
          'INSERT INTO tasks (project_id, title, type, status, priority, shirt_size, phase, sort_order) VALUES (?,?,?,?,?,?,?,?)',
          [project_id, t.title, t.type, 'Backlog', t.priority, t.shirt_size, t.phase, i]
        )
        created++
      }
      await recalcProjectShirt(pt(), project_id)
      res.json({ ok: true, created })
    } catch (err) { sendError(res, err) }
  })

  // ── WORK MANAGEMENT (Project → Work → Tasks hierarchy) ────────────────────────

  // Get works for a project
  r.get('/pt/works', requireAuth, async (req, res) => {
    const { project_id } = req.query
    if (!project_id) return res.status(400).json({ error: 'project_id required' })
    try {
      const [rows] = await pt().query(
        `SELECT w.*, 
          (SELECT COUNT(*) FROM tasks t WHERE t.work_id = w.id) AS task_count,
          (SELECT COUNT(*) FROM tasks t WHERE t.work_id = w.id AND t.status = 'Done') AS done_count
        FROM works w 
        WHERE w.project_id = ? 
        ORDER BY w.sort_order ASC, w.created_at ASC`,
        [project_id]
      )
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Create a work item
  r.post('/pt/works', requireAuth, async (req, res) => {
    const project_id = vInt(req.body.project_id, 1)
    const name = vStr(req.body.name, 255, true)
    const description = vStr(req.body.description, 2000)
    const status = vEnum(req.body.status, ['Backlog','In Progress','In Review','Done','Cancelled']) ?? 'Backlog'
    const priority = vEnum(req.body.priority, ['Low','Medium','High','Critical']) ?? 'Medium'
    const lead = vStr(req.body.lead, 100)
    const shirt_size = vEnum(req.body.shirt_size, ['XS','S','M','L','XL']) ?? 'M'
    const sort_order = vInt(req.body.sort_order, 0) || 0
    
    if (!project_id || !name) return res.status(400).json({ error: 'project_id and name required' })
    try {
      const [result] = await pt().query(
        'INSERT INTO works (project_id, name, description, status, priority, lead, shirt_size, sort_order) VALUES (?,?,?,?,?,?,?,?)',
        [project_id, name, description, status, priority, lead, shirt_size, sort_order]
      )
      logActivity(authPool(), { userId: req.user?.id, action: 'work_created', entityType: 'work', entityId: result.insertId, message: `Work "${name}" created in project #${project_id}` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Update a work item
  r.put('/pt/works/:id', requireAuth, async (req, res) => {
    const name = vStr(req.body.name, 255, true)
    const description = vStr(req.body.description, 2000)
    const status = vEnum(req.body.status, ['Backlog','In Progress','In Review','Done','Cancelled']) ?? 'Backlog'
    const priority = vEnum(req.body.priority, ['Low','Medium','High','Critical']) ?? 'Medium'
    const lead = vStr(req.body.lead, 100)
    const shirt_size = vEnum(req.body.shirt_size, ['XS','S','M','L','XL']) ?? 'M'
    const sort_order = vInt(req.body.sort_order, 0) || 0
    
    if (!name) return res.status(400).json({ error: 'Name required' })
    try {
      await pt().query(
        'UPDATE works SET name=?, description=?, status=?, priority=?, lead=?, shirt_size=?, sort_order=? WHERE id=?',
        [name, description, status, priority, lead, shirt_size, sort_order, req.params.id]
      )
      logActivity(authPool(), { userId: req.user?.id, action: 'work_updated', entityType: 'work', entityId: parseInt(req.params.id), message: `Work "${name}" updated (${status})` })
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Delete a work item
  r.delete('/pt/works/:id', requireAuth, async (req, res) => {
    try {
      // Get work details for logging
      const [[work]] = await pt().query('SELECT project_id, name FROM works WHERE id=?', [req.params.id])
      // Orphan tasks (set work_id to NULL)
      await pt().query('UPDATE tasks SET work_id=NULL WHERE work_id=?', [req.params.id])
      // Delete work
      await pt().query('DELETE FROM works WHERE id=?', [req.params.id])
      if (work) {
        logActivity(authPool(), { userId: req.user?.id, action: 'work_deleted', entityType: 'work', entityId: parseInt(req.params.id), message: `Work "${work.name}" deleted` })
      }
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // ── PROJECT TEMPLATES ──────────────────────────────────────────────────────────

  // Get all templates
  r.get('/pt/templates', requireAuth, async (req, res) => {
    try {
      const [rows] = await pt().query('SELECT * FROM project_templates ORDER BY name ASC')
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Create a new template
  r.post('/pt/templates', requireAuth, async (req, res) => {
    const name = vStr(req.body.name, 255, true)
    const description = vStr(req.body.description, 2000)
    const works = req.body.works
    
    if (!name || !Array.isArray(works) || !works.length) {
      return res.status(400).json({ error: 'name and works array required' })
    }
    
    try {
      const [result] = await pt().query(
        'INSERT INTO project_templates (name, description, works) VALUES (?,?,?)',
        [name, description, JSON.stringify(works)]
      )
      logActivity(authPool(), { userId: req.user?.id, action: 'template_created', entityType: 'template', entityId: result.insertId, message: `Template "${name}" created with ${works.length} work items` })
      res.json({ ok: true, id: result.insertId })
    } catch (err) { sendError(res, err) }
  })

  // Delete a template
  r.delete('/pt/templates/:id', requireAuth, async (req, res) => {
    try {
      await pt().query('DELETE FROM project_templates WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Apply template to create project with works and tasks
  r.post('/pt/apply-template', requireAuth, async (req, res) => {
    const project_name = vStr(req.body.project_name, 255, true)
    const project_description = vStr(req.body.project_description, 2000)
    const template_id = vInt(req.body.template_id, 1)
    const site_id = req.body.site_id ? vInt(req.body.site_id, 1) : null
    
    if (!project_name || !template_id) {
      return res.status(400).json({ error: 'project_name and template_id required' })
    }
    
    try {
      // Get template
      const [[template]] = await pt().query('SELECT works FROM project_templates WHERE id=?', [template_id])
      if (!template) return res.status(404).json({ error: 'Template not found' })
      
      const templateWorks = JSON.parse(template.works)
      
      // Create project
      const [projectResult] = await pt().query(
        'INSERT INTO projects (name, description, status, site_id) VALUES (?,?,?,?)',
        [project_name, project_description, 'Active', site_id]
      )
      const projectId = projectResult.insertId
      
      // Create works and tasks
      let totalTasks = 0
      for (const work of templateWorks) {
        const [workResult] = await pt().query(
          'INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES (?,?,?,?,?,?,?)',
          [projectId, work.name, work.description || '', 'Backlog', work.priority || 'Medium', work.shirt_size || 'M', work.sort_order || 0]
        )
        const workId = workResult.insertId
        
        // Create tasks for this work
        if (Array.isArray(work.tasks) && work.tasks.length > 0) {
          for (let i = 0; i < work.tasks.length; i++) {
            const task = work.tasks[i]
            await pt().query(
              'INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) VALUES (?,?,?,?,?,?,?,?,?)',
              [projectId, workId, task.title, task.description || '', task.type || 'Enhancement', 'Backlog', task.priority || 'Medium', task.shirt_size || 'S', i]
            )
            totalTasks++
          }
        }
      }
      
      await recalcProjectShirt(pt(), projectId)
      logActivity(authPool(), { siteId: site_id, userId: req.user?.id, action: 'project_from_template', entityType: 'project', entityId: projectId, message: `Project "${project_name}" created from template with ${templateWorks.length} works and ${totalTasks} tasks` })
      
      res.json({ ok: true, projectId, worksCreated: templateWorks.length, tasksCreated: totalTasks })
    } catch (err) { sendError(res, err) }
  })

  // ── Idea Bucket (per-site, persistent) ──────────────────────────────────────
  r.get('/pt/idea-bucket', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.site_id, 1)
      if (!siteId) return res.json([])
      const [rows] = await pt().query('SELECT * FROM idea_bucket_items WHERE site_id = ? ORDER BY sort_order, id', [siteId])
      res.json(rows)
    } catch (err) { sendError(res, err) }
  })

  // Add one idea (text) or many (items: []). Appends to the end of the site's bucket.
  r.post('/pt/idea-bucket', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.body.site_id, 1)
      if (!siteId) return res.status(400).json({ error: 'site_id required' })
      const raw = Array.isArray(req.body.items) ? req.body.items : (req.body.text != null ? [req.body.text] : [])
      const clean = raw.map(s => (vStr(String(s), 1000) || '').trim()).filter(Boolean)
      if (!clean.length) return res.status(400).json({ error: 'no items' })
      // Optional nav context applied to every item added in this batch.
      const navGroup = vStr(req.body.nav_group, 100) || null
      const navItem = vStr(req.body.nav_item, 100) || null
      const navPath = vStr(req.body.nav_path, 255) || null
      const [[{ maxo }]] = await pt().query('SELECT COALESCE(MAX(sort_order),0) AS maxo FROM idea_bucket_items WHERE site_id = ?', [siteId])
      let order = Number(maxo)
      const ids = []
      for (const text of clean) {
        order += 1
        const [ins] = await pt().query('INSERT INTO idea_bucket_items (site_id, text, sort_order, nav_group, nav_item, nav_path) VALUES (?,?,?,?,?,?)', [siteId, text, order, navGroup, navItem, navPath])
        ids.push(ins.insertId)
      }
      res.json({ ok: true, added: ids.length, ids })
    } catch (err) { sendError(res, err) }
  })

  // Mark items as asked (called when their bullets are turned into a prompt).
  // Keeps them as history instead of deleting — they move to "Previously asked".
  r.post('/pt/idea-bucket/mark-asked', requireAuth, async (req, res) => {
    try {
      // Require site_id explicitly. vInt() falls back to its min when the value
      // is missing, so a presence check must come first (not `if (!siteId)`).
      const rawSite = req.body.site_id
      if (rawSite == null || rawSite === '' || Number.isNaN(parseInt(rawSite, 10))) return res.status(400).json({ error: 'site_id required' })
      const siteId = vInt(rawSite, 1, 999999999)
      const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).map(n => vInt(n, 1, 999999999, true)).filter(Boolean)
      if (!ids.length) return res.status(400).json({ error: 'ids required' })
      const placeholders = ids.map(() => '?').join(',')
      // Only mark items that belong to the given site and are not Declined. IDs
      // from another site (cross-site) or Declined (rejected) items are ignored,
      // so a stray/stale id can't silently flip another site's or a rejected idea.
      const [result] = await pt().query(
        `UPDATE idea_bucket_items SET status = 'Asked', asked_at = NOW()
         WHERE id IN (${placeholders}) AND site_id = ? AND status <> 'Declined'`,
        [...ids, siteId]
      )
      res.json({ ok: true, marked: result.affectedRows, requested: ids.length })
    } catch (err) { sendError(res, err) }
  })

  // Update an item's lifecycle status and/or impact/effort scores (no text change).
  r.put('/pt/idea-bucket/:id/meta', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999, true)
      const sets = []
      const params = []
      const status = vEnum(req.body.status, ['New', 'Considering', 'Planned', 'Declined', 'Asked'])
      if (status) { sets.push('status = ?'); params.push(status); if (status === 'Asked') sets.push('asked_at = NOW()') }
      if (req.body.impact !== undefined) { sets.push('impact = ?'); params.push(req.body.impact == null || req.body.impact === '' ? null : vInt(req.body.impact, 1, 5)) }
      if (req.body.effort !== undefined) { sets.push('effort = ?'); params.push(req.body.effort == null || req.body.effort === '' ? null : vInt(req.body.effort, 1, 5)) }
      if (!sets.length) return res.status(400).json({ error: 'nothing to update' })
      params.push(id)
      await pt().query(`UPDATE idea_bucket_items SET ${sets.join(', ')} WHERE id = ?`, params)
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.put('/pt/idea-bucket/:id', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999, true)
      const text = vStr(req.body.text, 1000, true)
      if (!text || !text.trim()) return res.status(400).json({ error: 'text required' })
      // Nav context is optional; update it alongside the text when provided.
      const navGroup = vStr(req.body.nav_group, 100) || null
      const navItem = vStr(req.body.nav_item, 100) || null
      const navPath = vStr(req.body.nav_path, 255) || null
      await pt().query('UPDATE idea_bucket_items SET text = ?, nav_group = ?, nav_item = ?, nav_path = ? WHERE id = ?', [text.trim(), navGroup, navItem, navPath, id])
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  r.delete('/pt/idea-bucket/:id', requireAuth, async (req, res) => {
    try {
      const id = vInt(req.params.id, 1, 999999999, true)
      // Capture the text to the activity log before deleting so an accidental
      // removal is recoverable (message is varchar(500), so it's capped).
      const [[row]] = await pt().query('SELECT text, site_id FROM idea_bucket_items WHERE id = ?', [id])
      await pt().query('DELETE FROM idea_bucket_items WHERE id = ?', [id])
      if (row) {
        await logActivity(authPool(), { siteId: row.site_id, userId: req.user?.id, action: 'idea_deleted', entityType: 'idea_bucket', entityId: id, message: `Idea bucket item deleted: "${row.text}"`.slice(0, 500) })
      }
      res.json({ ok: true })
    } catch (err) { sendError(res, err) }
  })

  // Clear a site's entire bucket (logs each item's text for recovery).
  r.delete('/pt/idea-bucket', requireAuth, async (req, res) => {
    try {
      const siteId = vInt(req.query.site_id, 1)
      if (!siteId) return res.status(400).json({ error: 'site_id required' })
      const [rows] = await pt().query('SELECT id, text FROM idea_bucket_items WHERE site_id = ?', [siteId])
      await pt().query('DELETE FROM idea_bucket_items WHERE site_id = ?', [siteId])
      for (const row of rows) {
        await logActivity(authPool(), { siteId, userId: req.user?.id, action: 'idea_deleted', entityType: 'idea_bucket', entityId: row.id, message: `Idea bucket item deleted (bulk clear): "${row.text}"`.slice(0, 500) })
      }
      res.json({ ok: true, cleared: rows.length })
    } catch (err) { sendError(res, err) }
  })

  return r
}
