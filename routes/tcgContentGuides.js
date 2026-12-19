import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * TCG Content Guides
 * Manages guides, articles, and educational content for Star Wars and Lorcana
 */

export function createTCGContentGuidesRoutes(pools) {
  const router = Router()

  /**
   * GET /api/content/guides
   * Get all guides
   */
  router.get('/guides', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const game = req.query.game // 'starwars' or 'lorcana'
    const category = req.query.category

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM tcg_content_guides WHERE 1=1'
      let params = []

      if (game) {
        query += ' AND game = ?'
        params.push(game)
      }

      if (category) {
        query += ' AND category = ?'
        params.push(category)
      }

      query += ' ORDER BY published_at DESC LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [guides] = await connection.execute(query, params)

      const countQuery = 'SELECT COUNT(*) as total FROM tcg_content_guides WHERE 1=1' +
        (game ? ' AND game = ?' : '') +
        (category ? ' AND category = ?' : '')
      const countParams = []
      if (game) countParams.push(game)
      if (category) countParams.push(category)

      const [countResult] = await connection.execute(countQuery, countParams)

      res.json({
        success: true,
        data: guides,
        pagination: {
          page,
          limit,
          total: countResult[0].total,
          pages: Math.ceil(countResult[0].total / limit)
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/guides/:guideId
   * Get specific guide
   */
  router.get('/guides/:guideId', asyncHandler(async (req, res) => {
    const { guideId } = req.params

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [guides] = await connection.execute(
        'SELECT * FROM tcg_content_guides WHERE id = ?',
        [guideId]
      )

      if (guides.length === 0) {
        throw new NotFoundError('Guide not found')
      }

      res.json({
        success: true,
        data: guides[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/content/guides
   * Create new guide
   */
  router.post('/guides', asyncHandler(async (req, res) => {
    const { game, category, title, content, author, tags } = req.body

    if (!game || !category || !title || !content) {
      throw new ValidationError('Game, category, title, and content are required')
    }

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO tcg_content_guides (game, category, title, content, author, tags)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [game, category, title, content, author || null, tags ? tags.join(',') : null])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          game,
          category,
          title
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/guides/category/:category
   * Get guides by category
   */
  router.get('/guides/category/:category', asyncHandler(async (req, res) => {
    const { category } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [guides] = await connection.execute(`
        SELECT * FROM tcg_content_guides
        WHERE category = ?
        ORDER BY published_at DESC
        LIMIT ? OFFSET ?
      `, [category, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM tcg_content_guides WHERE category = ?',
        [category]
      )

      res.json({
        success: true,
        data: guides,
        category,
        pagination: {
          page,
          limit,
          total: countResult[0].total,
          pages: Math.ceil(countResult[0].total / limit)
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/set-guides/:game/:setId
   * Get guides for specific set
   */
  router.get('/set-guides/:game/:setId', asyncHandler(async (req, res) => {
    const { game, setId } = req.params

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [guides] = await connection.execute(`
        SELECT * FROM tcg_content_guides
        WHERE game = ? AND tags LIKE ?
        ORDER BY published_at DESC
      `, [game, `%${setId}%`])

      res.json({
        success: true,
        data: guides,
        game,
        setId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/best-cards/:game
   * Get best cards guides
   */
  router.get('/best-cards/:game', asyncHandler(async (req, res) => {
    const { game } = req.params

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [guides] = await connection.execute(`
        SELECT * FROM tcg_content_guides
        WHERE game = ? AND category = 'Best Cards'
        ORDER BY published_at DESC
        LIMIT 10
      `, [game])

      res.json({
        success: true,
        data: guides,
        game
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/investment-guides/:game
   * Get investment guides
   */
  router.get('/investment-guides/:game', asyncHandler(async (req, res) => {
    const { game } = req.params

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [guides] = await connection.execute(`
        SELECT * FROM tcg_content_guides
        WHERE game = ? AND category = 'Investment Guide'
        ORDER BY published_at DESC
        LIMIT 10
      `, [game])

      res.json({
        success: true,
        data: guides,
        game
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/beginner-guides/:game
   * Get beginner guides
   */
  router.get('/beginner-guides/:game', asyncHandler(async (req, res) => {
    const { game } = req.params

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [guides] = await connection.execute(`
        SELECT * FROM tcg_content_guides
        WHERE game = ? AND category = 'Beginner Guide'
        ORDER BY published_at DESC
        LIMIT 10
      `, [game])

      res.json({
        success: true,
        data: guides,
        game
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/content/categories
   * Get all content categories
   */
  router.get('/categories', asyncHandler(async (req, res) => {
    const categories = [
      { id: 'set-guide', name: 'Set Guide', description: 'Complete set overview and analysis' },
      { id: 'best-cards', name: 'Best Cards', description: 'Top cards from sets' },
      { id: 'investment-guide', name: 'Investment Guide', description: 'Card investment advice' },
      { id: 'beginner-guide', name: 'Beginner Guide', description: 'Getting started guides' },
      { id: 'deck-guide', name: 'Deck Guide', description: 'Deck building guides' },
      { id: 'meta-analysis', name: 'Meta Analysis', description: 'Current meta analysis' },
      { id: 'strategy', name: 'Strategy', description: 'Game strategy tips' }
    ]

    res.json({
      success: true,
      data: categories
    })
  }))

  /**
   * GET /api/content/trending
   * Get trending content
   */
  router.get('/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 10

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      const [trending] = await connection.execute(`
        SELECT * FROM tcg_content_guides
        ORDER BY views DESC, published_at DESC
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: trending
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/content/guides/:guideId/views
   * Increment view count
   */
  router.put('/guides/:guideId/views', asyncHandler(async (req, res) => {
    const { guideId } = req.params

    const connection = await pools['tex7275_Content'].getConnection()

    try {
      await connection.execute(
        'UPDATE tcg_content_guides SET views = views + 1 WHERE id = ?',
        [guideId]
      )

      res.json({
        success: true,
        message: 'View count updated'
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createTCGContentGuidesRoutes
}
