import { Router } from 'express'
import { asyncHandler, NotFoundError } from './errorHandler.js'

/**
 * MTG Color Identity System
 * Manages color identity tracking for Commander and other formats
 */

const COLOR_COMBINATIONS = {
  'W': { name: 'White', hex: '#F0E68C' },
  'U': { name: 'Blue', hex: '#4169E1' },
  'B': { name: 'Black', hex: '#2F4F4F' },
  'R': { name: 'Red', hex: '#FF4500' },
  'G': { name: 'Green', hex: '#228B22' },
  'WU': { name: 'Azorius', hex: '#E8E8E8' },
  'WB': { name: 'Orzhov', hex: '#D3D3D3' },
  'WR': { name: 'Boros', hex: '#FFD700' },
  'WG': { name: 'Selesnya', hex: '#90EE90' },
  'UB': { name: 'Dimir', hex: '#4B0082' },
  'UR': { name: 'Izzet', hex: '#FF6347' },
  'UG': { name: 'Simic', hex: '#00CED1' },
  'BR': { name: 'Rakdos', hex: '#8B0000' },
  'BG': { name: 'Golgari', hex: '#556B2F' },
  'RG': { name: 'Gruul', hex: '#FF8C00' },
  'WUB': { name: 'Esper', hex: '#C0C0C0' },
  'WUR': { name: 'Jeskai', hex: '#FFB6C1' },
  'WUG': { name: 'Bant', hex: '#87CEEB' },
  'WBR': { name: 'Mardu', hex: '#A9A9A9' },
  'WBG': { name: 'Abzan', hex: '#8FBC8F' },
  'WRG': { name: 'Naya', hex: '#FFA500' },
  'UBR': { name: 'Grixis', hex: '#4169E1' },
  'UBG': { name: 'Sultai', hex: '#20B2AA' },
  'URG': { name: 'Temur', hex: '#32CD32' },
  'BRG': { name: 'Jund', hex: '#8B4513' },
  'WUBR': { name: 'Breya', hex: '#DAA520' },
  'WUBG': { name: 'Roon', hex: '#87CEEB' },
  'WURG': { name: 'Narset', hex: '#FFD700' },
  'WBRG': { name: 'Saskia', hex: '#CD853F' },
  'UBRG': { name: 'Yidris', hex: '#9932CC' },
  'WUBRG': { name: 'Five Color', hex: '#FFFFFF' }
}

/**
 * Create MTG Color Identity routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createMTGColorIdentityRoutes(pools) {
  const router = Router()

  /**
   * GET /api/mtg/colors
   * Get all color combinations
   */
  router.get('/colors', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: COLOR_COMBINATIONS
    })
  }))

  /**
   * GET /api/mtg/colors/:colorIdentity
   * Get cards by color identity
   */
  router.get('/cards/:colorIdentity', asyncHandler(async (req, res) => {
    const { colorIdentity } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    if (!COLOR_COMBINATIONS[colorIdentity]) {
      throw new NotFoundError(`Color identity "${colorIdentity}" not found`)
    }

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const offset = (page - 1) * limit

      // Build color filter
      const colors = colorIdentity.split('')
      let colorFilter = colors.map(() => 'colors LIKE ?').join(' AND ')
      let colorParams = colors.map(c => `%${c}%`)

      const [cards] = await connection.execute(`
        SELECT 
          id, name, card_number, set_id, rarity, type_line, mana_cost, colors, image_url
        FROM mtg_cards
        WHERE ${colorFilter}
        LIMIT ? OFFSET ?
      `, [...colorParams, limit, offset])

      const [countResult] = await connection.execute(`
        SELECT COUNT(*) as total FROM mtg_cards
        WHERE ${colorFilter}
      `, colorParams)

      res.json({
        success: true,
        data: cards,
        colorIdentity: colorIdentity,
        colorInfo: COLOR_COMBINATIONS[colorIdentity],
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
   * GET /api/mtg/colors/mana-curve/:colorIdentity
   * Get mana curve for color identity
   */
  router.get('/mana-curve/:colorIdentity', asyncHandler(async (req, res) => {
    const { colorIdentity } = req.params

    if (!COLOR_COMBINATIONS[colorIdentity]) {
      throw new NotFoundError(`Color identity "${colorIdentity}" not found`)
    }

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const colors = colorIdentity.split('')
      let colorFilter = colors.map(() => 'colors LIKE ?').join(' AND ')
      let colorParams = colors.map(c => `%${c}%`)

      const [manaCurve] = await connection.execute(`
        SELECT 
          CAST(SUBSTRING_INDEX(mana_cost, '{', -1) AS UNSIGNED) as cmc,
          COUNT(*) as count
        FROM mtg_cards
        WHERE ${colorFilter}
        GROUP BY cmc
        ORDER BY cmc
      `, colorParams)

      res.json({
        success: true,
        data: manaCurve,
        colorIdentity: colorIdentity,
        colorInfo: COLOR_COMBINATIONS[colorIdentity]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/colors/recommendations
   * Get color combination recommendations
   */
  router.get('/recommendations', asyncHandler(async (req, res) => {
    const colors = req.query.colors ? req.query.colors.split('') : []

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const recommendations = []

      // Get cards that match the selected colors
      if (colors.length > 0) {
        let colorFilter = colors.map(() => 'colors LIKE ?').join(' AND ')
        let colorParams = colors.map(c => `%${c}%`)

        const [cards] = await connection.execute(`
          SELECT 
            id, name, colors, type_line, rarity
          FROM mtg_cards
          WHERE ${colorFilter}
          LIMIT 20
        `, colorParams)

        recommendations.push({
          type: 'matching_colors',
          description: `Cards with ${colors.join(', ')} colors`,
          cards: cards
        })
      }

      res.json({
        success: true,
        data: recommendations,
        selectedColors: colors
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/colors/stats
   * Get color statistics
   */
  router.get('/stats', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [stats] = await connection.execute(`
        SELECT 
          colors,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM mtg_cards), 2) as percentage,
          AVG(CAST(SUBSTRING_INDEX(mana_cost, '{', -1) AS UNSIGNED)) as avg_cmc
        FROM mtg_cards
        WHERE colors IS NOT NULL
        GROUP BY colors
        ORDER BY count DESC
      `)

      res.json({
        success: true,
        data: stats
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  COLOR_COMBINATIONS,
  createMTGColorIdentityRoutes
}
