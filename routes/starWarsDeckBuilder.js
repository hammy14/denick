import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Star Wars: Unlimited Deck Builder
 * Manages deck creation, validation, and statistics
 */

export function createStarWarsDeckBuilderRoutes(pools) {
  const router = Router()

  /**
   * POST /api/starwars/decks
   * Create a new deck
   */
  router.post('/', asyncHandler(async (req, res) => {
    const { name, leader, format, description, cards } = req.body
    const userId = req.user?.id

    if (!name || !leader || !cards) {
      throw new ValidationError('Name, leader, and cards are required')
    }

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      // Create deck
      const [deckResult] = await connection.execute(`
        INSERT INTO starwars_decks (user_id, name, leader_id, format, description)
        VALUES (?, ?, ?, ?, ?)
      `, [userId, name, leader, format || 'Constructed', description || null])

      const deckId = deckResult.insertId

      // Add cards to deck
      for (const card of cards) {
        await connection.execute(`
          INSERT INTO starwars_deck_cards (deck_id, card_id, quantity)
          VALUES (?, ?, ?)
        `, [deckId, card.id, card.quantity || 1])
      }

      res.json({
        success: true,
        data: {
          id: deckId,
          name,
          leader,
          format: format || 'Constructed',
          cardCount: cards.length
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/starwars/decks/:deckId
   * Get deck details
   */
  router.get('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [decks] = await connection.execute(`
        SELECT * FROM starwars_decks WHERE id = ?
      `, [deckId])

      if (decks.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          sdc.card_id,
          sdc.quantity,
          sc.name,
          sc.card_type,
          sc.aspects,
          sc.cost,
          sc.power,
          sc.image_url
        FROM starwars_deck_cards sdc
        JOIN starwars_cards sc ON sdc.card_id = sc.id
        WHERE sdc.deck_id = ?
      `, [deckId])

      res.json({
        success: true,
        data: {
          ...decks[0],
          cards: cards
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/starwars/decks/:deckId/stats
   * Get deck statistics
   */
  router.get('/:deckId/stats', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          sc.card_type,
          sc.aspects,
          sc.cost,
          sdc.quantity
        FROM starwars_deck_cards sdc
        JOIN starwars_cards sc ON sdc.card_id = sc.id
        WHERE sdc.deck_id = ?
      `, [deckId])

      // Calculate statistics
      const cardTypeDistribution = {}
      const aspectDistribution = {}
      const costDistribution = {}
      let totalCards = 0
      let totalCost = 0

      for (const card of cards) {
        totalCards += card.quantity
        
        // Card type distribution
        cardTypeDistribution[card.card_type] = (cardTypeDistribution[card.card_type] || 0) + card.quantity

        // Aspect distribution
        if (card.aspects) {
          const aspects = card.aspects.split(',')
          aspects.forEach(aspect => {
            const trimmed = aspect.trim()
            aspectDistribution[trimmed] = (aspectDistribution[trimmed] || 0) + card.quantity
          })
        }

        // Cost distribution
        if (card.cost) {
          costDistribution[card.cost] = (costDistribution[card.cost] || 0) + card.quantity
          totalCost += card.cost * card.quantity
        }
      }

      res.json({
        success: true,
        data: {
          totalCards,
          averageCost: totalCards > 0 ? (totalCost / totalCards).toFixed(2) : 0,
          cardTypeDistribution,
          aspectDistribution,
          costDistribution
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/starwars/decks/:deckId
   * Update deck
   */
  router.put('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { name, description, cards } = req.body

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      // Update deck info
      if (name || description) {
        await connection.execute(`
          UPDATE starwars_decks
          SET name = ?, description = ?, updated_at = NOW()
          WHERE id = ?
        `, [name, description, deckId])
      }

      // Update cards if provided
      if (cards) {
        // Remove old cards
        await connection.execute('DELETE FROM starwars_deck_cards WHERE deck_id = ?', [deckId])

        // Add new cards
        for (const card of cards) {
          await connection.execute(`
            INSERT INTO starwars_deck_cards (deck_id, card_id, quantity)
            VALUES (?, ?, ?)
          `, [deckId, card.id, card.quantity || 1])
        }
      }

      res.json({
        success: true,
        message: 'Deck updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * DELETE /api/starwars/decks/:deckId
   * Delete deck
   */
  router.delete('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      // Delete deck cards
      await connection.execute('DELETE FROM starwars_deck_cards WHERE deck_id = ?', [deckId])

      // Delete deck
      await connection.execute('DELETE FROM starwars_decks WHERE id = ?', [deckId])

      res.json({
        success: true,
        message: 'Deck deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/starwars/decks/:deckId/validate
   * Validate deck for format
   */
  router.post('/:deckId/validate', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { format } = req.body

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [deck] = await connection.execute(`
        SELECT * FROM starwars_decks WHERE id = ?
      `, [deckId])

      if (deck.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          sdc.card_id,
          sdc.quantity,
          sc.name,
          sc.card_type
        FROM starwars_deck_cards sdc
        JOIN starwars_cards sc ON sdc.card_id = sc.id
        WHERE sdc.deck_id = ?
      `, [deckId])

      const issues = []
      let isLegal = true
      let totalCards = 0

      for (const card of cards) {
        totalCards += card.quantity

        // Check for duplicate leaders
        if (card.card_type === 'Leader' && card.quantity > 1) {
          issues.push(`${card.name} is a leader card and can only have 1 copy`)
          isLegal = false
        }

        // Check for max 3 copies of non-leader cards
        if (card.card_type !== 'Leader' && card.quantity > 3) {
          issues.push(`${card.name} can have maximum 3 copies (currently ${card.quantity})`)
          isLegal = false
        }
      }

      // Check deck size (30-60 cards)
      if (totalCards < 30 || totalCards > 60) {
        issues.push(`Deck must be 30-60 cards (currently ${totalCards})`)
        isLegal = false
      }

      res.json({
        success: true,
        data: {
          isLegal,
          format: format || deck[0].format,
          issues,
          totalCards
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/starwars/decks/:deckId/suggestions
   * Get meta deck suggestions
   */
  router.get('/:deckId/suggestions', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_StarWars'].getConnection()

    try {
      const [deck] = await connection.execute(
        'SELECT leader_id FROM starwars_decks WHERE id = ?',
        [deckId]
      )

      if (deck.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      // Get meta decks with same leader
      const [metaDecks] = await connection.execute(`
        SELECT 
          name,
          win_rate,
          meta_share,
          tournament_source,
          tournament_date
        FROM starwars_meta_decks
        WHERE leader_id = ?
        ORDER BY tournament_date DESC
        LIMIT 5
      `, [deck[0].leader_id])

      res.json({
        success: true,
        data: {
          metaDecks,
          suggestions: [
            'Consider adding more removal spells',
            'Balance your aspect distribution',
            'Include card draw effects'
          ]
        }
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createStarWarsDeckBuilderRoutes
}
