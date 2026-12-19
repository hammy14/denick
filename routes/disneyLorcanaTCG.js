import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * Disney Lorcana TCG Integration
 * Manages Disney Lorcana sets, cards, and related data
 */

const INK_COLORS = {
  'Amber': { name: 'Amber', hex: '#FFB81C', description: 'Amber ink color' },
  'Amethyst': { name: 'Amethyst', hex: '#9B59B6', description: 'Amethyst ink color' },
  'Emerald': { name: 'Emerald', hex: '#27AE60', description: 'Emerald ink color' },
  'Ruby': { name: 'Ruby', hex: '#E74C3C', description: 'Ruby ink color' },
  'Sapphire': { name: 'Sapphire', hex: '#3498DB', description: 'Sapphire ink color' },
  'Steel': { name: 'Steel', hex: '#95A5A6', description: 'Steel ink color' }
}

const CARD_TYPES = {
  'Character': 'Character Card',
  'Action': 'Action Card',
  'Item': 'Item Card'
}

const RARITIES = {
  'Common': 'Common',
  'Uncommon': 'Uncommon',
  'Rare': 'Rare',
  'Super Rare': 'Super Rare',
  'Legendary': 'Legendary'
}

export function createDisneyLorcanaTCGRoutes(pools) {
  const router = Router()

  /**
   * GET /api/lorcana/sets
   * Get all Disney Lorcana sets
   */
  router.get('/sets', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [sets] = await connection.execute(`
        SELECT * FROM lorcana_sets
        ORDER BY release_date DESC
        LIMIT ? OFFSET ?
      `, [limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM lorcana_sets'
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
   * GET /api/lorcana/sets/:setId
   * Get specific Disney Lorcana set
   */
  router.get('/sets/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const [sets] = await connection.execute(
        'SELECT * FROM lorcana_sets WHERE id = ?',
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
   * GET /api/lorcana/cards
   * Get Disney Lorcana cards with filtering
   */
  router.get('/cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const setId = req.query.set
    const inkColor = req.query.ink
    const cardType = req.query.type
    const character = req.query.character
    const search = req.query.search

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM lorcana_cards WHERE 1=1'
      let params = []

      if (setId) {
        query += ' AND set_id = ?'
        params.push(setId)
      }

      if (inkColor) {
        query += ' AND ink_color = ?'
        params.push(inkColor)
      }

      if (cardType) {
        query += ' AND card_type = ?'
        params.push(cardType)
      }

      if (character) {
        query += ' AND character LIKE ?'
        params.push(`%${character}%`)
      }

      if (search) {
        query += ' AND (name LIKE ? OR text LIKE ?)'
        params.push(`%${search}%`, `%${search}%`)
      }

      query += ' ORDER BY name LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM lorcana_cards WHERE 1=1' +
        (setId ? ' AND set_id = ?' : '') +
        (inkColor ? ' AND ink_color = ?' : '') +
        (cardType ? ' AND card_type = ?' : '') +
        (character ? ' AND character LIKE ?' : '') +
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
   * GET /api/lorcana/cards/:cardId
   * Get specific Disney Lorcana card
   */
  router.get('/cards/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const [cards] = await connection.execute(
        'SELECT * FROM lorcana_cards WHERE id = ?',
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
   * GET /api/lorcana/ink-colors
   * Get all ink colors
   */
  router.get('/ink-colors', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: INK_COLORS
    })
  }))

  /**
   * GET /api/lorcana/card-types
   * Get all card types
   */
  router.get('/card-types', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: CARD_TYPES
    })
  }))

  /**
   * GET /api/lorcana/rarities
   * Get all rarities
   */
  router.get('/rarities', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: RARITIES
    })
  }))

  /**
   * GET /api/lorcana/characters
   * Get all characters
   */
  router.get('/characters', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [characters] = await connection.execute(`
        SELECT DISTINCT character FROM lorcana_cards
        WHERE character IS NOT NULL
        ORDER BY character
        LIMIT ? OFFSET ?
      `, [limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(DISTINCT character) as total FROM lorcana_cards WHERE character IS NOT NULL'
      )

      res.json({
        success: true,
        data: characters.map(c => c.character),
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
   * GET /api/lorcana/cards/by-character/:character
   * Get cards by character
   */
  router.get('/cards/by-character/:character', asyncHandler(async (req, res) => {
    const { character } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT * FROM lorcana_cards
        WHERE character LIKE ?
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [`%${character}%`, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM lorcana_cards WHERE character LIKE ?',
        [`%${character}%`]
      )

      res.json({
        success: true,
        data: cards,
        character,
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
   * GET /api/lorcana/cards/by-ink/:inkColor
   * Get cards by ink color
   */
  router.get('/cards/by-ink/:inkColor', asyncHandler(async (req, res) => {
    const { inkColor } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT * FROM lorcana_cards
        WHERE ink_color = ?
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [inkColor, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM lorcana_cards WHERE ink_color = ?',
        [inkColor]
      )

      res.json({
        success: true,
        data: cards,
        inkColor,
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
   * GET /api/lorcana/enchanted-cards
   * Get enchanted cards
   */
  router.get('/enchanted-cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT * FROM lorcana_cards
        WHERE is_enchanted = 1
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM lorcana_cards WHERE is_enchanted = 1'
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

  return router
}

export default {
  INK_COLORS,
  CARD_TYPES,
  RARITIES,
  createDisneyLorcanaTCGRoutes
}
