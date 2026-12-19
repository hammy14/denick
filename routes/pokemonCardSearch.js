import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Pokémon Card Search and Filtering
 * Advanced search and filtering for Pokémon cards
 */

export function createPokemonCardSearchRoutes(pools) {
  const router = Router()

  /**
   * GET /api/pokemon/search
   * Advanced card search with multiple filters
   */
  router.get('/search', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const search = req.query.q || ''
    const setId = req.query.set
    const rarity = req.query.rarity
    const type = req.query.type
    const hp = req.query.hp
    const sortBy = req.query.sort || 'name'
    const sortOrder = req.query.order || 'ASC'

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM pokemon_cards WHERE 1=1'
      let params = []

      if (search) {
        query += ' AND (name LIKE ? OR id LIKE ?)'
        params.push(`%${search}%`, `%${search}%`)
      }

      if (setId) {
        query += ' AND set_id = ?'
        params.push(setId)
      }

      if (rarity) {
        query += ' AND rarity = ?'
        params.push(rarity)
      }

      if (type) {
        query += ' AND types LIKE ?'
        params.push(`%${type}%`)
      }

      if (hp) {
        query += ' AND hp = ?'
        params.push(hp)
      }

      // Validate sort column
      const allowedSortColumns = ['name', 'hp', 'card_number', 'rarity', 'created_at']
      const sortColumn = allowedSortColumns.includes(sortBy) ? sortBy : 'name'
      const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC'

      query += ` ORDER BY ${sortColumn} ${order} LIMIT ? OFFSET ?`
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM pokemon_cards WHERE 1=1'
      let countParams = []

      if (search) {
        countQuery += ' AND (name LIKE ? OR id LIKE ?)'
        countParams.push(`%${search}%`, `%${search}%`)
      }
      if (setId) {
        countQuery += ' AND set_id = ?'
        countParams.push(setId)
      }
      if (rarity) {
        countQuery += ' AND rarity = ?'
        countParams.push(rarity)
      }
      if (type) {
        countQuery += ' AND types LIKE ?'
        countParams.push(`%${type}%`)
      }
      if (hp) {
        countQuery += ' AND hp = ?'
        countParams.push(hp)
      }

      const [countResult] = await connection.execute(countQuery, countParams)

      res.json({
        success: true,
        data: cards,
        pagination: {
          page,
          limit,
          total: countResult[0].total,
          pages: Math.ceil(countResult[0].total / limit)
        },
        filters: {
          search,
          set: setId,
          rarity,
          type,
          hp,
          sortBy: sortColumn,
          sortOrder: order
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/search/advanced
   * Advanced search with complex queries
   */
  router.get('/search/advanced', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const minHp = parseInt(req.query.minHp) || 0
    const maxHp = parseInt(req.query.maxHp) || 999
    const types = req.query.types?.split(',') || []
    const rarities = req.query.rarities?.split(',') || []
    const sets = req.query.sets?.split(',') || []

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT * FROM pokemon_cards WHERE hp BETWEEN ? AND ?'
      let params = [minHp, maxHp]

      if (types.length > 0) {
        const typeConditions = types.map(() => 'types LIKE ?').join(' OR ')
        query += ` AND (${typeConditions})`
        types.forEach(t => params.push(`%${t}%`))
      }

      if (rarities.length > 0) {
        const rarityPlaceholders = rarities.map(() => '?').join(',')
        query += ` AND rarity IN (${rarityPlaceholders})`
        params.push(...rarities)
      }

      if (sets.length > 0) {
        const setPlaceholders = sets.map(() => '?').join(',')
        query += ` AND set_id IN (${setPlaceholders})`
        params.push(...sets)
      }

      query += ' ORDER BY name ASC LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [cards] = await connection.execute(query, params)

      // Get count
      let countQuery = 'SELECT COUNT(*) as total FROM pokemon_cards WHERE hp BETWEEN ? AND ?'
      let countParams = [minHp, maxHp]

      if (types.length > 0) {
        const typeConditions = types.map(() => 'types LIKE ?').join(' OR ')
        countQuery += ` AND (${typeConditions})`
        types.forEach(t => countParams.push(`%${t}%`))
      }

      if (rarities.length > 0) {
        const rarityPlaceholders = rarities.map(() => '?').join(',')
        countQuery += ` AND rarity IN (${rarityPlaceholders})`
        countParams.push(...rarities)
      }

      if (sets.length > 0) {
        const setPlaceholders = sets.map(() => '?').join(',')
        countQuery += ` AND set_id IN (${setPlaceholders})`
        countParams.push(...sets)
      }

      const [countResult] = await connection.execute(countQuery, countParams)

      res.json({
        success: true,
        data: cards,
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
   * GET /api/pokemon/search/filters
   * Get available filter options
   */
  router.get('/search/filters', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [rarities] = await connection.execute(
        'SELECT DISTINCT rarity FROM pokemon_cards WHERE rarity IS NOT NULL ORDER BY rarity'
      )

      const [types] = await connection.execute(
        'SELECT DISTINCT types FROM pokemon_cards WHERE types IS NOT NULL'
      )

      const [hpValues] = await connection.execute(
        'SELECT DISTINCT hp FROM pokemon_cards WHERE hp IS NOT NULL ORDER BY hp'
      )

      const [sets] = await connection.execute(
        'SELECT id, name FROM pokemon_sets ORDER BY name'
      )

      // Parse types from comma-separated values
      const typeSet = new Set()
      types.forEach(row => {
        if (row.types) {
          row.types.split(',').forEach(t => typeSet.add(t.trim()))
        }
      })

      res.json({
        success: true,
        data: {
          rarities: rarities.map(r => r.rarity),
          types: Array.from(typeSet).sort(),
          hpValues: hpValues.map(h => h.hp),
          sets: sets
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/search/by-type/:type
   * Search cards by type
   */
  router.get('/search/by-type/:type', asyncHandler(async (req, res) => {
    const { type } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT * FROM pokemon_cards
        WHERE types LIKE ?
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [`%${type}%`, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM pokemon_cards WHERE types LIKE ?',
        [`%${type}%`]
      )

      res.json({
        success: true,
        data: cards,
        type,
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
   * GET /api/pokemon/search/by-rarity/:rarity
   * Search cards by rarity
   */
  router.get('/search/by-rarity/:rarity', asyncHandler(async (req, res) => {
    const { rarity } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [cards] = await connection.execute(`
        SELECT * FROM pokemon_cards
        WHERE rarity = ?
        ORDER BY name
        LIMIT ? OFFSET ?
      `, [rarity, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM pokemon_cards WHERE rarity = ?',
        [rarity]
      )

      res.json({
        success: true,
        data: cards,
        rarity,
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
   * GET /api/pokemon/search/trending
   * Get trending cards
   */
  router.get('/search/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20
    const days = parseInt(req.query.days) || 30

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [trending] = await connection.execute(`
        SELECT 
          pc.*,
          COUNT(pcc.id) as collection_count,
          ROUND(AVG(pcp.usd_price), 2) as avg_price
        FROM pokemon_cards pc
        LEFT JOIN pokemon_collection_cards pcc ON pc.id = pcc.card_id
        LEFT JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE pcc.added_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY pc.id
        ORDER BY collection_count DESC
        LIMIT ?
      `, [days, limit])

      res.json({
        success: true,
        data: trending,
        period: `Last ${days} days`
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCardSearchRoutes
}
