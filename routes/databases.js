import { Router } from 'express'
import { requireAuth, requireAdmin, sendError } from './_helpers.js'

export default function databaseRoutes(pools) {
  const r = Router()

  // List all databases with metadata
  r.get('/databases', requireAuth, async (req, res) => {
    const results = []
    for (const [name, pool] of Object.entries(pools)) {
      try {
        // Use SHOW commands — more reliable on shared hosting than information_schema
        const [tables] = await pool.query('SHOW FULL TABLES WHERE Table_type = ?', ['BASE TABLE'])
        const [views] = await pool.query('SHOW FULL TABLES WHERE Table_type = ?', ['VIEW'])
        
        // Get size by summing individual table statuses
        let size_mb = 0
        try {
          const [status] = await pool.query('SHOW TABLE STATUS')
          size_mb = status.reduce((sum, t) => sum + ((t.Data_length || 0) + (t.Index_length || 0)), 0) / 1024 / 1024
          size_mb = Math.round(size_mb * 100) / 100
        } catch {}

        results.push({
          name,
          table_count: tables.length,
          view_count: views.length,
          size_mb,
          status: 'connected',
        })
      } catch (err) {
        results.push({ name, table_count: 0, view_count: 0, size_mb: 0, status: 'error', error: err.message })
      }
    }
    res.json(results)
  })

  // List tables and views for a specific database
  r.get('/databases/:db/tables', requireAuth, async (req, res) => {
    const { db } = req.params
    if (!pools[db]) return res.status(400).json({ error: `Database '${db}' not configured` })
    try {
      const [status] = await pools[db].query('SHOW TABLE STATUS')
      const [fullTables] = await pools[db].query('SHOW FULL TABLES')
      
      // Build a type map from SHOW FULL TABLES
      const typeCol = Object.keys(fullTables[0] || {}).find(k => k.toLowerCase().includes('type')) || 'Table_type'
      const nameCol = Object.keys(fullTables[0] || {}).find(k => k.toLowerCase().includes('table')) || Object.keys(fullTables[0] || {})[0]
      const typeMap = {}
      fullTables.forEach(row => { typeMap[row[nameCol]] = row[typeCol] })

      const tables = status.map(t => ({
        name: t.Name,
        type: typeMap[t.Name] || 'BASE TABLE',
        row_count: t.Rows ?? 0,
        size_kb: Math.round(((t.Data_length || 0) + (t.Index_length || 0)) / 1024 * 10) / 10,
        engine: t.Engine,
        created_at: t.Create_time,
        updated_at: t.Update_time,
      }))
      
      res.json(tables.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)))
    } catch (err) { sendError(res, err) }
  })

  // Get columns for a specific table
  r.get('/databases/:db/tables/:table/columns', requireAuth, async (req, res) => {
    const { db, table } = req.params
    if (!pools[db]) return res.status(400).json({ error: `Database '${db}' not configured` })
    if (!/^[a-zA-Z0-9_]+$/.test(table)) return res.status(400).json({ error: 'Invalid table name' })
    try {
      const [cols] = await pools[db].query(`SHOW FULL COLUMNS FROM \`${table}\``)
      res.json(cols.map(c => ({
        name: c.Field,
        type: c.Type,
        nullable: c.Null,
        key_type: c.Key,
        default_value: c.Default,
        extra: c.Extra,
      })))
    } catch (err) { sendError(res, err) }
  })

  // Preview rows for a specific table (limit 5)
  r.get('/databases/:db/tables/:table/preview', requireAuth, async (req, res) => {
    const { db, table } = req.params
    if (!pools[db]) return res.status(400).json({ error: `Database '${db}' not configured` })
    // Validate table name to prevent SQL injection (only allow alphanumeric and underscores)
    if (!/^[a-zA-Z0-9_]+$/.test(table)) return res.status(400).json({ error: 'Invalid table name' })
    try {
      const [rows] = await pools[db].query(`SELECT * FROM \`${table}\` LIMIT 5`)
      const columns = rows.length > 0 ? Object.keys(rows[0]) : []
      res.json({ columns, rows })
    } catch (err) { sendError(res, err) }
  })

  return r
}
