import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Meta Analysis
 * Analyzes tournament results and meta trends
 */

export function createYugiohMetaAnalysisRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/meta/tier-list
   * Get meta tier list
   */
  router.get('/tier-list', asyncHandler(async (req, res) => {
    const days = parseInt(req.query.days) || 30

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [tiers] = await connection.execute(`
        SELECT 
          archetype,
          COUNT(*) as deck_count,
          ROUND(AVG(win_rate), 2) as avg_win_rate,
          ROUND(SUM(meta_share), 2) as total_meta_share,
          CASE 
            WHEN ROUND(AVG(win_rate), 2) >= 55 THEN 'S'
            WHEN ROUND(AVG(win_rate), 2) >= 50 THEN 'A'
            WHEN ROUND(AVG(win_rate), 2) >= 45 THEN 'B'
            ELSE 'C'
          END as tier
        FROM yugioh_meta_decks
        WHERE tournament_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY archetype
        ORDER BY avg_win_rate DESC
      `, [days])

      res.json({
        success: true,
        data: tiers,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/meta/staples
   * Get meta staple cards
   */
  router.get('/staples', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [staples] = await connection.execute(`
        SELECT 
          ys.card_id,
          yc.name,
          yc.card_type,
          yc.monster_type,
          yc.archetype,
          ys.usage_count,
          ys.avg_deck_percentage,
          ycp.usd_price
        FROM yugioh_staples ys
        JOIN yugioh_cards yc ON ys.card_id = yc.id
        LEFT JOIN yugioh_card_prices ycp ON ys.card_id = ycp.card_id
        ORDER BY ys.avg_deck_percentage DESC
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: staples,
        count: staples.length
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/meta/trends
   * Get meta trends over time
   */
  router.get('/trends', asyncHandler(async (req, res) => {
    const days = parseInt(req.query.days) || 90

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [trends] = await connection.execute(`
        SELECT 
          DATE(tournament_date) as date,
          archetype,
          COUNT(*) as deck_count,
          ROUND(AVG(win_rate), 2) as avg_win_rate,
          ROUND(SUM(meta_share), 2) as meta_share
        FROM yugioh_meta_decks
        WHERE tournament_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(tournament_date), archetype
        ORDER BY date DESC, meta_share DESC
      `, [days])

      res.json({
        success: true,
        data: trends,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/meta/archetype/:archetype
   * Get archetype meta details
   */
  router.get('/archetype/:archetype', asyncHandler(async (req, res) => {
    const { archetype } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [decks] = await connection.execute(`
        SELECT 
          name,
          win_rate,
          meta_share,
          tournament_source,
          tournament_date
        FROM yugioh_meta_decks
        WHERE archetype = ?
        ORDER BY tournament_date DESC
        LIMIT 10
      `, [archetype])

      if (decks.length === 0) {
        throw new NotFoundError('Archetype not found in meta')
      }

      // Get staple cards for this archetype
      const [staples] = await connection.execute(`
        SELECT 
          ys.card_id,
          yc.name,
          ys.avg_deck_percentage
        FROM yugioh_staples ys
        JOIN yugioh_cards yc ON ys.card_id = yc.id
        WHERE yc.archetype = ?
        ORDER BY ys.avg_deck_percentage DESC
        LIMIT 15
      `, [archetype])

      res.json({
        success: true,
        data: {
          archetype,
          recentDecks: decks,
          stapleCards: staples,
          avgWinRate: (decks.reduce((sum, d) => sum + d.win_rate, 0) / decks.length).toFixed(2),
          avgMetaShare: (decks.reduce((sum, d) => sum + d.meta_share, 0) / decks.length).toFixed(2)
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/meta/price-trends
   * Get price trends for meta cards
   */
  router.get('/price-trends', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 10

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [priceTrends] = await connection.execute(`
        SELECT 
          ys.card_id,
          yc.name,
          ycp.usd_price,
          ycp.updated_at,
          ys.avg_deck_percentage
        FROM yugioh_staples ys
        JOIN yugioh_cards yc ON ys.card_id = yc.id
        LEFT JOIN yugioh_card_prices ycp ON ys.card_id = ycp.card_id
        ORDER BY ycp.usd_price DESC
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: priceTrends
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/meta/archetype-comparison
   * Compare archetypes in meta
   */
  router.get('/archetype-comparison', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [comparison] = await connection.execute(`
        SELECT 
          archetype,
          COUNT(DISTINCT tournament_date) as tournament_count,
          COUNT(*) as total_decks,
          ROUND(AVG(win_rate), 2) as avg_win_rate,
          MAX(tournament_date) as latest_tournament
        FROM yugioh_meta_decks
        GROUP BY archetype
        ORDER BY latest_tournament DESC
      `)

      res.json({
        success: true,
        data: comparison
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/meta/top-decks
   * Get top performing decks
   */
  router.get('/top-decks', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20
    const days = parseInt(req.query.days) || 30

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [topDecks] = await connection.execute(`
        SELECT 
          name,
          archetype,
          win_rate,
          meta_share,
          tournament_source,
          tournament_date
        FROM yugioh_meta_decks
        WHERE tournament_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        ORDER BY win_rate DESC
        LIMIT ?
      `, [days, limit])

      res.json({
        success: true,
        data: topDecks,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createYugiohMetaAnalysisRoutes
}
