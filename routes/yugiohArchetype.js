import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Archetype System
 * Manages archetype information and card relationships
 */

export function createYugiohArchetypeRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/archetypes
   * Get all archetypes with statistics
   */
  router.get('/', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [archetypes] = await connection.execute(`
        SELECT 
          archetype,
          COUNT(*) as card_count,
          COUNT(DISTINCT card_type) as card_types,
          MIN(yc.created_at) as first_card_date
        FROM yugioh_cards yc
        WHERE archetype IS NOT NULL
        GROUP BY archetype
        ORDER BY card_count DESC
      `)

      res.json({
        success: true,
        data: archetypes,
        count: archetypes.length
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/archetypes/:archetype
   * Get archetype details and cards
   */
  router.get('/:archetype', asyncHandler(async (req, res) => {
    const { archetype } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          id,
          name,
          card_type,
          monster_type,
          atk,
          def,
          level,
          attribute,
          rarity,
          image_url
        FROM yugioh_cards
        WHERE archetype = ?
        ORDER BY name
      `, [archetype])

      if (cards.length === 0) {
        throw new NotFoundError('Archetype not found')
      }

      // Get archetype statistics
      const [stats] = await connection.execute(`
        SELECT 
          COUNT(*) as total_cards,
          COUNT(DISTINCT card_type) as card_types,
          COUNT(DISTINCT monster_type) as monster_types,
          COUNT(DISTINCT attribute) as attributes
        FROM yugioh_cards
        WHERE archetype = ?
      `, [archetype])

      // Get card type breakdown
      const [typeBreakdown] = await connection.execute(`
        SELECT 
          card_type,
          COUNT(*) as count
        FROM yugioh_cards
        WHERE archetype = ?
        GROUP BY card_type
      `, [archetype])

      // Get monster type breakdown
      const [monsterBreakdown] = await connection.execute(`
        SELECT 
          monster_type,
          COUNT(*) as count
        FROM yugioh_cards
        WHERE archetype = ? AND monster_type IS NOT NULL
        GROUP BY monster_type
      `, [archetype])

      res.json({
        success: true,
        data: {
          archetype,
          cards,
          statistics: stats[0],
          cardTypeBreakdown: typeBreakdown,
          monsterTypeBreakdown: monsterBreakdown
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/archetypes/:archetype/cards
   * Get cards for specific archetype with filtering
   */
  router.get('/:archetype/cards', asyncHandler(async (req, res) => {
    const { archetype } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const cardType = req.query.type
    const monsterType = req.query.monsterType

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM yugioh_cards WHERE archetype = ?'
      let params = [archetype]

      if (cardType) {
        query += ' AND card_type = ?'
        params.push(cardType)
      }

      if (monsterType) {
        query += ' AND monster_type = ?'
        params.push(monsterType)
      }

      query += ' ORDER BY name LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      const countParams = params.slice(0, -2)
      const countQuery = 'SELECT COUNT(*) as total FROM yugioh_cards WHERE archetype = ?' +
        (cardType ? ' AND card_type = ?' : '') +
        (monsterType ? ' AND monster_type = ?' : '')
      
      const [countResult] = await connection.execute(countQuery, countParams)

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
   * GET /api/yugioh/archetypes/:archetype/synergies
   * Get synergies and related archetypes
   */
  router.get('/:archetype/synergies', asyncHandler(async (req, res) => {
    const { archetype } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      // Get cards that work well with this archetype
      const [synergies] = await connection.execute(`
        SELECT 
          yc.archetype as related_archetype,
          COUNT(*) as synergy_count,
          GROUP_CONCAT(DISTINCT yc.name LIMIT 5) as example_cards
        FROM yugioh_cards yc
        WHERE yc.archetype != ? AND yc.archetype IS NOT NULL
        AND (
          yc.card_type = 'Spell' OR 
          yc.card_type = 'Trap' OR
          (yc.card_type = 'Monster' AND yc.monster_type IN ('Synchro', 'Xyz', 'Link'))
        )
        GROUP BY yc.archetype
        ORDER BY synergy_count DESC
        LIMIT 10
      `, [archetype])

      res.json({
        success: true,
        data: {
          archetype,
          synergies
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/archetypes/:archetype/staples
   * Get staple cards for archetype
   */
  router.get('/:archetype/staples', asyncHandler(async (req, res) => {
    const { archetype } = req.params
    const limit = parseInt(req.query.limit) || 15

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [staples] = await connection.execute(`
        SELECT 
          ys.card_id,
          yc.name,
          yc.card_type,
          yc.monster_type,
          ys.usage_count,
          ys.avg_deck_percentage,
          ycp.usd_price
        FROM yugioh_staples ys
        JOIN yugioh_cards yc ON ys.card_id = yc.id
        LEFT JOIN yugioh_card_prices ycp ON ys.card_id = ycp.card_id
        WHERE yc.archetype = ?
        ORDER BY ys.avg_deck_percentage DESC
        LIMIT ?
      `, [archetype, limit])

      res.json({
        success: true,
        data: staples,
        archetype,
        count: staples.length
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createYugiohArchetypeRoutes
}
