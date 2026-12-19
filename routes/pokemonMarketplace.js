import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Pokémon Card Marketplace Features
 * Implements marketplace features for buying/selling cards
 */

export function createPokemonMarketplaceRoutes(pools) {
  const router = Router()

  /**
   * POST /api/pokemon/marketplace/listings
   * Create card listing
   */
  router.post('/listings', asyncHandler(async (req, res) => {
    const { cardId, price, quantity, condition, edition, description } = req.body
    const userId = req.user?.id

    if (!cardId || !price || !quantity) {
      throw new ValidationError('Card ID, price, and quantity are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_marketplace_listings (user_id, card_id, price, quantity, condition, edition, description, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')
      `, [userId, cardId, price, quantity, condition || null, edition || null, description || null])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          cardId,
          price,
          quantity,
          status: 'Active'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/marketplace/listings
   * Get marketplace listings
   */
  router.get('/listings', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 50
    const cardId = req.query.card
    const minPrice = parseFloat(req.query.minPrice) || 0
    const maxPrice = parseFloat(req.query.maxPrice) || 999999
    const condition = req.query.condition

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit
      let query = 'SELECT pml.*, pc.name, pc.image_url, pc.rarity FROM pokemon_marketplace_listings pml JOIN pokemon_cards pc ON pml.card_id = pc.id WHERE pml.status = "Active" AND pml.price BETWEEN ? AND ?'
      let params = [minPrice, maxPrice]

      if (cardId) {
        query += ' AND pml.card_id = ?'
        params.push(cardId)
      }

      if (condition) {
        query += ' AND pml.condition = ?'
        params.push(condition)
      }

      query += ' ORDER BY pml.price ASC LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const [listings] = await connection.execute(query, params)

      // Get count
      let countQuery = 'SELECT COUNT(*) as total FROM pokemon_marketplace_listings WHERE status = "Active" AND price BETWEEN ? AND ?'
      let countParams = [minPrice, maxPrice]

      if (cardId) {
        countQuery += ' AND card_id = ?'
        countParams.push(cardId)
      }

      if (condition) {
        countQuery += ' AND condition = ?'
        countParams.push(condition)
      }

      const [countResult] = await connection.execute(countQuery, countParams)

      res.json({
        success: true,
        data: listings,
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
   * GET /api/pokemon/marketplace/listings/:listingId
   * Get listing details
   */
  router.get('/listings/:listingId', asyncHandler(async (req, res) => {
    const { listingId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [listings] = await connection.execute(`
        SELECT 
          pml.*,
          pc.name,
          pc.image_url,
          pc.rarity,
          pc.hp,
          pcp.usd_price as market_price
        FROM pokemon_marketplace_listings pml
        JOIN pokemon_cards pc ON pml.card_id = pc.id
        LEFT JOIN pokemon_card_prices pcp ON pml.card_id = pcp.card_id
        WHERE pml.id = ?
      `, [listingId])

      if (listings.length === 0) {
        throw new NotFoundError('Listing not found')
      }

      res.json({
        success: true,
        data: listings[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/pokemon/marketplace/listings/:listingId
   * Update listing
   */
  router.put('/listings/:listingId', asyncHandler(async (req, res) => {
    const { listingId } = req.params
    const { price, quantity, status, description } = req.body

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(`
        UPDATE pokemon_marketplace_listings
        SET price = ?, quantity = ?, status = ?, description = ?, updated_at = NOW()
        WHERE id = ?
      `, [price, quantity, status, description, listingId])

      res.json({
        success: true,
        message: 'Listing updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * DELETE /api/pokemon/marketplace/listings/:listingId
   * Delete listing
   */
  router.delete('/listings/:listingId', asyncHandler(async (req, res) => {
    const { listingId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(
        'DELETE FROM pokemon_marketplace_listings WHERE id = ?',
        [listingId]
      )

      res.json({
        success: true,
        message: 'Listing deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/marketplace/offers
   * Create purchase offer
   */
  router.post('/offers', asyncHandler(async (req, res) => {
    const { listingId, quantity, offerPrice } = req.body
    const userId = req.user?.id

    if (!listingId || !quantity) {
      throw new ValidationError('Listing ID and quantity are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_marketplace_offers (listing_id, buyer_id, quantity, offer_price, status)
        VALUES (?, ?, ?, ?, 'Pending')
      `, [listingId, userId, quantity, offerPrice || null])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          listingId,
          quantity,
          status: 'Pending'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/marketplace/offers/:listingId
   * Get offers for listing
   */
  router.get('/offers/:listingId', asyncHandler(async (req, res) => {
    const { listingId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [offers] = await connection.execute(`
        SELECT 
          pmo.*,
          u.username as buyer_name
        FROM pokemon_marketplace_offers pmo
        LEFT JOIN users u ON pmo.buyer_id = u.id
        WHERE pmo.listing_id = ?
        ORDER BY pmo.created_at DESC
      `, [listingId])

      res.json({
        success: true,
        data: offers
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/pokemon/marketplace/offers/:offerId
   * Accept/reject offer
   */
  router.put('/offers/:offerId', asyncHandler(async (req, res) => {
    const { offerId } = req.params
    const { status } = req.body

    if (!['Accepted', 'Rejected'].includes(status)) {
      throw new ValidationError('Status must be Accepted or Rejected')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(`
        UPDATE pokemon_marketplace_offers
        SET status = ?, updated_at = NOW()
        WHERE id = ?
      `, [status, offerId])

      res.json({
        success: true,
        message: `Offer ${status.toLowerCase()} successfully`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/marketplace/trending
   * Get trending marketplace items
   */
  router.get('/trending', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [trending] = await connection.execute(`
        SELECT 
          pml.card_id,
          pc.name,
          pc.image_url,
          COUNT(pml.id) as listing_count,
          ROUND(AVG(pml.price), 2) as avg_price,
          MIN(pml.price) as min_price,
          MAX(pml.price) as max_price,
          SUM(pml.quantity) as total_quantity
        FROM pokemon_marketplace_listings pml
        JOIN pokemon_cards pc ON pml.card_id = pc.id
        WHERE pml.status = 'Active'
        GROUP BY pml.card_id, pc.name, pc.image_url
        ORDER BY listing_count DESC
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: trending
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/marketplace/price-history/:cardId
   * Get marketplace price history for card
   */
  router.get('/price-history/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params
    const days = parseInt(req.query.days) || 30

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [history] = await connection.execute(`
        SELECT 
          DATE(created_at) as date,
          ROUND(AVG(price), 2) as avg_price,
          MIN(price) as min_price,
          MAX(price) as max_price,
          COUNT(*) as listing_count
        FROM pokemon_marketplace_listings
        WHERE card_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(created_at)
        ORDER BY date DESC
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

  return router
}

export default {
  createPokemonMarketplaceRoutes
}
