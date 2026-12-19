import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * MTG Meta Analysis
 * Analyzes tournament results and meta trends
 */

export function createMTGMetaAnalysisRoutes(pools) {
  const router = Router()

  /**
   * GET /api/mtg/meta/tier-list
   * Get meta tier list
   */
  router.get('/tier-list', asyncHandler(async (req, res) => {
    const format = req.query.format || 'Standard'
    const days = parseInt(req.query.days) || 30

    const connection = await pools['tex7275_MTG'].getConnection()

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
        FROM mtg_meta_decks
        WHERE format = ? AND tournament_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY archetype
        ORDER BY avg_win_rate DESC
      `, [format, days])

      res.json({
        success: true,
        data: tiers,
        format,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/meta/staples
   * Get meta staple cards
   */
  router.get('/staples', asyncHandler(async (req, res) => {
    const format = req.query.format || 'Standard'
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [staples] = await connection.execute(`
        SELECT 
          ms.card_id,
          mc.name,
          mc.type_line,
          mc.mana_cost,
          ms.usage_count,
          ms.avg_deck_percentage,
          mcp.usd_price
        FROM mtg_staples ms
        JOIN mtg_cards mc ON ms.card_id = mc.id
        LEFT JOIN mtg_card_prices mcp ON ms.card_id = mcp.card_id
        WHERE ms.format = ?
        ORDER BY ms.avg_deck_percentage DESC
        LIMIT ?
      `, [format, limit])

      res.json({
        success: true,
        data: staples,
        format,
        count: staples.length
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/meta/trends
   * Get meta trends over time
   */
  router.get('/trends', asyncHandler(async (req, res) => {
    const format = req.query.format || 'Standard'
    const days = parseInt(req.query.days) || 90

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [trends] = await connection.execute(`
        SELECT 
          DATE(tournament_date) as date,
          archetype,
          COUNT(*) as deck_count,
          ROUND(AVG(win_rate), 2) as avg_win_rate,
          ROUND(SUM(meta_share), 2) as meta_share
        FROM mtg_meta_decks
        WHERE format = ? AND tournament_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(tournament_date), archetype
        ORDER BY date DESC, meta_share DESC
      `, [format, days])

      res.json({
        success: true,
        data: trends,
        format,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/meta/archetype/:archetype
   * Get archetype details
   */
  router.get('/archetype/:archetype', asyncHandler(async (req, res) => {
    const { archetype } = req.params
    const format = req.query.format || 'Standard'

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [decks] = await connection.execute(`
        SELECT 
          name,
          win_rate,
          meta_share,
          tournament_source,
          tournament_date
        FROM mtg_meta_decks
        WHERE archetype = ? AND format = ?
        ORDER BY tournament_date DESC
        LIMIT 10
      `, [archetype, format])

      if (decks.length === 0) {
        throw new NotFoundError('Archetype not found')
      }

      // Get staple cards for this archetype
      const [staples] = await connection.execute(`
        SELECT 
          ms.card_id,
          mc.name,
          ms.avg_deck_percentage
        FROM mtg_staples ms
        JOIN mtg_cards mc ON ms.card_id = mc.id
        WHERE ms.format = ?
        ORDER BY ms.avg_deck_percentage DESC
        LIMIT 15
      `, [format])

      res.json({
        success: true,
        data: {
          archetype,
          format,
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
   * GET /api/mtg/meta/price-trends
   * Get price trends for meta cards
   */
  router.get('/price-trends', asyncHandler(async (req, res) => {
    const format = req.query.format || 'Standard'
    const limit = parseInt(req.query.limit) || 10

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [priceTrends] = await connection.execute(`
        SELECT 
          ms.card_id,
          mc.name,
          mcp.usd_price,
          mcp.updated_at,
          ms.avg_deck_percentage
        FROM mtg_staples ms
        JOIN mtg_cards mc ON ms.card_id = mc.id
        LEFT JOIN mtg_card_prices mcp ON ms.card_id = mcp.card_id
        WHERE ms.format = ?
        ORDER BY mcp.usd_price DESC
        LIMIT ?
      `, [format, limit])

      res.json({
        success: true,
        data: priceTrends,
        format
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/meta/format-comparison
   * Compare meta across formats
   */
  router.get('/format-comparison', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [comparison] = await connection.execute(`
        SELECT 
          format,
          COUNT(DISTINCT archetype) as archetype_count,
          COUNT(*) as total_decks,
          ROUND(AVG(win_rate), 2) as avg_win_rate,
          MAX(tournament_date) as latest_tournament
        FROM mtg_meta_decks
        GROUP BY format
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

  return router
}

export default {
  createMTGMetaAnalysisRoutes
}
