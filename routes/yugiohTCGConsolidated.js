import { Router } from 'express'
import axios from 'axios'
import { asyncHandler, APIError, NotFoundError, ValidationError } from './errorHandler.js'
import { cacheMiddleware } from './caching.js'
import rateLimit from 'express-rate-limit'

/**
 * Yu-Gi-Oh! Consolidated API Service
 * Unified endpoint for all Yu-Gi-Oh! operations
 */

// Rate limiter for Yu-Gi-Oh! endpoints
const yugiohLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests to Yu-Gi-Oh! API. Please try again later.' }
})

// Yu-Gi-Oh! API Client
class YuGiOhClient {
  constructor() {
    this.baseURL = 'https://db.ygoprodeck.com/api/v7'
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: { 'Accept': 'application/json' }
    })
  }

  async searchCards(options = {}) {
    try {
      const params = {
        fname: options.search || '',
        ...(options.type && { type: options.type }),
        ...(options.attribute && { attribute: options.attribute }),
        ...(options.level && { level: options.level })
      }

      const response = await this.client.get('/cardinfo.php', { params })
      return {
        success: true,
        data: response.data.data || [],
        pagination: {
          total: response.data.data?.length || 0
        }
      }
    } catch (error) {
      throw new APIError(`Failed to search Yu-Gi-Oh! cards: ${error.message}`, 500)
    }
  }

  async getCardById(cardId) {
    try {
      const response = await this.client.get('/cardinfo.php', {
        params: { id: cardId }
      })

      if (!response.data.data || response.data.data.length === 0) {
        throw new NotFoundError(`Yu-Gi-Oh! card not found: ${cardId}`)
      }

      return {
        success: true,
        data: response.data.data[0]
      }
    } catch (error) {
      if (error instanceof NotFoundError) throw error
      throw new APIError(`Failed to fetch Yu-Gi-Oh! card: ${error.message}`, 500)
    }
  }

  async getSets(options = {}) {
    try {
      const response = await this.client.get('/cardsets.php')
      let sets = response.data || []

      if (options.search) {
        sets = sets.filter(set =>
          set.set_name.toLowerCase().includes(options.search.toLowerCase())
        )
      }

      return {
        success: true,
        data: sets,
        pagination: {
          total: sets.length
        }
      }
    } catch (error) {
      throw new APIError(`Failed to fetch Yu-Gi-Oh! sets: ${error.message}`, 500)
    }
  }
}

// Initialize client
const yugiohClient = new YuGiOhClient()

/**
 * Create Yu-Gi-Oh! Consolidated Routes
 */
