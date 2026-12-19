import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'

/**
 * Magic: The Gathering TCG Integration
 * Manages MTG sets, cards, and related data
 */

const FORMATS = {
  'Standard': { active: true, legal_sets: [] },
  'Pioneer': { active: true, legal_sets: [] },
  'Modern': { active: true, legal_sets: [] },
  'Legacy': { active: true, legal_sets: [] },
  'Vintage': { active: true, legal_sets: [] },
  'Commander': { active: true, legal_sets: [] },
  'Pauper': { active: true, legal_sets: [] }
}

const COLORS = {
  'W': { name: 'White', hex: '#F0E68C' },
  'U': { name: 'Blue', hex: '#4169E1' },
  'B': { name: 'Black', hex: '#2F4F4F' },
  'R': { name: 'Red', hex: '#FF4500' },
  'G': { name: 'Green', hex: '#228B22' }
}

/**
 * Create MTG TCG routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createMTGTCGRoutes(pools) {
  const router = Router()

  /**
   * GET /api/mtg/sets
   * Get all MTG sets
   */
  router.get('/sets', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const format = req.query.format

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const offset = (page - 1) * limit

      let query = 'SELECT * FROM mtg_sets'
      let params = []

      if (format) {
        query += ' WHERE format = ?'
        params.push(format)
      }

      query += ' ORDER BY release_date DESC LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [sets] = await connection.execute(query, params)

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM mtg_sets' + (format ? ' WHERE format = ?' : ''),
        format ? [format] : []
      )

      res.json({
        success: true,
        data: sets,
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
   * GET /api/mtg/sets/:setId
   * Get specific MTG set
   */
  router.get('/sets/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [sets] = await connection.execute(
        'SELECT * FROM mtg_sets WHERE id = ?',
        [setId]
      )

      if (sets.length === 0) {
        throw new NotFoundError('Set not found')
      }

      res.json({
        success: true,
        data: sets[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/cards
   * Get MTG cards with filtering
   */
  router.get('/cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const setId = req.query.set
    const color = req.query.color
    const rarity = req.query.rarity
    const type = req.query.type
    const search = req.query.search

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM mtg_cards WHERE 1=1'
      let params = []

      if (setId) {
        query += ' AND set_id = ?'
        params.push(setId)
      }

      if (color) {
        query += ' AND colors LIKE ?'
        params.push(`%${color}%`)
      }

      if (rarity) {
        query += ' AND rarity = ?'
        params.push(rarity)
      }

      if (type) {
        query += ' AND type_line LIKE ?'
        params.push(`%${type}%`)
      }

      if (search) {
        query += ' AND (name LIKE ? OR text LIKE ?)'
        params.push(`%${search}%`, `%${search}%`)
      }

      query += ' ORDER BY name LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM mtg_cards WHERE 1=1' +
        (setId ? ' AND set_id = ?' : '') +
        (color ? ' AND colors LIKE ?' : '') +
        (rarity ? ' AND rarity = ?' : '') +
        (type ? ' AND type_line LIKE ?' : '') +
        (search ? ' AND (name LIKE ? OR text LIKE ?)' : ''),
        params.slice(0, -2)
      )

      res.json({
        success: true,
        data: cards,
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
   * GET /api/mtg/cards/:cardId
   * Get specific MTG card
   */
  router.get('/cards/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [cards] = await connection.execute(
        'SELECT * FROM mtg_cards WHERE id = ?',
        [cardId]
      )

      if (cards.length === 0) {
        throw new NotFoundError('Card not found')
      }

      res.json({
        success: true,
        data: cards[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/colors
   * Get all MTG colors
   */
  router.get('/colors', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: COLORS
    })
  }))

  /**
   * GET /api/mtg/formats
   * Get all MTG formats
   */
  router.get('/formats', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: FORMATS
    })
  }))

  /**
   * GET /api/mtg/rarities
   * Get all MTG rarities
   */
  router.get('/rarities', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [rarities] = await connection.execute(
        'SELECT DISTINCT rarity FROM mtg_cards ORDER BY rarity'
      )

      res.json({
        success: true,
        data: rarities.map(r => r.rarity)
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/types
   * Get all MTG card types
   */
  router.get('/types', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [types] = await connection.execute(
        'SELECT DISTINCT type_line FROM mtg_cards ORDER BY type_line'
      )

      res.json({
        success: true,
        data: types.map(t => t.type_line)
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  FORMATS,
  COLORS,
  createMTGTCGRoutes
}
