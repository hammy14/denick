import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * MTG Pricing System
 * Manages card pricing and valuation
 */

export function createMTGPricingRoutes(pools) {
  const router = Router()

  /**
   * GET /api/mtg/pricing/:cardId
   * Get card pricing
   */
  router.get('/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [prices] = await connection.execute(`
        SELECT 
          mcp.*,
          mc.name,
          mc.rarity
        FROM mtg_card_prices mcp
        JOIN mtg_cards mc ON mcp.card_id = mc.id
        WHERE mcp.card_id = ?
        ORDER BY mcp.updated_at DESC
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
   * GET /api/mtg/pricing/:cardId/history
   * Get card price history
   */
  router.get('/:cardId/history', asyncHandler(async (req, res) => {
    const { cardId } = req.params
    const days = parseInt(req.query.days) || 90

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [history] = await connection.execute(`
        SELECT 
          usd_price,
          usd_foil_price,
          updated_at
        FROM mtg_card_prices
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
   * GET /api/mtg/pricing/set/:setId
   * Get set pricing
   */
  router.get('/set/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [prices] = await connection.execute(`
        SELECT 
          mc.id,
          mc.name,
          mc.rarity,
          mcp.usd_price,
          mcp.usd_foil_price,
          mcp.updated_at
        FROM mtg_card_prices mcp
        JOIN mtg_cards mc ON mcp.card_id = mc.id
        WHERE mc.set_id = ?
        ORDER BY mcp.usd_price DESC
        LIMIT ? OFFSET ?
      `, [setId, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM mtg_card_prices mcp
        JOIN mtg_cards mc ON mcp.card_id = mc.id
        WHERE mc.set_id = ?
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
   * GET /api/mtg/pricing/trending
   * Get trending cards by price
   */
  router.get('/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20
    const days = parseInt(req.query.days) || 7

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [trending] = await connection.execute(`
        SELECT 
          mc.id,
          mc.name,
          mc.rarity,
          mcp.usd_price,
          mcp.usd_foil_price,
          (
            SELECT usd_price FROM mtg_card_prices 
            WHERE card_id = mc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          ) as previous_price,
          ROUND(((mcp.usd_price - (
            SELECT usd_price FROM mtg_card_prices 
            WHERE card_id = mc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) / (
            SELECT usd_price FROM mtg_card_prices 
            WHERE card_id = mc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) * 100, 2) as price_change_percent
        FROM mtg_card_prices mcp
        JOIN mtg_cards mc ON mcp.card_id = mc.id
        WHERE mcp.updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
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
   * GET /api/mtg/pricing/collection/:collectionId
   * Get collection valuation
   */
  router.get('/collection/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [valuation] = await connection.execute(`
        SELECT 
          SUM(mcp.usd_price * mcc.quantity) as total_value,
          SUM(mcp.usd_foil_price * mcc.quantity) as foil_value,
          COUNT(DISTINCT mcc.card_id) as unique_cards,
          SUM(mcc.quantity) as total_cards,
          ROUND(AVG(mcp.usd_price), 2) as avg_card_price
        FROM mtg_collection_cards mcc
        JOIN mtg_card_prices mcp ON mcc.card_id = mcp.card_id
        WHERE mcc.collection_id = ?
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
   * GET /api/mtg/pricing/rarity-breakdown
   * Get pricing by rarity
   */
  router.get('/rarity-breakdown', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [breakdown] = await connection.execute(`
        SELECT 
          mc.rarity,
          COUNT(*) as card_count,
          ROUND(AVG(mcp.usd_price), 2) as avg_price,
          MIN(mcp.usd_price) as min_price,
          MAX(mcp.usd_price) as max_price,
          ROUND(SUM(mcp.usd_price), 2) as total_value
        FROM mtg_card_prices mcp
        JOIN mtg_cards mc ON mcp.card_id = mc.id
        GROUP BY mc.rarity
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

  return router
}

export default {
  createMTGPricingRoutes
}
