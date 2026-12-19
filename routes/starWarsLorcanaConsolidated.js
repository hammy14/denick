import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError, ValidationError } from './errorHandler.js'
import { cacheMiddleware } from './caching.js'
import rateLimit from 'express-rate-limit'

/**
 * Star Wars: Unlimited & Disney Lorcana Consolidated API Service
 * Unified endpoint for both TCG systems
 */

// Rate limiter
const tcgLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' }
})

/**
 * Create Star Wars & Lorcana Consolidated Routes
 */
export function createStarWarsLorcanaConsolidatedRoutes() {
  const router = Router()

  // Apply rate limiting
  router.use(tcgLimiter)

  // ─────────────────────────────────────────────────────────────────────────
  // STAR WARS: UNLIMITED ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * GET /api/starwars/cards
   * Search and list Star Wars cards
   */
  router.get('/starwars/cards', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { search, aspect, type, page = 1, pageSize = 20 } = req.query

    if (page < 1 || pageSize < 1 || pageSize > 100) {
      throw new ValidationError('Invalid pagination parameters')
    }

    // Simulate Star Wars cards data
    const cards = [
      {
        id: 'sw-1',
        name: 'Luke Skywalker',
        aspect: 'Heroism',
        type: 'Unit',
        cost: 3,
        power: 3,
        hp: 4,
        rarity: 'Rare'
      },
      {
        id: 'sw-2',
        name: 'Darth Vader',
        aspect: 'Villainy',
        type: 'Unit',
        cost: 4,
        power: 4,
        hp: 5,
        rarity: 'Rare'
      }
    ]

    const filtered = cards.filter(card => {
      if (search && !card.name.toLowerCase().includes(search.toLowerCase())) return false
      if (aspect && card.aspect !== aspect) return false
      if (type && card.type !== type) return false
      return true
    })

    res.json({
      success: true,
      data: filtered.slice((page - 1) * pageSize, page * pageSize),
      pagination: {
        total: filtered.length,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      },
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/starwars/cards/:id
   * Get a specific Star Wars card
   */
  router.get('/starwars/cards/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const card = {
      id,
      name: 'Luke Skywalker',
      aspect: 'Heroism',
      type: 'Unit',
      cost: 3,
      power: 3,
      hp: 4,
      rarity: 'Rare',
      text: 'When played, draw a card'
    }

    res.json({
      success: true,
      data: card,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/starwars/sets
   * Get all Star Wars sets
   */
  router.get('/starwars/sets', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const sets = [
      {
        id: 'sw-set-1',
        name: 'Spark of Rebellion',
        releaseDate: '2023-10-01',
        totalCards: 200
      },
      {
        id: 'sw-set-2',
        name: 'Shadows of the Galaxy',
        releaseDate: '2024-02-01',
        totalCards: 200
      }
    ]

    res.json({
      success: true,
      data: sets,
      pagination: { total: sets.length },
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/starwars/trending
   * Get trending Star Wars cards
   */
  router.get('/starwars/trending', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { timeframe = 'week', limit = 20 } = req.query

    if (!['day', 'week', 'month'].includes(timeframe)) {
      throw new ValidationError('Invalid timeframe')
    }

    const trending = [
      {
        id: 'sw-1',
        name: 'Luke Skywalker',
        currentPrice: 45.99,
        priceChange: 12.5,
        trend: 'up'
      },
      {
        id: 'sw-2',
        name: 'Darth Vader',
        currentPrice: 52.50,
        priceChange: 8.3,
        trend: 'up'
      }
    ]

    res.json({
      success: true,
      data: trending.slice(0, parseInt(limit)),
      timeframe,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/starwars/deck-builder/leaders
   * Get available leaders for Star Wars deck building
   */
  router.get('/starwars/deck-builder/leaders', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const leaders = [
      { id: 'sw-leader-1', name: 'Luke Skywalker', aspect: 'Heroism' },
      { id: 'sw-leader-2', name: 'Darth Vader', aspect: 'Villainy' }
    ]

    res.json({
      success: true,
      data: leaders,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * POST /api/starwars/deck-builder/validate
   * Validate a Star Wars deck
   */
  router.post('/starwars/deck-builder/validate', asyncHandler(async (req, res) => {
    const { cards, format = 'Constructed' } = req.body

    if (!cards || !Array.isArray(cards)) {
      throw new ValidationError('Cards array is required')
    }

    const totalCards = cards.reduce((sum, card) => sum + (card.quantity || 0), 0)
    const isValid = totalCards >= 40 && totalCards <= 60

    res.json({
      success: true,
      valid: isValid,
      totalCards,
      format,
      errors: isValid ? [] : ['Deck must contain between 40 and 60 cards'],
      timestamp: new Date().toISOString()
    })
  }))

  // ─────────────────────────────────────────────────────────────────────────
  // DISNEY LORCANA ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * GET /api/lorcana/cards
   * Search and list Lorcana cards
   */
  router.get('/lorcana/cards', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { search, color, type, page = 1, pageSize = 20 } = req.query

    if (page < 1 || pageSize < 1 || pageSize > 100) {
      throw new ValidationError('Invalid pagination parameters')
    }

    // Simulate Lorcana cards data
    const cards = [
      {
        id: 'lorcana-1',
        name: 'Mickey Mouse',
        color: 'Red',
        type: 'Character',
        cost: 2,
        power: 2,
        toughness: 2,
        rarity: 'Common'
      },
      {
        id: 'lorcana-2',
        name: 'Elsa',
        color: 'Blue',
        type: 'Character',
        cost: 3,
        power: 3,
        toughness: 3,
        rarity: 'Rare'
      }
    ]

    const filtered = cards.filter(card => {
      if (search && !card.name.toLowerCase().includes(search.toLowerCase())) return false
      if (color && card.color !== color) return false
      if (type && card.type !== type) return false
      return true
    })

    res.json({
      success: true,
      data: filtered.slice((page - 1) * pageSize, page * pageSize),
      pagination: {
        total: filtered.length,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      },
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/lorcana/cards/:id
   * Get a specific Lorcana card
   */
  router.get('/lorcana/cards/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const card = {
      id,
      name: 'Mickey Mouse',
      color: 'Red',
      type: 'Character',
      cost: 2,
      power: 2,
      toughness: 2,
      rarity: 'Common',
      text: 'When played, draw a card'
    }

    res.json({
      success: true,
      data: card,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/lorcana/sets
   * Get all Lorcana sets
   */
  router.get('/lorcana/sets', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const sets = [
      {
        id: 'lorcana-set-1',
        name: 'The First Chapter',
        releaseDate: '2023-08-18',
        totalCards: 204
      },
      {
        id: 'lorcana-set-2',
        name: 'Rise of the Floodborn',
        releaseDate: '2023-11-17',
        totalCards: 204
      }
    ]

    res.json({
      success: true,
      data: sets,
      pagination: { total: sets.length },
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/lorcana/trending
   * Get trending Lorcana cards
   */
  router.get('/lorcana/trending', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { timeframe = 'week', limit = 20 } = req.query

    if (!['day', 'week', 'month'].includes(timeframe)) {
      throw new ValidationError('Invalid timeframe')
    }

    const trending = [
      {
        id: 'lorcana-1',
        name: 'Mickey Mouse',
        currentPrice: 15.99,
        priceChange: 5.2,
        trend: 'up'
      },
      {
        id: 'lorcana-2',
        name: 'Elsa',
        currentPrice: 22.50,
        priceChange: 8.3,
        trend: 'up'
      }
    ]

    res.json({
      success: true,
      data: trending.slice(0, parseInt(limit)),
      timeframe,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/lorcana/deck-builder/characters
   * Get available characters for Lorcana deck building
   */
  router.get('/lorcana/deck-builder/characters', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const characters = [
      { id: 'lorcana-char-1', name: 'Mickey Mouse', color: 'Red' },
      { id: 'lorcana-char-2', name: 'Elsa', color: 'Blue' }
    ]

    res.json({
      success: true,
      data: characters,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * POST /api/lorcana/deck-builder/validate
   * Validate a Lorcana deck
   */
  router.post('/lorcana/deck-builder/validate', asyncHandler(async (req, res) => {
    const { cards, format = 'Constructed' } = req.body

    if (!cards || !Array.isArray(cards)) {
      throw new ValidationError('Cards array is required')
    }

    const totalCards = cards.reduce((sum, card) => sum + (card.quantity || 0), 0)
    const isValid = totalCards >= 40 && totalCards <= 60

    res.json({
      success: true,
      valid: isValid,
      totalCards,
      format,
      errors: isValid ? [] : ['Deck must contain between 40 and 60 cards'],
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/health
   * Health check endpoint
   */
  router.get('/health', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      service: 'Star Wars & Lorcana Consolidated API',
      timestamp: new Date().toISOString()
    })
  }))

  return router
}

export default createStarWarsLorcanaConsolidatedRoutes
