import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Disney Lorcana Deck Builder
 * Manages deck creation, validation, and statistics
 */

export function createLorcanaDeckBuilderRoutes(pools) {
  const router = Router()

  /**
   * POST /api/lorcana/decks
   * Create a new deck
   */
  router.post('/', asyncHandler(async (req, res) => {
    const { name, inkColors, description, cards } = req.body
    const userId = req.user?.id

    if (!name || !cards) {
      throw new ValidationError('Name and cards are required')
    }

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      // Create deck
      const [deckResult] = await connection.execute(`
        INSERT INTO lorcana_decks (user_id, name, ink_colors, description)
        VALUES (?, ?, ?, ?)
      `, [userId, name, inkColors ? inkColors.join(',') : null, description || null])

      const deckId = deckResult.insertId

      // Add cards to deck
      for (const card of cards) {
        await connection.execute(`
          INSERT INTO lorcana_deck_cards (deck_id, card_id, quantity)
          VALUES (?, ?, ?)
        `, [deckId, card.id, card.quantity || 1])
      }

      res.json({
        success: true,
        data: {
          id: deckId,
          name,
          inkColors: inkColors || [],
          cardCount: cards.length
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/lorcana/decks/:deckId
   * Get deck details
   */
  router.get('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const [decks] = await connection.execute(`
        SELECT * FROM lorcana_decks WHERE id = ?
      `, [deckId])

      if (decks.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          ldc.card_id,
          ldc.quantity,
          lc.name,
          lc.card_type,
          lc.ink_color,
          lc.cost,
          lc.power,
          lc.image_url
        FROM lorcana_deck_cards ldc
        JOIN lorcana_cards lc ON ldc.card_id = lc.id
        WHERE ldc.deck_id = ?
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
   * GET /api/lorcana/decks/:deckId/stats
   * Get deck statistics
   */
  router.get('/:deckId/stats', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          lc.card_type,
          lc.ink_color,
          lc.cost,
          ldc.quantity
        FROM lorcana_deck_cards ldc
        JOIN lorcana_cards lc ON ldc.card_id = lc.id
        WHERE ldc.deck_id = ?
      `, [deckId])

      // Calculate statistics
      const cardTypeDistribution = {}
      const inkColorDistribution = {}
      const costDistribution = {}
      let totalCards = 0
      let totalCost = 0

      for (const card of cards) {
        totalCards += card.quantity

        // Card type distribution
        cardTypeDistribution[card.card_type] = (cardTypeDistribution[card.card_type] || 0) + card.quantity

        // Ink color distribution
        if (card.ink_color) {
          inkColorDistribution[card.ink_color] = (inkColorDistribution[card.ink_color] || 0) + card.quantity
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
          inkColorDistribution,
          costDistribution
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/lorcana/decks/:deckId
   * Update deck
   */
  router.put('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { name, description, cards } = req.body

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      // Update deck info
      if (name || description) {
        await connection.execute(`
          UPDATE lorcana_decks
          SET name = ?, description = ?, updated_at = NOW()
          WHERE id = ?
        `, [name, description, deckId])
      }

      // Update cards if provided
      if (cards) {
        // Remove old cards
        await connection.execute('DELETE FROM lorcana_deck_cards WHERE deck_id = ?', [deckId])

        // Add new cards
        for (const card of cards) {
          await connection.execute(`
            INSERT INTO lorcana_deck_cards (deck_id, card_id, quantity)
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
   * DELETE /api/lorcana/decks/:deckId
   * Delete deck
   */
  router.delete('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      // Delete deck cards
      await connection.execute('DELETE FROM lorcana_deck_cards WHERE deck_id = ?', [deckId])

      // Delete deck
      await connection.execute('DELETE FROM lorcana_decks WHERE id = ?', [deckId])

      res.json({
        success: true,
        message: 'Deck deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/lorcana/decks/:deckId/validate
   * Validate deck
   */
  router.post('/:deckId/validate', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Lorcana'].getConnection()

    try {
      const [deck] = await connection.execute(`
        SELECT * FROM lorcana_decks WHERE id = ?
      `, [deckId])

      if (deck.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          ldc.card_id,
          ldc.quantity,
          lc.name,
          lc.card_type
        FROM lorcana_deck_cards ldc
        JOIN lorcana_cards lc ON ldc.card_id = lc.id
        WHERE ldc.deck_id = ?
      `, [deckId])

      const issues = []
      let isLegal = true
      let totalCards = 0

      for (const card of cards) {
        totalCards += card.quantity

        // Check for max 3 copies of each card
        if (card.quantity > 3) {
          issues.push(`${card.name} can have maximum 3 copies (currently ${card.quantity})`)
          isLegal = false
        }
      }

      // Check deck size (60 cards)
      if (totalCards !== 60) {
        issues.push(`Deck must be exactly 60 cards (currently ${totalCards})`)
        isLegal = false
      }

      res.json({
        success: true,
        data: {
          isLegal,
          issues,
          totalCards
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/lorcana/starter-decks
   * Get starter deck recommendations
   */
  router.get('/starter-decks', asyncHandler(async (req, res) => {
    const starterDecks = [
      {
        name: 'Moana Starter Deck',
        inkColors: ['Amber', 'Sapphire'],
        description: 'Great for beginners - focuses on water-themed characters',
        cardCount: 60
      },
      {
        name: 'Frozen Starter Deck',
        inkColors: ['Sapphire', 'Steel'],
        description: 'Control-focused deck with ice magic',
        cardCount: 60
      },
      {
        name: 'Lion King Starter Deck',
        inkColors: ['Amber', 'Ruby'],
        description: 'Aggressive deck with powerful creatures',
        cardCount: 60
      },
      {
        name: 'Aladdin Starter Deck',
        inkColors: ['Emerald', 'Amethyst'],
        description: 'Magical deck with trickster elements',
        cardCount: 60
      }
    ]

    res.json({
      success: true,
      data: starterDecks
    })
  }))

  return router
}

export default {
  createLorcanaDeckBuilderRoutes
}
