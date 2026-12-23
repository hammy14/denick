import { Router } from 'express'
import { requireAuth } from './_helpers.js'

export default function soccerBeaconRoutes(pools) {
  const r = Router()
  // Live SoccerBeacon database (migrated off the legacy PitchPassport DB).
  const db = () => pools['tex7275_SoccerBeacon']
  // All SoccerBeacon management endpoints are admin-only; the public site reads
  // through its own API, not these /pp/* routes.
  r.use('/pp', requireAuth)

  // ── Leagues ──────────────────────────────────────────────────────────────────
  r.get('/pp/leagues', async (req, res) => {
    try {
      const [rows] = await db().query('SELECT * FROM leagues ORDER BY name ASC')
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.post('/pp/leagues', async (req, res) => {
    const { name, country, description, founded_year, logo_url } = req.body
    if (!name || !country) return res.status(400).json({ error: 'Name and country required' })
    try {
      const [result] = await db().query(
        'INSERT INTO leagues (name, country, description, founded_year, logo_url) VALUES (?, ?, ?, ?, ?)',
        [name, country, description || null, founded_year || null, logo_url || null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.put('/pp/leagues/:id', async (req, res) => {
    const { name, country, description, founded_year, logo_url } = req.body
    if (!name || !country) return res.status(400).json({ error: 'Name and country required' })
    try {
      await db().query(
        'UPDATE leagues SET name=?, country=?, description=?, founded_year=?, logo_url=? WHERE id=?',
        [name, country, description || null, founded_year || null, logo_url || null, req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.delete('/pp/leagues/:id', async (req, res) => {
    try {
      await db().query('DELETE FROM leagues WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Teams ────────────────────────────────────────────────────────────────────
  r.get('/pp/teams', async (req, res) => {
    const { league_id } = req.query
    try {
      const where = league_id ? 'WHERE t.league_id = ?' : ''
      const params = league_id ? [league_id] : []
      const [rows] = await db().query(
        `SELECT t.*, l.name AS league_name FROM teams t JOIN leagues l ON t.league_id = l.id ${where} ORDER BY t.name ASC`,
        params
      )
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.post('/pp/teams', async (req, res) => {
    const { league_id, name, city, stadium, manager, founded_year, logo_url, description } = req.body
    if (!name || !league_id) return res.status(400).json({ error: 'Name and league required' })
    try {
      const [result] = await db().query(
        'INSERT INTO teams (league_id, name, city, stadium, manager, founded_year, logo_url, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [league_id, name, city || null, stadium || null, manager || null, founded_year || null, logo_url || null, description || null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.put('/pp/teams/:id', async (req, res) => {
    const { league_id, name, city, stadium, manager, founded_year, logo_url, description } = req.body
    if (!name || !league_id) return res.status(400).json({ error: 'Name and league required' })
    try {
      await db().query(
        'UPDATE teams SET league_id=?, name=?, city=?, stadium=?, manager=?, founded_year=?, logo_url=?, description=? WHERE id=?',
        [league_id, name, city || null, stadium || null, manager || null, founded_year || null, logo_url || null, description || null, req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.delete('/pp/teams/:id', async (req, res) => {
    try {
      await db().query('DELETE FROM teams WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Matches ──────────────────────────────────────────────────────────────────
  r.get('/pp/matches', async (req, res) => {
    const { league_id, status, limit = 50 } = req.query
    const where = []; const params = []
    if (league_id) { where.push('m.league_id = ?'); params.push(league_id) }
    if (status) { where.push('m.status = ?'); params.push(status) }
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
    try {
      const [rows] = await db().query(
        `SELECT m.*, ht.name AS home_team_name, at.name AS away_team_name, l.name AS league_name
         FROM matches m
         JOIN teams ht ON m.home_team_id = ht.id
         JOIN teams at ON m.away_team_id = at.id
         JOIN leagues l ON m.league_id = l.id
         ${whereSql}
         ORDER BY m.match_date DESC LIMIT ?`,
        [...params, parseInt(limit)]
      )
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.post('/pp/matches', async (req, res) => {
    const { league_id, home_team_id, away_team_id, match_date, status, home_score, away_score, venue, season } = req.body
    if (!league_id || !home_team_id || !away_team_id || !match_date) return res.status(400).json({ error: 'League, teams and date required' })
    try {
      const [result] = await db().query(
        'INSERT INTO matches (league_id, home_team_id, away_team_id, match_date, status, home_score, away_score, venue, season) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [league_id, home_team_id, away_team_id, match_date, status || 'scheduled', home_score ?? null, away_score ?? null, venue || null, season || '2025-26']
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.put('/pp/matches/:id', async (req, res) => {
    const { league_id, home_team_id, away_team_id, match_date, status, home_score, away_score, venue, season } = req.body
    try {
      await db().query(
        'UPDATE matches SET league_id=?, home_team_id=?, away_team_id=?, match_date=?, status=?, home_score=?, away_score=?, venue=?, season=? WHERE id=?',
        [league_id, home_team_id, away_team_id, match_date, status || 'scheduled', home_score ?? null, away_score ?? null, venue || null, season || '2025-26', req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.delete('/pp/matches/:id', async (req, res) => {
    try {
      await db().query('DELETE FROM matches WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Articles ─────────────────────────────────────────────────────────────────
  r.get('/pp/articles', async (req, res) => {
    const { status, limit = 100 } = req.query
    const where = status && status !== 'all' ? 'WHERE a.status = ?' : ''
    const params = status && status !== 'all' ? [status] : []
    try {
      const [rows] = await db().query(
        `SELECT a.*, l.name AS league_name
         FROM articles a
         LEFT JOIN leagues l ON a.league_id = l.id
         ${where}
         ORDER BY a.created_at DESC LIMIT ?`,
        [...params, parseInt(limit)]
      )
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.post('/pp/articles', async (req, res) => {
    const { title, content, excerpt, league_id, featured_image, status } = req.body
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' })
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const published_at = status === 'published' ? new Date() : null
    try {
      const [result] = await db().query(
        'INSERT INTO articles (title, slug, content, excerpt, league_id, featured_image, status, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [title, slug, content, excerpt || null, league_id || null, featured_image || null, status || 'draft', published_at]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.put('/pp/articles/:id', async (req, res) => {
    const { title, content, excerpt, league_id, featured_image, status, published_at } = req.body
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' })
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    try {
      // Use provided published_at, or auto-set when publishing for first time
      let pubDate = published_at || null
      if (!pubDate && status === 'published') {
        const [[existing]] = await db().query('SELECT published_at FROM articles WHERE id=?', [req.params.id])
        pubDate = existing?.published_at || new Date()
      }
      await db().query(
        'UPDATE articles SET title=?, slug=?, content=?, excerpt=?, league_id=?, featured_image=?, status=?, published_at=? WHERE id=?',
        [title, slug, content, excerpt || null, league_id || null, featured_image || null, status || 'draft', pubDate, req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.delete('/pp/articles/:id', async (req, res) => {
    try {
      await db().query('DELETE FROM articles WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Players ──────────────────────────────────────────────────────────────────
  r.get('/pp/players', async (req, res) => {
    const { team_id } = req.query
    const where = team_id ? 'WHERE p.team_id = ?' : ''
    const params = team_id ? [team_id] : []
    try {
      const [rows] = await db().query(
        `SELECT p.*, t.name AS team_name FROM players p JOIN teams t ON p.team_id = t.id ${where} ORDER BY p.name ASC`,
        params
      )
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.post('/pp/players', async (req, res) => {
    const { team_id, name, position, number, nationality, date_of_birth, height, weight, photo_url } = req.body
    if (!team_id || !name) return res.status(400).json({ error: 'Team and name required' })
    try {
      const [result] = await db().query(
        'INSERT INTO players (team_id, name, position, number, nationality, date_of_birth, height, weight, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [team_id, name, position || null, number || null, nationality || null, date_of_birth || null, height || null, weight || null, photo_url || null]
      )
      res.json({ ok: true, id: result.insertId })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.put('/pp/players/:id', async (req, res) => {
    const { team_id, name, position, number, nationality, date_of_birth, height, weight, photo_url } = req.body
    if (!name) return res.status(400).json({ error: 'Name required' })
    try {
      await db().query(
        'UPDATE players SET team_id=?, name=?, position=?, number=?, nationality=?, date_of_birth=?, height=?, weight=?, photo_url=? WHERE id=?',
        [team_id, name, position || null, number || null, nationality || null, date_of_birth || null, height || null, weight || null, photo_url || null, req.params.id]
      )
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  r.delete('/pp/players/:id', async (req, res) => {
    try {
      await db().query('DELETE FROM players WHERE id=?', [req.params.id])
      res.json({ ok: true })
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  // ── Standings ────────────────────────────────────────────────────────────────
  r.get('/pp/standings', async (req, res) => {
    const { league_id, season } = req.query
    if (!league_id) return res.status(400).json({ error: 'league_id required' })
    const where = ['s.league_id = ?']; const params = [league_id]
    if (season) { where.push('s.season_year = ?'); params.push(season) }
    try {
      const [rows] = await db().query(
        `SELECT s.*, t.name AS team_name, t.logo_url FROM standings s JOIN teams t ON s.team_id = t.id WHERE ${where.join(' AND ')} ORDER BY s.position ASC`,
        params
      )
      res.json(rows)
    } catch (err) { res.status(500).json({ error: err.message }) }
  })

  return r
}
