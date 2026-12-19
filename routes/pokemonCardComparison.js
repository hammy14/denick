import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Pokémon Card Comparison Tools
 * Tools for comparing cards and collections
 */

export function createPokemonCardComparisonRoutes(pools) {
  const router = Router()

  /**
   * POST /api/pokemon/comparison/cards
   * Compare multiple cards
   */
  router.post('/cards', asyncHandler(async (req, res) => {
    const { cardIds } = req.body

    if (!cardIds || !Array.isArray(cardIds) || cardIds.length === 0) {
      throw new ValidationError('Card IDs array is required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const placeholders = cardIds.map(() => '?').join(',')
      const [cards] = await connection.execute(`
        SELECT 
          pc.*,
          pcp.usd_price,
          pcp.usd_foil_price
        FROM pokemon_cards pc
        LEFT JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE pc.id IN (${placeholders})
      `, cardIds)

      // Create comparison matrix
      const comparison = {
        cards: cards,
        attributes: {
          hp: [...new Set(cards.map(c => c.hp))].sort((a, b) => b - a),
          rarity: [...new Set(cards.map(c => c.rarity))],
          types: [...new Set(cards.flatMap(c => c.types?.split(',') || []))],
          prices: cards.map(c => ({ id: c.id, name: c.name, price: c.usd_price }))
        }
      }

      res.json({
        success: true,
        data: comparison
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/comparison/cards/:cardId1/:cardId2
   * Compare two cards
   */
  router.get('/cards/:cardId1/:cardId2', asyncHandler(async (req, res) => {
    const { cardId1, cardId2 } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [card1] = await connection.execute(`
        SELECT 
          pc.*,
          pcp.usd_price,
          pcp.usd_foil_price
        FROM pokemon_cards pc
        LEFT JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE pc.id = ?
      `, [cardId1])

      const [card2] = await connection.execute(`
        SELECT 
          pc.*,
          pcp.usd_price,
          pcp.usd_foil_price
        FROM pokemon_cards pc
        LEFT JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE pc.id = ?
      `, [cardId2])

      if (card1.length === 0 || card2.length === 0) {
        throw new NotFoundError('One or both cards not found')
      }

      const comparison = {
        card1: card1[0],
        card2: card2[0],
        differences: {
          hp: card1[0].hp !== card2[0].hp,
          rarity: card1[0].rarity !== card2[0].rarity,
          price: card1[0].usd_price !== card2[0].usd_price,
          types: card1[0].types !== card2[0].types
        },
        priceRatio: card1[0].usd_price && card2[0].usd_price ? 
          (card1[0].usd_price / card2[0].usd_price).toFixed(2) : null
      }

      res.json({
        success: true,
        data: comparison
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/comparison/collections
   * Compare multiple collections
   */
  router.post('/collections', asyncHandler(async (req, res) => {
    const { collectionIds } = req.body

    if (!collectionIds || !Array.isArray(collectionIds) || collectionIds.length < 2) {
      throw new ValidationError('At least 2 collection IDs are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const placeholders = collectionIds.map(() => '?').join(',')

      // Get collection stats
      const [collections] = await connection.execute(`
        SELECT 
          puc.id,
          puc.name,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_cards,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_user_collections puc
        LEFT JOIN pokemon_collection_cards pcc ON puc.id = pcc.collection_id
        LEFT JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.id IN (${placeholders})
        GROUP BY puc.id, puc.name
      `, collectionIds)

      // Get common cards
      const [commonCards] = await connection.execute(`
        SELECT 
          pcc.card_id,
          pc.name,
          COUNT(DISTINCT pcc.collection_id) as in_collections,
          GROUP_CONCAT(DISTINCT pcc.collection_id) as collection_ids
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        WHERE pcc.collection_id IN (${placeholders})
        GROUP BY pcc.card_id, pc.name
        HAVING in_collections > 1
      `, collectionIds)

      // Get unique cards per collection
      const uniqueByCollection = {}
      for (const collId of collectionIds) {
        const [unique] = await connection.execute(`
          SELECT 
            pcc.card_id,
            pc.name
          FROM pokemon_collection_cards pcc
          JOIN pokemon_cards pc ON pcc.card_id = pc.id
          WHERE pcc.collection_id = ?
          AND pcc.card_id NOT IN (
            SELECT pcc2.card_id FROM pokemon_collection_cards pcc2
            WHERE pcc2.collection_id IN (${placeholders})
            AND pcc2.collection_id != ?
          )
        `, [collId, ...collectionIds, collId])
        uniqueByCollection[collId] = unique
      }

      res.json({
        success: true,
        data: {
          collections,
          commonCards,
          uniqueByCollection
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/comparison/collections/:collectionId1/:collectionId2
   * Compare two collections
   */
  router.get('/collections/:collectionId1/:collectionId2', asyncHandler(async (req, res) => {
    const { collectionId1, collectionId2 } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Get collection stats
      const [col1Stats] = await connection.execute(`
        SELECT 
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_cards,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        LEFT JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
      `, [collectionId1])

      const [col2Stats] = await connection.execute(`
        SELECT 
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_cards,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        LEFT JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
      `, [collectionId2])

      // Get common cards
      const [commonCards] = await connection.execute(`
        SELECT 
          pcc1.card_id,
          pc.name,
          pcc1.quantity as col1_quantity,
          pcc2.quantity as col2_quantity
        FROM pokemon_collection_cards pcc1
        JOIN pokemon_collection_cards pcc2 ON pcc1.card_id = pcc2.card_id
        JOIN pokemon_cards pc ON pcc1.card_id = pc.id
        WHERE pcc1.collection_id = ? AND pcc2.collection_id = ?
      `, [collectionId1, collectionId2])

      // Get unique to collection 1
      const [unique1] = await connection.execute(`
        SELECT 
          pcc.card_id,
          pc.name,
          pcc.quantity
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        WHERE pcc.collection_id = ?
        AND pcc.card_id NOT IN (
          SELECT card_id FROM pokemon_collection_cards WHERE collection_id = ?
        )
      `, [collectionId1, collectionId2])

      // Get unique to collection 2
      const [unique2] = await connection.execute(`
        SELECT 
          pcc.card_id,
          pc.name,
          pcc.quantity
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        WHERE pcc.collection_id = ?
        AND pcc.card_id NOT IN (
          SELECT card_id FROM pokemon_collection_cards WHERE collection_id = ?
        )
      `, [collectionId2, collectionId1])

      res.json({
        success: true,
        data: {
          collection1: col1Stats[0],
          collection2: col2Stats[0],
          commonCards,
          uniqueToCollection1: unique1,
          uniqueToCollection2: unique2,
          similarity: {
            commonCardCount: commonCards.length,
            collection1Total: col1Stats[0].unique_cards,
            collection2Total: col2Stats[0].unique_cards,
            overlapPercentage: ((commonCards.length / Math.max(col1Stats[0].unique_cards, col2Stats[0].unique_cards)) * 100).toFixed(2)
          }
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/comparison/rarity-distribution
   * Compare rarity distribution across collections
   */
  router.get('/rarity-distribution', asyncHandler(async (req, res) => {
    const collectionIds = req.query.collections?.split(',') || []

    if (collectionIds.length === 0) {
      throw new ValidationError('At least one collection ID is required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const placeholders = collectionIds.map(() => '?').join(',')

      const [distribution] = await connection.execute(`
        SELECT 
          puc.id as collection_id,
          puc.name as collection_name,
          pc.rarity,
          COUNT(*) as card_count,
          SUM(pcc.quantity) as total_quantity
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        WHERE pcc.collection_id IN (${placeholders})
        GROUP BY puc.id, puc.name, pc.rarity
        ORDER BY puc.id, pc.rarity
      `, collectionIds)

      res.json({
        success: true,
        data: distribution
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCardComparisonRoutes
}
