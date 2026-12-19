/**
 * Content Calendar and Publishing Schedule API
 * Manages content calendar, publishing schedules, and content repurposing
 */

import express from 'express'
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const router = express.Router()

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'denick',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

/**
 * GET /api/content-calendar
 * Get all calendar entries with optional filtering
 */
router.get('/', async (req, res) => {
  try {
    const { month, year, status, type } = req.query
    let query = 'SELECT * FROM content_calendar WHERE 1=1'
    const params = []

    if (month && year) {
      query += ' AND MONTH(publish_date) = ? AND YEAR(publish_date) = ?'
      params.push(month, year)
    }

    if (status) {
      query += ' AND status = ?'
      params.push(status)
    }

    if (type) {
      query += ' AND content_type = ?'
      params.push(type)
    }

    query += ' ORDER BY publish_date ASC'

    const connection = await pool.getConnection()
    const [rows] = await connection.execute(query, params)
    connection.release()

    res.json(rows)
  } catch (error) {
    console.error('Error fetching calendar entries:', error)
    res.status(500).json({ error: 'Failed to fetch calendar entries' })
  }
})

/**
 * GET /api/content-calendar/:id
 * Get a specific calendar entry
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const connection = await pool.getConnection()
    const [rows] = await connection.execute(
      'SELECT * FROM content_calendar WHERE id = ?',
      [id]
    )
    connection.release()

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Calendar entry not found' })
    }

    res.json(rows[0])
  } catch (error) {
    console.error('Error fetching calendar entry:', error)
    res.status(500).json({ error: 'Failed to fetch calendar entry' })
  }
})

/**
 * POST /api/content-calendar
 * Create a new calendar entry
 */
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      content_type,
      publish_date,
      status,
      category,
      keywords,
      target_audience,
      notes,
    } = req.body

    if (!title || !content_type || !publish_date) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const connection = await pool.getConnection()
    const [result] = await connection.execute(
      `INSERT INTO content_calendar 
       (title, description, content_type, publish_date, status, category, keywords, target_audience, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [title, description, content_type, publish_date, status || 'planned', category, keywords, target_audience, notes]
    )
    connection.release()

    res.status(201).json({
      id: result.insertId,
      message: 'Calendar entry created successfully',
    })
  } catch (error) {
    console.error('Error creating calendar entry:', error)
    res.status(500).json({ error: 'Failed to create calendar entry' })
  }
})

/**
 * PUT /api/content-calendar/:id
 * Update a calendar entry
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const {
      title,
      description,
      content_type,
      publish_date,
      status,
      category,
      keywords,
      target_audience,
      notes,
    } = req.body

    const connection = await pool.getConnection()
    const [result] = await connection.execute(
      `UPDATE content_calendar 
       SET title = ?, description = ?, content_type = ?, publish_date = ?, 
           status = ?, category = ?, keywords = ?, target_audience = ?, notes = ?, updated_at = NOW()
       WHERE id = ?`,
      [title, description, content_type, publish_date, status, category, keywords, target_audience, notes, id]
    )
    connection.release()

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Calendar entry not found' })
    }

    res.json({ message: 'Calendar entry updated successfully' })
  } catch (error) {
    console.error('Error updating calendar entry:', error)
    res.status(500).json({ error: 'Failed to update calendar entry' })
  }
})

/**
 * DELETE /api/content-calendar/:id
 * Delete a calendar entry
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const connection = await pool.getConnection()
    const [result] = await connection.execute(
      'DELETE FROM content_calendar WHERE id = ?',
      [id]
    )
    connection.release()

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Calendar entry not found' })
    }

    res.json({ message: 'Calendar entry deleted successfully' })
  } catch (error) {
    console.error('Error deleting calendar entry:', error)
    res.status(500).json({ error: 'Failed to delete calendar entry' })
  }
})

/**
 * GET /api/content-calendar/stats/overview
 * Get calendar statistics
 */
router.get('/stats/overview', async (req, res) => {
  try {
    const connection = await pool.getConnection()

    const [stats] = await connection.execute(`
      SELECT 
        COUNT(*) as total_entries,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published,
        SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
        SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) as planned,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft
      FROM content_calendar
    `)

    const [byType] = await connection.execute(`
      SELECT content_type, COUNT(*) as count
      FROM content_calendar
      GROUP BY content_type
    `)

    const [byCategory] = await connection.execute(`
      SELECT category, COUNT(*) as count
      FROM content_calendar
      WHERE category IS NOT NULL
      GROUP BY category
    `)

    connection.release()

    res.json({
      overview: stats[0],
      byType,
      byCategory,
    })
  } catch (error) {
    console.error('Error fetching calendar stats:', error)
    res.status(500).json({ error: 'Failed to fetch calendar stats' })
  }
})

/**
 * POST /api/content-repurposing
 * Create a repurposing entry
 */
router.post('/repurposing/create', async (req, res) => {
  try {
    const {
      original_content_id,
      original_title,
      repurpose_type,
      repurposed_title,
      description,
      status,
      publish_date,
      platform,
      notes,
    } = req.body

    if (!original_content_id || !repurpose_type) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const connection = await pool.getConnection()
    const [result] = await connection.execute(
      `INSERT INTO content_repurposing 
       (original_content_id, original_title, repurpose_type, repurposed_title, description, status, publish_date, platform, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [original_content_id, original_title, repurpose_type, repurposed_title, description, status || 'planned', publish_date, platform, notes]
    )
    connection.release()

    res.status(201).json({
      id: result.insertId,
      message: 'Repurposing entry created successfully',
    })
  } catch (error) {
    console.error('Error creating repurposing entry:', error)
    res.status(500).json({ error: 'Failed to create repurposing entry' })
  }
})

