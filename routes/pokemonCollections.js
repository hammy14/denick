import { Router } from 'express'
import { asyncHandler, APIError, ValidationError, NotFoundError, AuthorizationError } from './errorHandler.js'

/**
 * Create Pokémon Collections routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createPokemonCollectionsRoutes(pools) {
  const router = Router()

  /**
   * POST /api/pokemon/collections
   * Create a new collection
   */
  router.post('/', asyncHandler(async (req, res) => {
    const { name, description, isPublic } = req.body
    const userId = req.user?.id

    if (!userId) {
      throw new AuthorizationError('User not authenticated')
    }

    if (!name || name.trim().length === 0) {
      throw new ValidationError('Collection name is required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO user_collections (user_id, name, description, is_public)
        VALUES (?, ?, ?, ?)
      `, [userId, name, description || null, isPublic || false])

      res.status(201).json({
        success: true,
        message: 'Collection created successfully',
        data: {
          id: result.insertId,
          name,
          description,
          isPublic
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

    if (!userId) {
      throw new AuthorizationError('User not authenticated')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [collections] = await connection.execute(`
        SELECT id, name, description, is_public, created_at, updated_at
        FROM user_collections
        WHERE user_id = ?
        ORDER BY created_at DESC
      `, [userId])

      res.json({
        success: true,
        data: collections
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
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [collections] = await connection.execute(`
        SELECT * FROM user_collections WHERE id = ?
      `, [collectionId])

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      const collection = collections[0]

      // Check if user has access
      if (collection.user_id !== userId && !collection.is_public) {
        throw new AuthorizationError('Access denied')
      }

      // Get collection cards
      const [cards] = await connection.execute(`
        SELECT 
          cc.id,
          cc.card_id,
          cc.quantity,
          cc.condition,
          cc.grade,
          cc.purchase_price,
          cc.purchase_date,
          pc.name,
          pc.image_url,
          pcp.market_price
        FROM collection_cards cc
        JOIN pokemon_cards pc ON cc.card_id = pc.id
        LEFT JOIN pokemon_card_prices pcp ON pc.id = pcp.card_id
        WHERE cc.collection_id = ?
        ORDER BY pc.name
      `, [collectionId])

      // Calculate statistics
      const totalCards = cards.reduce((sum, card) => sum + card.quantity, 0)
      const totalValue = cards.reduce((sum, card) => sum + (card.market_price || 0) * card.quantity, 0)
      const averageGrade = cards.length > 0
        ? (cards.reduce((sum, card) => sum + (card.grade || 0), 0) / cards.length).toFixed(1)
        : null

      res.json({
        success: true,
        data: {
          ...collection,
          cards,
          statistics: {
            totalCards,
            totalValue: totalValue.toFixed(2),
            averageGrade,
            uniqueCards: cards.length
          }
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
    const userId = req.user?.id

    if (!userId) {
      throw new AuthorizationError('User not authenticated')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Check ownership
      const [collections] = await connection.execute(`
        SELECT user_id FROM user_collections WHERE id = ?
      `, [collectionId])

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      if (collections[0].user_id !== userId) {
        throw new AuthorizationError('Access denied')
      }

      // Update collection
      await connection.execute(`
        UPDATE user_collections
        SET name = ?, description = ?, is_public = ?, updated_at = NOW()
        WHERE id = ?
      `, [name, description || null, isPublic || false, collectionId])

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
    const userId = req.user?.id

    if (!userId) {
      throw new AuthorizationError('User not authenticated')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Check ownership
      const [collections] = await connection.execute(`
        SELECT user_id FROM user_collections WHERE id = ?
      `, [collectionId])

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      if (collections[0].user_id !== userId) {
        throw new AuthorizationError('Access denied')
      }

      // Delete collection (cascade delete will remove cards)
      await connection.execute(`
        DELETE FROM user_collections WHERE id = ?
      `, [collectionId])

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
    const { cardId, quantity, condition, grade, purchasePrice, purchaseDate } = req.body
    const userId = req.user?.id

    if (!userId) {
      throw new AuthorizationError('User not authenticated')
    }

    if (!cardId) {
      throw new ValidationError('Card ID is required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Check ownership
      const [collections] = await connection.execute(`
        SELECT user_id FROM user_collections WHERE id = ?
      `, [collectionId])

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      if (collections[0].user_id !== userId) {
        throw new AuthorizationError('Access denied')
      }

      // Add or update card
      await connection.execute(`
        INSERT INTO collection_cards (
          collection_id, card_id, quantity, condition, grade, purchase_price, purchase_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          quantity = quantity + VALUES(quantity),
          condition = COALESCE(VALUES(condition), condition),
          grade = COALESCE(VALUES(grade), grade),
          purchase_price = COALESCE(VALUES(purchase_price), purchase_price),
          purchase_date = COALESCE(VALUES(purchase_date), purchase_date),
          updated_at = NOW()
      `, [
        collectionId,
        cardId,
        quantity || 1,
        condition || null,
        grade || null,
        purchasePrice || null,
        purchaseDate || null
      ])

      res.status(201).json({
        success: true,
        message: 'Card added to collection'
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
    const userId = req.user?.id

    if (!userId) {
      throw new AuthorizationError('User not authenticated')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Check ownership
      const [collections] = await connection.execute(`
        SELECT user_id FROM user_collections WHERE id = ?
      `, [collectionId])

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      if (collections[0].user_id !== userId) {
        throw new AuthorizationError('Access denied')
      }

      // Remove card
      await connection.execute(`
        DELETE FROM collection_cards
        WHERE collection_id = ? AND card_id = ?
      `, [collectionId, cardId])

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
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Check access
      const [collections] = await connection.execute(`
        SELECT * FROM user_collections WHERE id = ?
      `, [collectionId])

      if (collections.length === 0) {
        throw new NotFoundError('Collection not found')
      }

      const collection = collections[0]
      if (collection.user_id !== userId && !collection.is_public) {
        throw new AuthorizationError('Access denied')
      }

      // Get statistics
      const [stats] = await connection.execute(`
        SELECT 
          COUNT(DISTINCT cc.card_id) as unique_cards,
          SUM(cc.quantity) as total_cards,
          SUM(pcp.market_price * cc.quantity) as total_value,
          AVG(cc.grade) as average_grade,
          MIN(cc.purchase_date) as oldest_card,
          MAX(cc.purchase_date) as newest_card
        FROM collection_cards cc
        LEFT JOIN pokemon_card_prices pcp ON cc.card_id = pcp.card_id
        WHERE cc.collection_id = ?
      `, [collectionId])

      res.json({
        success: true,
        data: stats[0]
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCollectionsRoutes
}
