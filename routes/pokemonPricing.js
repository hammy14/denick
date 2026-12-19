import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'

/**
 * Create Pokémon Pricing routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createPokemonPricingRoutes(pools) {
  const router = Router()

  /**
   * GET /api/pokemon/pricing/:cardId
   * Get card pricing information
   */
  router.get('/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Get card info
      const [cards] = await connection.execute(`
        SELECT id, name, image_url FROM pokemon_cards WHERE id = ?
      `, [cardId])

      if (cards.length === 0) {
        throw new NotFoundError('Card not found')
      }

      // Get pricing data
      const [prices] = await connection.execute(`
        SELECT 
          market_price,
          bid_price,
          listing_price,
          low_price,
          mid_price,
          high_price,
          source,
          updated_at
        FROM pokemon_card_prices
        WHERE card_id = ?
        ORDER BY updated_at DESC
        LIMIT 1
      `, [cardId])

      res.json({
        success: true,
        data: {
          card: cards[0],
          pricing: prices[0] || null
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/pricing/:cardId/history
   * Get card price history
   */
  router.get('/:cardId/history', asyncHandler(async (req, res) => {
    const { cardId } = req.params
    const days = parseInt(req.query.days) || 30

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [history] = await connection.execute(`
        SELECT 
          market_price,
          bid_price,
          listing_price,
          low_price,
          mid_price,
          high_price,
          source,
          updated_at
        FROM pokemon_card_prices
        WHERE card_id = ? AND updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        ORDER BY updated_at ASC
      `, [cardId, days])

      res.json({
        success: true,
        data: history
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/pricing/set/:setId
   * Get pricing for all cards in a set
   */
  router.get('/set/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const limit = parseInt(req.query.limit) || 100

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.card_number,
          pcp.market_price,
          pcp.bid_price,
          pcp.listing_price,
          pcp.updated_at
        FROM pokemon_cards pc
        LEFT JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE pc.set_id = ?
        ORDER BY pcp.market_price DESC
        LIMIT ?
      `, [setId, limit])

      res.json({
        success: true,
        data: cards
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/pricing/:cardId/update
   * Update card pricing (admin only)
   */
  router.post('/:cardId/update', asyncHandler(async (req, res) => {
    const { cardId } = req.params
    const { marketPrice, bidPrice, listingPrice, lowPrice, midPrice, highPrice, source } = req.body

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(`
        INSERT INTO pokemon_card_prices (
          card_id, market_price, bid_price, listing_price, low_price, mid_price, high_price, source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        cardId,
        marketPrice || null,
        bidPrice || null,
        listingPrice || null,
        lowPrice || null,
        midPrice || null,
        highPrice || null,
        source || 'manual'
      ])

      res.json({
        success: true,
        message: 'Pricing updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/pricing/trending
   * Get trending cards by price
   */
  router.get('/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.image_url,
          pcp.market_price,
          pcp.updated_at,
          (
            SELECT market_price FROM pokemon_card_prices 
            WHERE card_id = pc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
            ORDER BY updated_at DESC LIMIT 1
          ) as price_7d_ago
        FROM pokemon_cards pc
        JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE pcp.updated_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)
        ORDER BY pcp.market_price DESC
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

  /**
   * GET /api/pokemon/pricing/collection/:collectionId
   * Get total collection value
   */
  router.get('/collection/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [valuation] = await connection.execute(`
        SELECT 
          SUM(pcp.market_price * cc.quantity) as total_value,
          COUNT(DISTINCT cc.card_id) as unique_cards,
          SUM(cc.quantity) as total_cards,
          AVG(pcp.market_price) as average_card_price,
          MIN(pcp.market_price) as lowest_card_price,
          MAX(pcp.market_price) as highest_card_price
        FROM collection_cards cc
        JOIN pokemon_card_prices pcp ON cc.card_id = pcp.card_id
        WHERE cc.collection_id = ?
      `, [collectionId])

      res.json({
        success: true,
        data: valuation[0]
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonPricingRoutes
}
