import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'

/**
 * Pokémon Rarity System
 * Manages card rarity levels and filtering
 */

const RARITY_LEVELS = {
  'Common': { level: 1, multiplier: 1.0, color: '#CCCCCC' },
  'Uncommon': { level: 2, multiplier: 1.5, color: '#999999' },
  'Rare': { level: 3, multiplier: 2.0, color: '#FFD700' },
  'Rare Holo': { level: 4, multiplier: 3.0, color: '#FFD700' },
  'Rare Holo EX': { level: 5, multiplier: 5.0, color: '#FF6B6B' },
  'Rare Holo GX': { level: 6, multiplier: 6.0, color: '#FF6B6B' },
  'Rare Holo V': { level: 7, multiplier: 7.0, color: '#FF6B6B' },
  'Rare Holo VMAX': { level: 8, multiplier: 8.0, color: '#FF1744' },
  'Rare Holo VSTAR': { level: 9, multiplier: 9.0, color: '#FF1744' },
  'Rare Secret': { level: 10, multiplier: 10.0, color: '#9C27B0' }
}

/**
 * Create Pokémon Rarity routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createPokemonRarityRoutes(pools) {
  const router = Router()

  /**
   * GET /api/pokemon/rarity/levels
   * Get all rarity levels
   */
  router.get('/levels', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: RARITY_LEVELS
    })
  }))

  /**
   * GET /api/pokemon/rarity/cards/:rarity
   * Get cards by rarity level
   */
  router.get('/cards/:rarity', asyncHandler(async (req, res) => {
    const { rarity } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    if (!RARITY_LEVELS[rarity]) {
      throw new NotFoundError(`Rarity level "${rarity}" not found`)
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT 
          id, name, card_number, set_id, rarity, card_type, hp, image_url
        FROM pokemon_cards
        WHERE rarity = ?
        LIMIT ? OFFSET ?
      `, [rarity, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM pokemon_cards WHERE rarity = ?
      `, [rarity])

      res.json({
        success: true,
        data: cards,
        rarity: rarity,
        rarityInfo: RARITY_LEVELS[rarity],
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
   * GET /api/pokemon/rarity/distribution/:setId
   * Get rarity distribution for a set
   */
  router.get('/distribution/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [distribution] = await connection.execute(`
        SELECT 
          rarity,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM pokemon_cards WHERE set_id = ?), 2) as percentage
        FROM pokemon_cards
        WHERE set_id = ?
        GROUP BY rarity
        ORDER BY COUNT(*) DESC
      `, [setId, setId])

      res.json({
        success: true,
        data: distribution,
        setId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/rarity/value/:cardId
   * Get rarity-based value multiplier for a card
   */
  router.get('/value/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          id, name, rarity, image_url
        FROM pokemon_cards
        WHERE id = ?
      `, [cardId])

      if (cards.length === 0) {
        throw new NotFoundError('Card not found')
      }

      const card = cards[0]
      const rarityInfo = RARITY_LEVELS[card.rarity] || { level: 0, multiplier: 1.0 }

      res.json({
        success: true,
        data: {
          card,
          rarity: card.rarity,
          rarityLevel: rarityInfo.level,
          valueMultiplier: rarityInfo.multiplier,
          rarityColor: rarityInfo.color
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/rarity/stats
   * Get overall rarity statistics
   */
  router.get('/stats', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [stats] = await connection.execute(`
        SELECT 
          rarity,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM pokemon_cards), 2) as percentage,
          AVG(hp) as avg_hp,
          COUNT(DISTINCT set_id) as sets_with_rarity
        FROM pokemon_cards
        GROUP BY rarity
        ORDER BY COUNT(*) DESC
      `)

      res.json({
        success: true,
        data: stats
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/rarity/rare-cards
   * Get rarest cards (highest rarity level)
   */
  router.get('/rare-cards', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          id, name, card_number, set_id, rarity, image_url, artist
        FROM pokemon_cards
        WHERE rarity IN ('Rare Secret', 'Rare Holo VSTAR', 'Rare Holo VMAX')
        ORDER BY 
          CASE rarity
            WHEN 'Rare Secret' THEN 1
            WHEN 'Rare Holo VSTAR' THEN 2
            WHEN 'Rare Holo VMAX' THEN 3
          END,
          name
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: cards,
        count: cards.length
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  RARITY_LEVELS,
  createPokemonRarityRoutes
}
