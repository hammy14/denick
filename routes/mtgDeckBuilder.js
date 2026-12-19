import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * MTG Deck Builder
 * Manages deck creation, validation, and statistics
 */

export function createMTGDeckBuilderRoutes(pools) {
  const router = Router()

  /**
   * POST /api/mtg/decks
   * Create a new deck
   */
  router.post('/', asyncHandler(async (req, res) => {
    const { name, format, description, cards } = req.body
    const userId = req.user?.id

    if (!name || !format || !cards) {
      throw new ValidationError('Missing required fields: name, format, cards')
    }

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      // Create deck
      const [deckResult] = await connection.execute(`
        INSERT INTO mtg_decks (user_id, name, format, description)
        VALUES (?, ?, ?, ?)
      `, [userId, name, format, description || null])

      const deckId = deckResult.insertId

      // Add cards to deck
      for (const card of cards) {
        await connection.execute(`
          INSERT INTO mtg_deck_cards (deck_id, card_id, quantity)
          VALUES (?, ?, ?)
        `, [deckId, card.id, card.quantity || 1])
      }

      res.json({
        success: true,
        data: {
          id: deckId,
          name,
          format,
          description,
          cardCount: cards.length
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/mtg/decks/:deckId
   * Get deck details
   */
  router.get('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [decks] = await connection.execute(`
        SELECT * FROM mtg_decks WHERE id = ?
      `, [deckId])

      if (decks.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          dc.card_id,
          dc.quantity,
          mc.name,
          mc.mana_cost,
          mc.type_line,
          mc.colors,
          mc.image_url
        FROM mtg_deck_cards dc
        JOIN mtg_cards mc ON dc.card_id = mc.id
        WHERE dc.deck_id = ?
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
   * GET /api/mtg/decks/:deckId/stats
   * Get deck statistics
   */
  router.get('/:deckId/stats', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          mc.mana_cost,
          mc.type_line,
          mc.colors,
          dc.quantity
        FROM mtg_deck_cards dc
        JOIN mtg_cards mc ON dc.card_id = mc.id
        WHERE dc.deck_id = ?
      `, [deckId])

      // Calculate mana curve
      const manaCurve = {}
      let totalCards = 0
      let totalMana = 0

      for (const card of cards) {
        totalCards += card.quantity
        const cmc = parseInt(card.mana_cost) || 0
        manaCurve[cmc] = (manaCurve[cmc] || 0) + card.quantity
        totalMana += cmc * card.quantity
      }

      // Calculate color distribution
      const colorDist = {}
      for (const card of cards) {
        if (card.colors) {
          const colors = card.colors.split('')
          for (const color of colors) {
            colorDist[color] = (colorDist[color] || 0) + card.quantity
          }
        }
      }

      // Calculate type distribution
      const typeDist = {}
      for (const card of cards) {
        const type = card.type_line.split('—')[0].trim()
        typeDist[type] = (typeDist[type] || 0) + card.quantity
      }

      res.json({
        success: true,
        data: {
          totalCards,
          averageMana: (totalMana / totalCards).toFixed(2),
          manaCurve,
          colorDistribution: colorDist,
          typeDistribution: typeDist
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/mtg/decks/:deckId
   * Update deck
   */
  router.put('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { name, description, cards } = req.body

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      // Update deck info
      if (name || description) {
        await connection.execute(`
          UPDATE mtg_decks
          SET name = ?, description = ?, updated_at = NOW()
          WHERE id = ?
        `, [name, description, deckId])
      }

      // Update cards if provided
      if (cards) {
        // Remove old cards
        await connection.execute('DELETE FROM mtg_deck_cards WHERE deck_id = ?', [deckId])

        // Add new cards
        for (const card of cards) {
          await connection.execute(`
            INSERT INTO mtg_deck_cards (deck_id, card_id, quantity)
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
   * DELETE /api/mtg/decks/:deckId
   * Delete deck
   */
  router.delete('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      // Delete deck cards
      await connection.execute('DELETE FROM mtg_deck_cards WHERE deck_id = ?', [deckId])

      // Delete deck
      await connection.execute('DELETE FROM mtg_decks WHERE id = ?', [deckId])

      res.json({
        success: true,
        message: 'Deck deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/mtg/decks/:deckId/validate
   * Validate deck for format
   */
  router.post('/:deckId/validate', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { format } = req.body

    const connection = await pools['tex7275_MTG'].getConnection()

    try {
      const [deck] = await connection.execute(`
        SELECT * FROM mtg_decks WHERE id = ?
      `, [deckId])

      if (deck.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          dc.card_id,
          dc.quantity,
          mfl.legality
        FROM mtg_deck_cards dc
        LEFT JOIN mtg_format_legality mfl ON dc.card_id = mfl.card_id AND mfl.format = ?
        WHERE dc.deck_id = ?
      `, [format || deck[0].format, deckId])

      const issues = []
      let isLegal = true

      for (const card of cards) {
        if (card.legality === 'Banned') {
          issues.push(`${card.card_id} is banned in ${format || deck[0].format}`)
          isLegal = false
        } else if (card.legality === 'Restricted') {
          if (card.quantity > 1) {
            issues.push(`${card.card_id} is restricted to 1 copy in ${format || deck[0].format}`)
            isLegal = false
          }
        }
      }

      res.json({
        success: true,
        data: {
          isLegal,
          format: format || deck[0].format,
          issues
        }
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createMTGDeckBuilderRoutes
}
