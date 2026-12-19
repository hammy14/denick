import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'

/**
 * Star Wars: Unlimited TCG Integration
 * Manages Star Wars: Unlimited sets, cards, and related data
 */

const ASPECTS = {
  'Aggression': { name: 'Aggression', color: '#FF0000', description: 'Aggressive combat-focused aspect' },
  'Command': { name: 'Command', color: '#0066FF', description: 'Leadership and control aspect' },
  'Cunning': { name: 'Cunning', color: '#00AA00', description: 'Deception and strategy aspect' },
  'Heroism': { name: 'Heroism', color: '#FFFF00', description: 'Heroic and noble aspect' },
  'Villainy': { name: 'Villainy', color: '#8B008B', description: 'Dark side and evil aspect' }
}

const CARD_TYPES = {
  'Unit': 'Unit Card',
  'Event': 'Event Card',
  'Upgrade': 'Upgrade Card',
  'Leader': 'Leader Card'
}

const FORMATS = {
  'Constructed': { active: true, description: 'Standard constructed format' },
  'Limited': { active: true, description: 'Limited/Draft format' },
  'Sealed': { active: true, description: 'Sealed format' }
}

export function createStarWarsUnlimitedTCGRoutes(pools) {
  const router = Router()

  /**
   * GET /api/starwars/sets
   * Get all Star Wars: Unlimited sets
   */
  router.get('/sets', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [sets] = await connection.execute(`
        SELECT * FROM starwars_sets
        ORDER BY release_date DESC
        LIMIT ? OFFSET ?
      `, [limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM starwars_sets'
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
   * GET /api/starwars/sets/:setId
   * Get specific Star Wars: Unlimited set
   */
  router.get('/sets/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [sets] = await connection.execute(
        'SELECT * FROM starwars_sets WHERE id = ?',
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
   * GET /api/starwars/cards
   * Get Star Wars: Unlimited cards with filtering
   */
  router.get('/cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const setId = req.query.set
    const aspect = req.query.aspect
    const cardType = req.query.type
    const search = req.query.search

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM starwars_cards WHERE 1=1'
      let params = []

      if (setId) {
        query += ' AND set_id = ?'
        params.push(setId)
      }

      if (aspect) {
        query += ' AND aspects LIKE ?'
        params.push(`%${aspect}%`)
      }

      if (cardType) {
        query += ' AND card_type = ?'
        params.push(cardType)
      }

      if (search) {
        query += ' AND (name LIKE ? OR text LIKE ?)'
        params.push(`%${search}%`, `%${search}%`)
      }

      query += ' ORDER BY name LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM starwars_cards WHERE 1=1' +
        (setId ? ' AND set_id = ?' : '') +
        (aspect ? ' AND aspects LIKE ?' : '') +
        (cardType ? ' AND card_type = ?' : '') +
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
   * GET /api/starwars/cards/:cardId
   * Get specific Star Wars: Unlimited card
   */
  router.get('/cards/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [cards] = await connection.execute(
        'SELECT * FROM starwars_cards WHERE id = ?',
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
   * GET /api/starwars/aspects
   * Get all Star Wars: Unlimited aspects
   */
  router.get('/aspects', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: ASPECTS
    })
  }))

  /**
   * GET /api/starwars/card-types
   * Get all Star Wars: Unlimited card types
   */
  router.get('/card-types', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: CARD_TYPES
    })
  }))

  /**
   * GET /api/starwars/formats
   * Get all Star Wars: Unlimited formats
   */
  router.get('/formats', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: FORMATS
    })
  }))

  /**
   * GET /api/starwars/leaders
   * Get all leader cards
   */
  router.get('/leaders', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [leaders] = await connection.execute(`
        SELECT * FROM starwars_cards
        WHERE card_type = 'Leader'
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM starwars_cards WHERE card_type = "Leader"'
      )

      res.json({
        success: true,
        data: leaders,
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
   * GET /api/starwars/cards/by-aspect/:aspect
   * Get cards by aspect
   */
  router.get('/cards/by-aspect/:aspect', asyncHandler(async (req, res) => {
    const { aspect } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT * FROM starwars_cards
        WHERE aspects LIKE ?
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [`%${aspect}%`, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM starwars_cards WHERE aspects LIKE ?',
        [`%${aspect}%`]
      )

      res.json({
        success: true,
        data: cards,
        aspect,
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
   * GET /api/starwars/rarities
   * Get all rarities
   */
  router.get('/rarities', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [rarities] = await connection.execute(
        'SELECT DISTINCT rarity FROM starwars_cards WHERE rarity IS NOT NULL ORDER BY rarity'
      )

      res.json({
        success: true,
        data: rarities.map(r => r.rarity)
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  ASPECTS,
  CARD_TYPES,
  FORMATS,
  createStarWarsUnlimitedTCGRoutes
}