/**
 * GET /api/content-repurposing
 * Get all repurposing entries
 */
router.get('/repurposing/list', async (req, res) => {
  try {
    const { original_id, type, status } = req.query
    let query = 'SELECT * FROM content_repurposing WHERE 1=1'
    const params = []

    if (original_id) {
      query += ' AND original_content_id = ?'
      params.push(original_id)
    }

    if (type) {
      query += ' AND repurpose_type = ?'
      params.push(type)
    }

    if (status) {
      query += ' AND status = ?'
      params.push(status)
    }

    query += ' ORDER BY created_at DESC'

    const connection = await pool.getConnection()
    const [rows] = await connection.execute(query, params)
    connection.release()

    res.json(rows)
  } catch (error) {
    console.error('Error fetching repurposing entries:', error)
    res.status(500).json({ error: 'Failed to fetch repurposing entries' })
  }
})

/**
 * PUT /api/content-repurposing/:id
 * Update a repurposing entry
 */
router.put('/repurposing/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { repurposed_title, description, status, publish_date, platform, notes } = req.body

    const connection = await pool.getConnection()
    const [result] = await connection.execute(
      `UPDATE content_repurposing 
       SET repurposed_title = ?, description = ?, status = ?, publish_date = ?, platform = ?, notes = ?, updated_at = NOW()
       WHERE id = ?`,
      [repurposed_title, description, status, publish_date, platform, notes, id]
    )
    connection.release()

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Repurposing entry not found' })
    }

    res.json({ message: 'Repurposing entry updated successfully' })
  } catch (error) {
    console.error('Error updating repurposing entry:', error)
    res.status(500).json({ error: 'Failed to update repurposing entry' })
  }
})

/**
 * DELETE /api/content-repurposing/:id
 * Delete a repurposing entry
 */
router.delete('/repurposing/:id', async (req, res) => {
  try {
    const { id } = req.params

    const connection = await pool.getConnection()
    const [result] = await connection.execute(
      'DELETE FROM content_repurposing WHERE id = ?',
      [id]
    )
    connection.release()

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Repurposing entry not found' })
    }

    res.json({ message: 'Repurposing entry deleted successfully' })
  } catch (error) {
    console.error('Error deleting repurposing entry:', error)
    res.status(500).json({ error: 'Failed to delete repurposing entry' })
  }
})

/**
 * GET /api/content-repurposing/stats/overview
 * Get repurposing statistics
 */
router.get('/repurposing/stats/overview', async (req, res) => {
  try {
    const connection = await pool.getConnection()

    const [stats] = await connection.execute(`
      SELECT 
        COUNT(*) as total_repurposed,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) as planned
      FROM content_repurposing
    `)

    const [byType] = await connection.execute(`
      SELECT repurpose_type, COUNT(*) as count
      FROM content_repurposing
      GROUP BY repurpose_type
    `)

    const [byPlatform] = await connection.execute(`
      SELECT platform, COUNT(*) as count
      FROM content_repurposing
      WHERE platform IS NOT NULL
      GROUP BY platform
    `)

    connection.release()

    res.json({
      overview: stats[0],
      byType,
      byPlatform,
    })
  } catch (error) {
    console.error('Error fetching repurposing stats:', error)
    res.status(500).json({ error: 'Failed to fetch repurposing stats' })
  }
})

export default router
