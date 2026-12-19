import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Pokémon Collection Management System
 * Manages user collections and card tracking
 */

export function createPokemonCollectionManagerRoutes(pools) {
  const router = Router()

  /**
   * POST /api/pokemon/collections
   * Create new collection
   */
  router.post('/', asyncHandler(async (req, res) => {
    const { name, description, isPublic } = req.body
    const userId = req.user?.id

    if (!name) {
      throw new ValidationError('Collection name is required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_user_collections (user_id, name, description, is_public)
        VALUES (?, ?, ?, ?)
      `, [userId, name, description || null, isPublic ? 1 : 0])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          name,
          description,
          isPublic,
          cardCount: 0
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/collections
   * Get user's collections
   */
  router.get('/', asyncHandler(async (req, res) => {
    const userId = req.user?.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [collections] = await connection.execute(`
        SELECT 
          puc.*,
          COUNT(pcc.id) as card_count,
          SUM(pcc.quantity) as total_cards
        FROM pokemon_user_collections puc
        LEFT JOIN pokemon_collection_cards pcc ON puc.id = pcc.collection_id
        WHERE puc.user_id = ?
        GROUP BY puc.id
        ORDER BY puc.created_at DESC
        LIMIT ? OFFSET ?
      `, [userId, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM pokemon_user_collections WHERE user_id = ?',
        [userId]
      )

      res.json({
        success: true,
        data: collections,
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
   * GET /api/pokemon/collections/:collectionId
   * Get collection details
   */
  router.get('/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [collections] = await connection.execute(
        'SELECT * FROM pokemon_user_collections WHERE id = ?',
        [collectionId]
      )

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          pcc.*,
          pc.name,
          pc.image_url,
          pc.rarity,
          pc.hp,
          pcp.usd_price
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        LEFT JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
        ORDER BY pc.name
      `, [collectionId])

      res.json({
        success: true,
        data: {
          ...collections[0],
          cards
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/pokemon/collections/:collectionId
   * Update collection
   */
  router.put('/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params
    const { name, description, isPublic } = req.body

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(`
        UPDATE pokemon_user_collections
        SET name = ?, description = ?, is_public = ?, updated_at = NOW()
        WHERE id = ?
      `, [name, description, isPublic ? 1 : 0, collectionId])

      res.json({
        success: true,
        message: 'Collection updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * DELETE /api/pokemon/collections/:collectionId
   * Delete collection
   */
  router.delete('/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Delete collection cards
      await connection.execute(
        'DELETE FROM pokemon_collection_cards WHERE collection_id = ?',
        [collectionId]
      )

      // Delete collection
      await connection.execute(
        'DELETE FROM pokemon_user_collections WHERE id = ?',
        [collectionId]
      )

      res.json({
        success: true,
        message: 'Collection deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/collections/:collectionId/cards
   * Add card to collection
   */
  router.post('/:collectionId/cards', asyncHandler(async (req, res) => {
    const { collectionId } = req.params
    const { cardId, quantity, condition, edition } = req.body

    if (!cardId || !quantity) {
      throw new ValidationError('Card ID and quantity are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_collection_cards (collection_id, card_id, quantity, condition, edition)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        quantity = quantity + ?,
        condition = ?,
        edition = ?
      `, [collectionId, cardId, quantity, condition || null, edition || null, quantity, condition || null, edition || null])

      res.json({
        success: true,
        message: 'Card added to collection',
        data: {
          collectionId,
          cardId,
          quantity
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/pokemon/collections/:collectionId/cards/:cardId
   * Update card in collection
   */
  router.put('/:collectionId/cards/:cardId', asyncHandler(async (req, res) => {
    const { collectionId, cardId } = req.params
    const { quantity, condition, edition } = req.body

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(`
        UPDATE pokemon_collection_cards
        SET quantity = ?, condition = ?, edition = ?
        WHERE collection_id = ? AND card_id = ?
      `, [quantity, condition || null, edition || null, collectionId, cardId])

      res.json({
        success: true,
        message: 'Card updated in collection'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * DELETE /api/pokemon/collections/:collectionId/cards/:cardId
   * Remove card from collection
   */
  router.delete('/:collectionId/cards/:cardId', asyncHandler(async (req, res) => {
    const { collectionId, cardId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(
        'DELETE FROM pokemon_collection_cards WHERE collection_id = ? AND card_id = ?',
        [collectionId, cardId]
      )

      res.json({
        success: true,
        message: 'Card removed from collection'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/collections/:collectionId/stats
   * Get collection statistics
   */
  router.get('/:collectionId/stats', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [stats] = await connection.execute(`
        SELECT 
          COUNT(DISTINCT pcc.card_id) as unique_cards,
          SUM(pcc.quantity) as total_cards,
          COUNT(DISTINCT pc.rarity) as rarity_types,
          COUNT(DISTINCT pc.types) as type_count
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        WHERE pcc.collection_id = ?
      `, [collectionId])

      const [rarityBreakdown] = await connection.execute(`
        SELECT 
          pc.rarity,
          COUNT(*) as count,
          SUM(pcc.quantity) as total_quantity
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        WHERE pcc.collection_id = ?
        GROUP BY pc.rarity
      `, [collectionId])

      const [conditionBreakdown] = await connection.execute(`
        SELECT 
          condition,
          COUNT(*) as count
        FROM pokemon_collection_cards
        WHERE collection_id = ?
        GROUP BY condition
      `, [collectionId])

      res.json({
        success: true,
        data: {
          summary: stats[0],
          rarityBreakdown,
          conditionBreakdown
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/collections/:collectionId/export
   * Export collection data
   */
  router.get('/:collectionId/export', asyncHandler(async (req, res) => {
    const { collectionId } = req.params
    const format = req.query.format || 'json'

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [collection] = await connection.execute(
        'SELECT * FROM pokemon_user_collections WHERE id = ?',
        [collectionId]
      )

      if (collection.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          pc.id,
          pc.name,
          pc.card_number,
          pc.rarity,
          pcc.quantity,
          pcc.condition,
          pcc.edition
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        WHERE pcc.collection_id = ?
      `, [collectionId])

      if (format === 'csv') {
        let csv = 'Card ID,Card Name,Card Number,Rarity,Quantity,Condition,Edition\n'
        cards.forEach(card => {
          csv += `"${card.id}","${card.name}","${card.card_number}","${card.rarity}",${card.quantity},"${card.condition || ''}","${card.edition || ''}"\n`
        })
        res.setHeader('Content-Type', 'text/csv')
        res.setHeader('Content-Disposition', `attachment; filename="collection-${collectionId}.csv"`)
        res.send(csv)
      } else {
        res.json({
          success: true,
          data: {
            collection: collection[0],
            cards
          }
        })
      }
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCollectionManagerRoutes
}
