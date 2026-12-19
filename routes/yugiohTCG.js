import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! TCG Integration
 * Manages Yu-Gi-Oh! cards, archetypes, and related data
 */

const ARCHETYPES = {
  'Blue-Eyes': { name: 'Blue-Eyes', color: '#4169E1', description: 'Dragon-focused archetype' },
  'Dark Magician': { name: 'Dark Magician', color: '#8B008B', description: 'Spellcaster archetype' },
  'Red-Eyes': { name: 'Red-Eyes', color: '#FF4500', description: 'Dragon archetype' },
  'Cyber Dragon': { name: 'Cyber Dragon', color: '#C0C0C0', description: 'Machine archetype' },
  'Lightsworn': { name: 'Lightsworn', color: '#FFD700', description: 'Fairy archetype' },
  'Synchron': { name: 'Synchron', color: '#00CED1', description: 'Synchro-focused archetype' },
  'Xyz': { name: 'Xyz', color: '#9932CC', description: 'Xyz-focused archetype' },
  'Pendulum': { name: 'Pendulum', color: '#FF69B4', description: 'Pendulum-focused archetype' },
  'Link': { name: 'Link', color: '#00FF00', description: 'Link-focused archetype' },
  'Swordsoul': { name: 'Swordsoul', color: '#DC143C', description: 'Synchro/Xyz hybrid archetype' }
}

const CARD_TYPES = {
  'Monster': 'Monster Card',
  'Spell': 'Spell Card',
  'Trap': 'Trap Card'
}

const MONSTER_TYPES = {
  'Normal': 'Normal Monster',
  'Effect': 'Effect Monster',
  'Fusion': 'Fusion Monster',
  'Ritual': 'Ritual Monster',
  'Synchro': 'Synchro Monster',
  'Xyz': 'Xyz Monster',
  'Pendulum': 'Pendulum Monster',
  'Link': 'Link Monster'
}

/**
 * Create Yu-Gi-Oh! TCG routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createYugiohTCGRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/cards
   * Get Yu-Gi-Oh! cards with filtering
   */
  router.get('/cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const archetype = req.query.archetype
    const cardType = req.query.type
    const rarity = req.query.rarity
    const search = req.query.search

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM yugioh_cards WHERE 1=1'
      let params = []

      if (archetype) {
        query += ' AND archetype = ?'
        params.push(archetype)
      }

      if (cardType) {
        query += ' AND card_type = ?'
        params.push(cardType)
      }

      if (rarity) {
        query += ' AND rarity = ?'
        params.push(rarity)
      }

      if (search) {
        query += ' AND (name LIKE ? OR text LIKE ?)'
        params.push(`%${search}%`, `%${search}%`)
      }

      query += ' ORDER BY name LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      const countParams = params.slice(0, -2)
      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM yugioh_cards WHERE 1=1' +
        (archetype ? ' AND archetype = ?' : '') +
        (cardType ? ' AND card_type = ?' : '') +
        (rarity ? ' AND rarity = ?' : '') +
        (search ? ' AND (name LIKE ? OR text LIKE ?)' : ''),
        countParams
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
   * GET /api/yugioh/cards/:cardId
   * Get specific Yu-Gi-Oh! card
   */
  router.get('/cards/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [cards] = await connection.execute(
        'SELECT * FROM yugioh_cards WHERE id = ?',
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
   * GET /api/yugioh/archetypes
   * Get all Yu-Gi-Oh! archetypes
   */
  router.get('/archetypes', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: ARCHETYPES
    })
  }))

  /**
   * GET /api/yugioh/card-types
   * Get all Yu-Gi-Oh! card types
   */
  router.get('/card-types', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: CARD_TYPES
    })
  }))

  /**
   * GET /api/yugioh/monster-types
   * Get all Yu-Gi-Oh! monster types
   */
  router.get('/monster-types', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: MONSTER_TYPES
    })
  }))

  /**
   * GET /api/yugioh/rarities
   * Get all Yu-Gi-Oh! rarities
   */
  router.get('/rarities', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [rarities] = await connection.execute(
        'SELECT DISTINCT rarity FROM yugioh_cards ORDER BY rarity'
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
  ARCHETYPES,
  CARD_TYPES,
  MONSTER_TYPES,
  createYugiohTCGRoutes
}
