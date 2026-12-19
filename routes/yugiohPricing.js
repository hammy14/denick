import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Pricing System
 * Manages card pricing and valuation
 */

export function createYugiohPricingRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/pricing/:cardId
   * Get card pricing
   */
  router.get('/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [prices] = await connection.execute(`
        SELECT 
          ycp.*,
          yc.name,
          yc.rarity,
          yc.archetype
        FROM yugioh_card_prices ycp
        JOIN yugioh_cards yc ON ycp.card_id = yc.id
        WHERE ycp.card_id = ?
        ORDER BY ycp.updated_at DESC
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
   * GET /api/yugioh/pricing/:cardId/history
   * Get card price history
   */
  router.get('/:cardId/history', asyncHandler(async (req, res) => {
    const { cardId } = req.params
    const days = parseInt(req.query.days) || 90

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [history] = await connection.execute(`
        SELECT 
          usd_price,
          usd_foil_price,
          updated_at
        FROM yugioh_card_prices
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
   * GET /api/yugioh/pricing/set/:setId
   * Get set pricing
   */
  router.get('/set/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [prices] = await connection.execute(`
        SELECT 
          yc.id,
          yc.name,
          yc.rarity,
          ycp.usd_price,
          ycp.usd_foil_price,
          ycp.updated_at
        FROM yugioh_card_prices ycp
        JOIN yugioh_cards yc ON ycp.card_id = yc.id
        WHERE yc.set_id = ?
        ORDER BY ycp.usd_price DESC
        LIMIT ? OFFSET ?
      `, [setId, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM yugioh_card_prices ycp
        JOIN yugioh_cards yc ON ycp.card_id = yc.id
        WHERE yc.set_id = ?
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
   * GET /api/yugioh/pricing/trending
   * Get trending cards by price
   */
  router.get('/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20
    const days = parseInt(req.query.days) || 7

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [trending] = await connection.execute(`
        SELECT 
          yc.id,
          yc.name,
          yc.rarity,
          ycp.usd_price,
          ycp.usd_foil_price,
          (
            SELECT usd_price FROM yugioh_card_prices 
            WHERE card_id = yc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          ) as previous_price,
          ROUND(((ycp.usd_price - (
            SELECT usd_price FROM yugioh_card_prices 
            WHERE card_id = yc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) / (
            SELECT usd_price FROM yugioh_card_prices 
            WHERE card_id = yc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) * 100, 2) as price_change_percent
        FROM yugioh_card_prices ycp
        JOIN yugioh_cards yc ON ycp.card_id = yc.id
        WHERE ycp.updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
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
   * GET /api/yugioh/pricing/collection/:collectionId
   * Get collection valuation
   */
  router.get('/collection/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [valuation] = await connection.execute(`
        SELECT 
          SUM(ycp.usd_price * ycc.quantity) as total_value,
          SUM(ycp.usd_foil_price * ycc.quantity) as foil_value,
          COUNT(DISTINCT ycc.card_id) as unique_cards,
          SUM(ycc.quantity) as total_cards,
          ROUND(AVG(ycp.usd_price), 2) as avg_card_price
        FROM yugioh_collection_cards ycc
        JOIN yugioh_card_prices ycp ON ycc.card_id = ycp.card_id
        WHERE ycc.collection_id = ?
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
   * GET /api/yugioh/pricing/rarity-breakdown
   * Get pricing by rarity
   */
  router.get('/rarity-breakdown', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [breakdown] = await connection.execute(`
        SELECT 
          yc.rarity,
          COUNT(*) as card_count,
          ROUND(AVG(ycp.usd_price), 2) as avg_price,
          MIN(ycp.usd_price) as min_price,
          MAX(ycp.usd_price) as max_price,
          ROUND(SUM(ycp.usd_price), 2) as total_value
        FROM yugioh_card_prices ycp
        JOIN yugioh_cards yc ON ycp.card_id = yc.id
        GROUP BY yc.rarity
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
   * GET /api/yugioh/pricing/archetype-breakdown
   * Get pricing by archetype
   */
  router.get('/archetype-breakdown', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [breakdown] = await connection.execute(`
        SELECT 
          yc.archetype,
          COUNT(*) as card_count,
          ROUND(AVG(ycp.usd_price), 2) as avg_price,
          MIN(ycp.usd_price) as min_price,
          MAX(ycp.usd_price) as max_price,
          ROUND(SUM(ycp.usd_price), 2) as total_value
        FROM yugioh_card_prices ycp
        JOIN yugioh_cards yc ON ycp.card_id = yc.id
        WHERE yc.archetype IS NOT NULL
        GROUP BY yc.archetype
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
  createYugiohPricingRoutes
}