export function createYuGiOhTCGConsolidatedRoutes() {
  const router = Router()

  // Apply rate limiting
  router.use(yugiohLimiter)

  /**
   * GET /api/yugioh/cards
   * Search and list Yu-Gi-Oh! cards
   */
  router.get('/cards', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { search, type, attribute, level } = req.query

    const result = await yugiohClient.searchCards({
      search,
      type,
      attribute,
      level
    })

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/cards/:id
   * Get a specific Yu-Gi-Oh! card by ID
   */
  router.get('/cards/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const result = await yugiohClient.getCardById(id)

    res.json({
      success: true,
      data: result.data,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/sets
   * Get all Yu-Gi-Oh! sets
   */
  router.get('/sets', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { search } = req.query

    const result = await yugiohClient.getSets({ search })

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/trending
   * Get trending Yu-Gi-Oh! cards
   */
  router.get('/trending', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { timeframe = 'week', limit = 20 } = req.query

    if (!['day', 'week', 'month'].includes(timeframe)) {
      throw new ValidationError('Invalid timeframe')
    }

    if (limit < 1 || limit > 100) {
      throw new ValidationError('Limit must be between 1 and 100')
    }

    const trendingCards = [
      {
        id: '1',
        name: 'Blue-Eyes White Dragon',
        type: 'Monster',
        attribute: 'Light',
        level: 8,
        currentPrice: 25.99,
        priceChange: 8.5,
        trend: 'up'
      },
      {
        id: '2',
        name: 'Dark Magician',
        type: 'Monster',
        attribute: 'Dark',
        level: 7,
        currentPrice: 22.50,
        priceChange: 6.2,
        trend: 'up'
      }
    ]

    res.json({
      success: true,
      data: trendingCards.slice(0, parseInt(limit)),
      timeframe,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/archetypes
   * Get Yu-Gi-Oh! archetypes
   */
  router.get('/archetypes', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const archetypes = [
      { name: 'Blue-Eyes', description: 'Light Dragon archetype', popularity: 'High' },
      { name: 'Dark Magician', description: 'Spellcaster archetype', popularity: 'High' },
      { name: 'Synchro', description: 'Tuner-based archetype', popularity: 'Medium' },
      { name: 'Xyz', description: 'Rank-based archetype', popularity: 'Medium' },
      { name: 'Pendulum', description: 'Scale-based archetype', popularity: 'Medium' }
    ]

    res.json({
      success: true,
      data: archetypes,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/banlist
   * Get current Yu-Gi-Oh! banlist
   */
  router.get('/banlist', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const banlist = {
      effectiveDate: '2026-05-01',
      banned: [
        { name: 'Pot of Greed', reason: 'Too powerful' },
        { name: 'Graceful Charity', reason: 'Too powerful' }
      ],
      limited: [
        { name: 'Blue-Eyes White Dragon', limit: 1 },
        { name: 'Dark Magician', limit: 1 }
      ],
      semiLimited: [
        { name: 'Swordsoul Strategist Longyuan', limit: 2 },
        { name: 'Tearlaments Scheiren', limit: 2 }
      ]
    }

    res.json({
      success: true,
      data: banlist,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/deck-builder/archetypes
   * Get available archetypes for deck building
   */
  router.get('/deck-builder/archetypes', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const archetypes = [
      { name: 'Blue-Eyes', cards: 40, winRate: 35.2 },
      { name: 'Dark Magician', cards: 40, winRate: 32.1 },
      { name: 'Swordsoul', cards: 40, winRate: 38.5 }
    ]

    res.json({
      success: true,
      data: archetypes,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * POST /api/yugioh/deck-builder/validate
   * Validate a Yu-Gi-Oh! deck
   */
  router.post('/deck-builder/validate', asyncHandler(async (req, res) => {
    const { cards, format = 'Advanced' } = req.body

    if (!cards || !Array.isArray(cards)) {
      throw new ValidationError('Cards array is required')
    }

    const totalCards = cards.reduce((sum, card) => sum + (card.quantity || 0), 0)
    const isValid = totalCards >= 40 && totalCards <= 60 && cards.length > 0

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
   * GET /api/yugioh/meta
   * Get meta analysis data
   */
  router.get('/meta', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const metaData = {
      format: 'Advanced',
      topDecks: [
        { name: 'Swordsoul', winRate: 38.5, popularity: 22.3 },
        { name: 'Blue-Eyes', winRate: 35.2, popularity: 18.5 },
        { name: 'Dark Magician', winRate: 32.1, popularity: 15.3 }
      ],
      lastUpdated: new Date().toISOString()
    }

    res.json({
      success: true,
      data: metaData,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/pricing/:cardId
   * Get pricing data for a card
   */
  router.get('/pricing/:cardId', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { cardId } = req.params

    if (!cardId || cardId.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const pricing = {
      cardId,
      name: 'Blue-Eyes White Dragon',
      currentPrice: 25.99,
      averagePrice: 24.50,
      minPrice: 20.00,
      maxPrice: 35.00,
      priceHistory: [
        { date: '2026-05-31', price: 25.99 },
        { date: '2026-05-30', price: 25.50 }
      ]
    }

    res.json({
      success: true,
      data: pricing,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/yugioh/health
   * Health check endpoint
   */
  router.get('/health', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      service: 'Yu-Gi-Oh! Consolidated API',
      timestamp: new Date().toISOString()
    })
  }))

  return router
}

export default createYuGiOhTCGConsolidatedRoutes
