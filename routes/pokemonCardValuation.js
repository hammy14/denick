import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * Pokémon Card Pricing and Valuation
 * Manages card pricing and collection valuation
 */

export function createPokemonCardValuationRoutes(pools) {
  const router = Router()

  /**
   * GET /api/pokemon/valuation/card/:cardId
   * Get card pricing
   */
  router.get('/card/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [prices] = await connection.execute(`
        SELECT 
          pcp.*,
          pc.name,
          pc.rarity,
          pc.image_url
        FROM pokemon_card_prices pcp
        JOIN pokemon_cards pc ON pcp.card_id = pc.id
        WHERE pcp.card_id = ?
        ORDER BY pcp.updated_at DESC
        LIMIT 1
      `, [cardId])

      if (prices.length === 0) {
        throw new NotFoundError('Card pricing not found')
      }

      res.json({
        success: true,
        data: prices[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/card/:cardId/history
   * Get card price history
   */
  router.get('/card/:cardId/history', asyncHandler(async (req, res) => {
    const { cardId } = req.params
    const days = parseInt(req.query.days) || 90

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [history] = await connection.execute(`
        SELECT 
          usd_price,
          usd_foil_price,
          updated_at
        FROM pokemon_card_prices
        WHERE card_id = ? AND updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        ORDER BY updated_at DESC
      `, [cardId, days])

      res.json({
        success: true,
        data: history,
        cardId,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/collection/:collectionId
   * Get collection valuation
   */
  router.get('/collection/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [valuation] = await connection.execute(`
        SELECT 
          SUM(pcp.usd_price * pcc.quantity) as total_value,
          SUM(pcp.usd_foil_price * pcc.quantity) as foil_value,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_cards,
          ROUND(AVG(pcp.usd_price), 2) as avg_card_price,
          MIN(pcp.usd_price) as min_price,
          MAX(pcp.usd_price) as max_price
        FROM pokemon_collection_cards pcc
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
      `, [collectionId])

      res.json({
        success: true,
        data: valuation[0],
        collectionId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/collection/:collectionId/by-rarity
   * Get collection valuation by rarity
   */
  router.get('/collection/:collectionId/by-rarity', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [breakdown] = await connection.execute(`
        SELECT 
          pc.rarity,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_quantity,
          ROUND(AVG(pcp.usd_price), 2) as avg_price,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
        GROUP BY pc.rarity
        ORDER BY total_value DESC
      `, [collectionId])

      res.json({
        success: true,
        data: breakdown,
        collectionId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/collection/:collectionId/by-set
   * Get collection valuation by set
   */
  router.get('/collection/:collectionId/by-set', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [breakdown] = await connection.execute(`
        SELECT 
          ps.id,
          ps.name,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_quantity,
          ROUND(AVG(pcp.usd_price), 2) as avg_price,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_sets ps ON pc.set_id = ps.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
        GROUP BY ps.id, ps.name
        ORDER BY total_value DESC
      `, [collectionId])

      res.json({
        success: true,
        data: breakdown,
        collectionId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/trending
   * Get trending cards by price
   */
  router.get('/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20
    const days = parseInt(req.query.days) || 7

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [trending] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.rarity,
          pcp.usd_price,
          pcp.usd_foil_price,
          (
            SELECT usd_price FROM pokemon_card_prices 
            WHERE card_id = pc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          ) as previous_price,
          ROUND(((pcp.usd_price - (
            SELECT usd_price FROM pokemon_card_prices 
            WHERE card_id = pc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) / (
            SELECT usd_price FROM pokemon_card_prices 
            WHERE card_id = pc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) * 100, 2) as price_change_percent
        FROM pokemon_card_prices pcp
        JOIN pokemon_cards pc ON pcp.card_id = pc.id
        WHERE pcp.updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        ORDER BY price_change_percent DESC
        LIMIT ?
      `, [days, days, days, days, limit])

      res.json({
        success: true,
        data: trending,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/rarity-breakdown
   * Get pricing by rarity
   */
  router.get('/rarity-breakdown', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [breakdown] = await connection.execute(`
        SELECT 
          pc.rarity,
          COUNT(*) as card_count,
          ROUND(AVG(pcp.usd_price), 2) as avg_price,
          MIN(pcp.usd_price) as min_price,
          MAX(pcp.usd_price) as max_price,
          ROUND(SUM(pcp.usd_price), 2) as total_value
        FROM pokemon_card_prices pcp
        JOIN pokemon_cards pc ON pcp.card_id = pc.id
        GROUP BY pc.rarity
        ORDER BY avg_price DESC
      `)

      res.json({
        success: true,
        data: breakdown
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/valuation/set/:setId
   * Get set pricing
   */
  router.get('/set/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [prices] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.rarity,
          pcp.usd_price,
          pcp.usd_foil_price,
          pcp.updated_at
        FROM pokemon_card_prices pcp
        JOIN pokemon_cards pc ON pcp.card_id = pc.id
        WHERE pc.set_id = ?
        ORDER BY pcp.usd_price DESC
        LIMIT ? OFFSET ?
      `, [setId, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM pokemon_card_prices pcp
        JOIN pokemon_cards pc ON pcp.card_id = pc.id
        WHERE pc.set_id = ?
      `, [setId])

      res.json({
        success: true,
        data: prices,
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
   * GET /api/pokemon/valuation/highest-value
   * Get highest value cards
   */
  router.get('/highest-value', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.rarity,
          pc.image_url,
          pcp.usd_price,
          pcp.usd_foil_price
        FROM pokemon_card_prices pcp
        JOIN pokemon_cards pc ON pcp.card_id = pc.id
        ORDER BY pcp.usd_price DESC
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: cards
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCardValuationRoutes
}
