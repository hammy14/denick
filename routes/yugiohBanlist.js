import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Banlist Tracker
 * Manages banlist information and card restrictions
 */

export function createYugiohBanlistRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/banlist
   * Get current banlist
   */
  router.get('/', asyncHandler(async (req, res) => {
    const format = req.query.format || 'TCG'

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [banlist] = await connection.execute(`
        SELECT 
          yb.card_id,
          yc.name,
          yc.archetype,
          yb.status,
          yb.effective_date,
          yc.image_url
        FROM yugioh_banlist yb
        JOIN yugioh_cards yc ON yb.card_id = yc.id
        WHERE yb.format = ? AND yb.effective_date <= NOW()
        ORDER BY yb.effective_date DESC, yb.status
      `, [format])

      // Group by status
      const grouped = {
        Forbidden: [],
        Limited: [],
        'Semi-Limited': []
      }

      for (const card of banlist) {
        if (grouped[card.status]) {
          grouped[card.status].push(card)
        }
      }

      res.json({
        success: true,
        data: grouped,
        format,
        totalBanned: banlist.length
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/banlist/history
   * Get banlist history
   */
  router.get('/history', asyncHandler(async (req, res) => {
    const format = req.query.format || 'TCG'
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [history] = await connection.execute(`
        SELECT 
          yb.card_id,
          yc.name,
          yb.status,
          yb.effective_date,
          yc.archetype
        FROM yugioh_banlist yb
        JOIN yugioh_cards yc ON yb.card_id = yc.id
        WHERE yb.format = ?
        ORDER BY yb.effective_date DESC
        LIMIT ?
      `, [format, limit])

      res.json({
        success: true,
        data: history,
        format,
        count: history.length
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/banlist/card/:cardId
   * Get banlist status for specific card
   */
  router.get('/card/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [card] = await connection.execute(`
        SELECT * FROM yugioh_cards WHERE id = ?
      `, [cardId])

      if (card.length === 0) {
        throw new NotFoundError('Card not found')
      }

      const [banStatus] = await connection.execute(`
        SELECT 
          status,
          effective_date,
          format
        FROM yugioh_banlist
        WHERE card_id = ? AND effective_date <= NOW()
        ORDER BY effective_date DESC
      `, [cardId])

      res.json({
        success: true,
        data: {
          card: card[0],
          banStatus: banStatus.length > 0 ? banStatus : null,
          isBanned: banStatus.some(b => b.status === 'Forbidden'),
          isLimited: banStatus.some(b => b.status === 'Limited'),
          isSemiLimited: banStatus.some(b => b.status === 'Semi-Limited')
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/banlist/archetype/:archetype
   * Get banlist for specific archetype
   */
  router.get('/archetype/:archetype', asyncHandler(async (req, res) => {
    const { archetype } = req.params
    const format = req.query.format || 'TCG'

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [banned] = await connection.execute(`
        SELECT 
          yb.card_id,
          yc.name,
          yb.status,
          yb.effective_date,
          yc.card_type,
          yc.monster_type
        FROM yugioh_banlist yb
        JOIN yugioh_cards yc ON yb.card_id = yc.id
        WHERE yc.archetype = ? AND yb.format = ? AND yb.effective_date <= NOW()
        ORDER BY yb.status, yc.name
      `, [archetype, format])

      res.json({
        success: true,
        data: {
          archetype,
          format,
          bannedCards: banned,
          totalBanned: banned.length
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/banlist/statistics
   * Get banlist statistics
   */
  router.get('/statistics', asyncHandler(async (req, res) => {
    const format = req.query.format || 'TCG'

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [stats] = await connection.execute(`
        SELECT 
          yb.status,
          COUNT(*) as count,
          COUNT(DISTINCT yc.archetype) as archetype_count
        FROM yugioh_banlist yb
        JOIN yugioh_cards yc ON yb.card_id = yc.id
        WHERE yb.format = ? AND yb.effective_date <= NOW()
        GROUP BY yb.status
      `, [format])

      const [topArchetypes] = await connection.execute(`
        SELECT 
          yc.archetype,
          COUNT(*) as banned_count
        FROM yugioh_banlist yb
        JOIN yugioh_cards yc ON yb.card_id = yc.id
        WHERE yb.format = ? AND yb.effective_date <= NOW()
        GROUP BY yc.archetype
        ORDER BY banned_count DESC
        LIMIT 10
      `, [format])

      res.json({
        success: true,
        data: {
          format,
          statusBreakdown: stats,
          topBannedArchetypes: topArchetypes
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/banlist/changes
   * Get recent banlist changes
   */
  router.get('/changes', asyncHandler(async (req, res) => {
    const days = parseInt(req.query.days) || 90
    const format = req.query.format || 'TCG'

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [changes] = await connection.execute(`
        SELECT 
          yb.card_id,
          yc.name,
          yc.archetype,
          yb.status,
          yb.effective_date,
          yc.image_url
        FROM yugioh_banlist yb
        JOIN yugioh_cards yc ON yb.card_id = yc.id
        WHERE yb.format = ? AND yb.effective_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        ORDER BY yb.effective_date DESC
      `, [format, days])

      res.json({
        success: true,
        data: changes,
        format,
        period: `Last ${days} days`,
        count: changes.length
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createYugiohBanlistRoutes
}
