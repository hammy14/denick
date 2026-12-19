import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Pokémon Card Portfolio Tracking
 * Builds portfolio tracking and analytics system
 */

export function createPokemonPortfolioTrackingRoutes(pools) {
  const router = Router()

  /**
   * GET /api/pokemon/portfolio/overview
   * Get portfolio overview
   */
  router.get('/overview', asyncHandler(async (req, res) => {
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [collections] = await connection.execute(`
        SELECT 
          COUNT(DISTINCT puc.id) as total_collections,
          SUM(COALESCE(pcc_count.card_count, 0)) as total_unique_cards,
          SUM(COALESCE(pcc_qty.total_quantity, 0)) as total_cards
        FROM pokemon_user_collections puc
        LEFT JOIN (
          SELECT collection_id, COUNT(DISTINCT card_id) as card_count
          FROM pokemon_collection_cards
          GROUP BY collection_id
        ) pcc_count ON puc.id = pcc_count.collection_id
        LEFT JOIN (
          SELECT collection_id, SUM(quantity) as total_quantity
          FROM pokemon_collection_cards
          GROUP BY collection_id
        ) pcc_qty ON puc.id = pcc_qty.collection_id
        WHERE puc.user_id = ?
      `, [userId])

      const [valuation] = await connection.execute(`
        SELECT 
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value,
          ROUND(AVG(pcp.usd_price), 2) as avg_card_price,
          MIN(pcp.usd_price) as min_price,
          MAX(pcp.usd_price) as max_price
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
      `, [userId])

      res.json({
        success: true,
        data: {
          collections: collections[0],
          valuation: valuation[0]
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/performance
   * Get portfolio performance metrics
   */
  router.get('/performance', asyncHandler(async (req, res) => {
    const userId = req.user?.id
    const days = parseInt(req.query.days) || 90

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [performance] = await connection.execute(`
        SELECT 
          DATE(pcp.updated_at) as date,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as portfolio_value,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_cards
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ? AND pcp.updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(pcp.updated_at)
        ORDER BY date DESC
      `, [userId, days])

      // Calculate growth
      const firstValue = performance[performance.length - 1]?.portfolio_value || 0
      const lastValue = performance[0]?.portfolio_value || 0
      const growth = firstValue > 0 ? ((lastValue - firstValue) / firstValue * 100).toFixed(2) : 0

      res.json({
        success: true,
        data: {
          performance,
          summary: {
            currentValue: lastValue,
            previousValue: firstValue,
            growth: parseFloat(growth),
            period: `Last ${days} days`
          }
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/allocation
   * Get portfolio allocation by rarity
   */
  router.get('/allocation', asyncHandler(async (req, res) => {
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [allocation] = await connection.execute(`
        SELECT 
          pc.rarity,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_quantity,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value,
          ROUND(SUM(pcp.usd_price * pcc.quantity) * 100.0 / (
            SELECT SUM(pcp2.usd_price * pcc2.quantity)
            FROM pokemon_collection_cards pcc2
            JOIN pokemon_user_collections puc2 ON pcc2.collection_id = puc2.id
            JOIN pokemon_card_prices pcp2 ON pcc2.card_id = pcp2.card_id
            WHERE puc2.user_id = ?
          ), 2) as percentage
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
        GROUP BY pc.rarity
        ORDER BY total_value DESC
      `, [userId, userId])

      res.json({
        success: true,
        data: allocation
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/top-cards
   * Get top cards by value
   */
  router.get('/top-cards', asyncHandler(async (req, res) => {
    const userId = req.user?.id
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [topCards] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.rarity,
          pc.image_url,
          SUM(pcc.quantity) as total_quantity,
          ROUND(pcp.usd_price, 2) as price,
          ROUND(pcp.usd_price * SUM(pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
        GROUP BY pc.id, pc.name, pc.rarity, pc.image_url, pcp.usd_price
        ORDER BY total_value DESC
        LIMIT ?
      `, [userId, limit])

      res.json({
        success: true,
        data: topCards
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/diversification
   * Get portfolio diversification metrics
   */
  router.get('/diversification', asyncHandler(async (req, res) => {
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [bySet] = await connection.execute(`
        SELECT 
          ps.id,
          ps.name,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_sets ps ON pc.set_id = ps.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
        GROUP BY ps.id, ps.name
        ORDER BY total_value DESC
      `, [userId])

      const [byType] = await connection.execute(`
        SELECT 
          pc.types,
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as total_value
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
        GROUP BY pc.types
        ORDER BY total_value DESC
      `, [userId])

      res.json({
        success: true,
        data: {
          bySet,
          byType
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/goals
   * Get portfolio goals
   */
  router.get('/goals', asyncHandler(async (req, res) => {
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [goals] = await connection.execute(`
        SELECT * FROM pokemon_portfolio_goals
        WHERE user_id = ?
        ORDER BY created_at DESC
      `, [userId])

      res.json({
        success: true,
        data: goals
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/portfolio/goals
   * Create portfolio goal
   */
  router.post('/goals', asyncHandler(async (req, res) => {
    const { name, targetValue, targetDate, description } = req.body
    const userId = req.user?.id

    if (!name || !targetValue) {
      throw new ValidationError('Name and target value are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_portfolio_goals (user_id, name, target_value, target_date, description)
        VALUES (?, ?, ?, ?, ?)
      `, [userId, name, targetValue, targetDate || null, description || null])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          name,
          targetValue
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/goals/:goalId
   * Get goal progress
   */
  router.get('/goals/:goalId', asyncHandler(async (req, res) => {
    const { goalId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [goal] = await connection.execute(
        'SELECT * FROM pokemon_portfolio_goals WHERE id = ?',
        [goalId]
      )

      if (goal.length === 0) {
        throw new NotFoundError('Goal not found')
      }

      const [currentValue] = await connection.execute(`
        SELECT 
          ROUND(SUM(pcp.usd_price * pcc.quantity), 2) as current_value
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
      `, [goal[0].user_id])

      const progress = {
        ...goal[0],
        currentValue: currentValue[0].current_value || 0,
        progressPercentage: ((currentValue[0].current_value || 0) / goal[0].target_value * 100).toFixed(2),
        remaining: Math.max(0, goal[0].target_value - (currentValue[0].current_value || 0))
      }

      res.json({
        success: true,
        data: progress
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/portfolio/insights
   * Get portfolio insights and recommendations
   */
  router.get('/insights', asyncHandler(async (req, res) => {
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Get high-value cards
      const [highValue] = await connection.execute(`
        SELECT 
          pc.name,
          ROUND(pcp.usd_price, 2) as price
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ? AND pcp.usd_price > 500
        ORDER BY pcp.usd_price DESC
        LIMIT 5
      `, [userId])

      // Get trending cards in portfolio
      const [trending] = await connection.execute(`
        SELECT 
          pc.name,
          ROUND(pcp.usd_price, 2) as current_price,
          ROUND(((pcp.usd_price - (
            SELECT usd_price FROM pokemon_card_prices 
            WHERE card_id = pc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) / (
            SELECT usd_price FROM pokemon_card_prices 
            WHERE card_id = pc.id 
            AND updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
            ORDER BY updated_at DESC LIMIT 1
          )) * 100, 2) as price_change_percent
        FROM pokemon_collection_cards pcc
        JOIN pokemon_user_collections puc ON pcc.collection_id = puc.id
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE puc.user_id = ?
        ORDER BY price_change_percent DESC
        LIMIT 5
      `, [userId])

      const insights = {
        highValueCards: highValue,
        trendingCards: trending,
        recommendations: [
          highValue.length > 0 ? 'Consider getting high-value cards professionally graded' : null,
          trending.some(t => t.price_change_percent > 20) ? 'Some cards are trending upward - good time to hold' : null,
          'Diversify across multiple sets to reduce risk'
        ].filter(Boolean)
      }

      res.json({
        success: true,
        data: insights
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonPortfolioTrackingRoutes
}
