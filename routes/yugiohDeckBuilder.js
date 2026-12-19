import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Deck Builder
 * Manages deck creation, validation, and statistics
 */

export function createYugiohDeckBuilderRoutes(pools) {
  const router = Router()

  /**
   * POST /api/yugioh/decks
   * Create a new deck
   */
  router.post('/', asyncHandler(async (req, res) => {
    const { name, format, description, mainDeck, extraDeck, sideDeck } = req.body
    const userId = req.user?.id

    if (!name || !mainDeck) {
      throw new ValidationError('Missing required fields: name, mainDeck')
    }

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      // Create deck
      const [deckResult] = await connection.execute(`
        INSERT INTO yugioh_decks (user_id, name, format, description, main_deck_count, extra_deck_count, side_deck_count)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [userId, name, format || 'TCG', description || null, mainDeck.length, extraDeck?.length || 0, sideDeck?.length || 0])

      const deckId = deckResult.insertId

      // Add main deck cards
      for (const card of mainDeck) {
        await connection.execute(`
          INSERT INTO yugioh_deck_cards (deck_id, card_id, quantity, deck_section)
          VALUES (?, ?, ?, ?)
        `, [deckId, card.id, card.quantity || 1, 'Main'])
      }

      // Add extra deck cards
      if (extraDeck) {
        for (const card of extraDeck) {
          await connection.execute(`
            INSERT INTO yugioh_deck_cards (deck_id, card_id, quantity, deck_section)
            VALUES (?, ?, ?, ?)
          `, [deckId, card.id, card.quantity || 1, 'Extra'])
        }
      }

      // Add side deck cards
      if (sideDeck) {
        for (const card of sideDeck) {
          await connection.execute(`
            INSERT INTO yugioh_deck_cards (deck_id, card_id, quantity, deck_section)
            VALUES (?, ?, ?, ?)
          `, [deckId, card.id, card.quantity || 1, 'Side'])
        }
      }

      res.json({
        success: true,
        data: {
          id: deckId,
          name,
          format: format || 'TCG',
          description,
          mainDeckCount: mainDeck.length,
          extraDeckCount: extraDeck?.length || 0,
          sideDeckCount: sideDeck?.length || 0
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/decks/:deckId
   * Get deck details
   */
  router.get('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [decks] = await connection.execute(`
        SELECT * FROM yugioh_decks WHERE id = ?
      `, [deckId])

      if (decks.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          ydc.card_id,
          ydc.quantity,
          ydc.deck_section,
          yc.name,
          yc.card_type,
          yc.monster_type,
          yc.archetype,
          yc.atk,
          yc.def,
          yc.level,
          yc.image_url
        FROM yugioh_deck_cards ydc
        JOIN yugioh_cards yc ON ydc.card_id = yc.id
        WHERE ydc.deck_id = ?
        ORDER BY ydc.deck_section, yc.name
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
   * GET /api/yugioh/decks/:deckId/stats
   * Get deck statistics
   */
  router.get('/:deckId/stats', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [cards] = await connection.execute(`
        SELECT 
          yc.card_type,
          yc.monster_type,
          yc.archetype,
          yc.level,
          ydc.quantity
        FROM yugioh_deck_cards ydc
        JOIN yugioh_cards yc ON ydc.card_id = yc.id
        WHERE ydc.deck_id = ?
      `, [deckId])

      // Calculate card type distribution
      const cardTypeDistribution = {}
      let totalCards = 0

      for (const card of cards) {
        totalCards += card.quantity
        cardTypeDistribution[card.card_type] = (cardTypeDistribution[card.card_type] || 0) + card.quantity
      }

      // Calculate monster type distribution
      const monsterTypeDistribution = {}
      for (const card of cards) {
        if (card.monster_type) {
          monsterTypeDistribution[card.monster_type] = (monsterTypeDistribution[card.monster_type] || 0) + card.quantity
        }
      }

      // Calculate archetype distribution
      const archetypeDistribution = {}
      for (const card of cards) {
        if (card.archetype) {
          archetypeDistribution[card.archetype] = (archetypeDistribution[card.archetype] || 0) + card.quantity
        }
      }

      // Calculate level distribution
      const levelDistribution = {}
      for (const card of cards) {
        if (card.level) {
          levelDistribution[card.level] = (levelDistribution[card.level] || 0) + card.quantity
        }
      }

      res.json({
        success: true,
        data: {
          totalCards,
          cardTypeDistribution,
          monsterTypeDistribution,
          archetypeDistribution,
          levelDistribution
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/yugioh/decks/:deckId
   * Update deck
   */
  router.put('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { name, description, mainDeck, extraDeck, sideDeck } = req.body

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      // Update deck info
      if (name || description) {
        await connection.execute(`
          UPDATE yugioh_decks
          SET name = ?, description = ?, updated_at = NOW()
          WHERE id = ?
        `, [name, description, deckId])
      }

      // Update cards if provided
      if (mainDeck || extraDeck || sideDeck) {
        // Remove old cards
        await connection.execute('DELETE FROM yugioh_deck_cards WHERE deck_id = ?', [deckId])

        // Add new cards
        if (mainDeck) {
          for (const card of mainDeck) {
            await connection.execute(`
              INSERT INTO yugioh_deck_cards (deck_id, card_id, quantity, deck_section)
              VALUES (?, ?, ?, ?)
            `, [deckId, card.id, card.quantity || 1, 'Main'])
          }
        }

        if (extraDeck) {
          for (const card of extraDeck) {
            await connection.execute(`
              INSERT INTO yugioh_deck_cards (deck_id, card_id, quantity, deck_section)
              VALUES (?, ?, ?, ?)
            `, [deckId, card.id, card.quantity || 1, 'Extra'])
          }
        }

        if (sideDeck) {
          for (const card of sideDeck) {
            await connection.execute(`
              INSERT INTO yugioh_deck_cards (deck_id, card_id, quantity, deck_section)
              VALUES (?, ?, ?, ?)
            `, [deckId, card.id, card.quantity || 1, 'Side'])
          }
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
   * DELETE /api/yugioh/decks/:deckId
   * Delete deck
   */
  router.delete('/:deckId', asyncHandler(async (req, res) => {
    const { deckId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      // Delete deck cards
      await connection.execute('DELETE FROM yugioh_deck_cards WHERE deck_id = ?', [deckId])

      // Delete deck
      await connection.execute('DELETE FROM yugioh_decks WHERE id = ?', [deckId])

      res.json({
        success: true,
        message: 'Deck deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/yugioh/decks/:deckId/validate
   * Validate deck for format
   */
  router.post('/:deckId/validate', asyncHandler(async (req, res) => {
    const { deckId } = req.params
    const { format } = req.body

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [deck] = await connection.execute(`
        SELECT * FROM yugioh_decks WHERE id = ?
      `, [deckId])

      if (deck.length === 0) {
        throw new NotFoundError('Deck not found')
      }

      const [cards] = await connection.execute(`
        SELECT 
          ydc.card_id,
          ydc.quantity,
          yb.status
        FROM yugioh_deck_cards ydc
        LEFT JOIN yugioh_banlist yb ON ydc.card_id = yb.card_id AND yb.format = ?
        WHERE ydc.deck_id = ?
      `, [format || deck[0].format, deckId])

      const issues = []
      let isLegal = true

      for (const card of cards) {
        if (card.status === 'Forbidden') {
          issues.push(`${card.card_id} is forbidden in ${format || deck[0].format}`)
          isLegal = false
        } else if (card.status === 'Limited') {
          if (card.quantity > 1) {
            issues.push(`${card.card_id} is limited to 1 copy in ${format || deck[0].format}`)
            isLegal = false
          }
        } else if (card.status === 'Semi-Limited') {
          if (card.quantity > 2) {
            issues.push(`${card.card_id} is semi-limited to 2 copies in ${format || deck[0].format}`)
            isLegal = false
          }
        }
      }

      // Check deck size
      if (deck[0].main_deck_count < 40 || deck[0].main_deck_count > 60) {
        issues.push(`Main deck must be 40-60 cards (currently ${deck[0].main_deck_count})`)
        isLegal = false
      }

      if (deck[0].extra_deck_count > 15) {
        issues.push(`Extra deck must be 0-15 cards (currently ${deck[0].extra_deck_count})`)
        isLegal = false
      }

      if (deck[0].side_deck_count > 15) {
        issues.push(`Side deck must be 0-15 cards (currently ${deck[0].side_deck_count})`)
        isLegal = false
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
  createYugiohDeckBuilderRoutes
}
