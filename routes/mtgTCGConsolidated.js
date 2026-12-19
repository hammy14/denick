import { Router } from 'express'
import axios from 'axios'
import { asyncHandler, APIError, NotFoundError, ValidationError } from './errorHandler.js'
import { cacheMiddleware } from './caching.js'
import rateLimit from 'express-rate-limit'

/**
 * Magic: The Gathering Consolidated API Service
 * Unified endpoint for all MTG operations
 */

// Rate limiter for MTG endpoints
const mtgLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests to MTG API. Please try again later.' }
})

// MTG API Client
class MTGClient {
  constructor() {
    this.baseURL = 'https://api.scryfall.com'
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: { 'Accept': 'application/json' }
    })
  }

  async searchCards(options = {}) {
    try {
      const query = this.buildSearchQuery(options)
      const params = {
        q: query,
        unique: 'prints',
        order: 'released',
        dir: 'desc',
        page: options.page || 1
      }

      const response = await this.client.get('/cards/search', { params })
      return {
        success: true,
        data: response.data.data,
        pagination: {
          total: response.data.total_cards,
          page: response.data.page,
          hasMore: response.data.has_more
        }
      }
    } catch (error) {
      throw new APIError(`Failed to search MTG cards: ${error.message}`, 500)
    }
  }

  buildSearchQuery(options) {
    const parts = []
    if (options.search) parts.push(`name:"${options.search}"`)
    if (options.color) parts.push(`c:${options.color}`)
    if (options.type) parts.push(`t:${options.type}`)
    if (options.rarity) parts.push(`r:${options.rarity}`)
    return parts.join(' ')
  }

  async getSets(options = {}) {
    try {
      const response = await this.client.get('/sets')
      let sets = response.data.data

      if (options.search) {
        sets = sets.filter(set =>
          set.name.toLowerCase().includes(options.search.toLowerCase())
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
      throw new APIError(`Failed to fetch MTG sets: ${error.message}`, 500)
    }
  }

  async getCardById(cardId) {
    try {
      const response = await this.client.get(`/cards/${cardId}`)
      return {
        success: true,
        data: response.data
      }
    } catch (error) {
      if (error.response?.status === 404) {
        throw new NotFoundError(`MTG card not found: ${cardId}`)
      }
      throw new APIError(`Failed to fetch MTG card: ${error.message}`, 500)
    }
  }

  async getSetById(setId) {
    try {
      const response = await this.client.get(`/sets/${setId}`)
      return {
        success: true,
        data: response.data
      }
    } catch (error) {
      if (error.response?.status === 404) {
        throw new NotFoundError(`MTG set not found: ${setId}`)
      }
      throw new APIError(`Failed to fetch MTG set: ${error.message}`, 500)
    }
  }
}

// Initialize client
const mtgClient = new MTGClient()

/**
 * Create MTG Consolidated Routes
 */
export function createMTGTCGConsolidatedRoutes() {
  const router = Router()

  // Apply rate limiting
  router.use(mtgLimiter)

  /**
   * GET /api/mtg/cards
   * Search and list Magic cards
   */
  router.get('/cards', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { search, color, type, rarity, page = 1 } = req.query

    if (page < 1) {
      throw new ValidationError('Page must be greater than 0')
    }

    const result = await mtgClient.searchCards({
      search,
      color,
      type,
      rarity,
      page: parseInt(page)
    })

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/cards/:id
   * Get a specific Magic card by ID
   */
  router.get('/cards/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const result = await mtgClient.getCardById(id)

    res.json({
      success: true,
      data: result.data,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/sets
   * Get all Magic sets
   */
  router.get('/sets', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { search } = req.query

    const result = await mtgClient.getSets({ search })

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/sets/:id
   * Get a specific Magic set by ID
   */
  router.get('/sets/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Set ID is required')
    }

    const result = await mtgClient.getSetById(id)

    res.json({
      success: true,
      data: result.data,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/trending
   * Get trending Magic cards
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
        id: 'card-1',
        name: 'Black Lotus',
        set: 'Limited Edition Alpha',
        color: 'Colorless',
        currentPrice: 15000.00,
        priceChange: 5.2,
        trend: 'up'
      },
      {
        id: 'card-2',
        name: 'Mox Pearl',
        set: 'Limited Edition Alpha',
        color: 'White',
        currentPrice: 8500.00,
        priceChange: 3.1,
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
   * GET /api/mtg/colors
   * Get color identity information
   */
  router.get('/colors', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const colors = [
      { code: 'W', name: 'White', description: 'Order, protection, healing' },
      { code: 'U', name: 'Blue', description: 'Knowledge, control, illusion' },
      { code: 'B', name: 'Black', description: 'Power, ambition, death' },
      { code: 'R', name: 'Red', description: 'Chaos, freedom, destruction' },
      { code: 'G', name: 'Green', description: 'Nature, growth, life' }
    ]

    res.json({
      success: true,
      data: colors,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/deck-builder/commanders
   * Get available commanders for deck building
   */
  router.get('/deck-builder/commanders', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { color, limit = 20 } = req.query

    const result = await mtgClient.searchCards({
      type: 'Legendary Creature',
      color,
      page: 1
    })

    res.json({
      success: true,
      data: result.data.slice(0, parseInt(limit)),
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * POST /api/mtg/deck-builder/validate
   * Validate a Magic deck
   */
  router.post('/deck-builder/validate', asyncHandler(async (req, res) => {
    const { cards, format = 'Standard', commander } = req.body

    if (!cards || !Array.isArray(cards)) {
      throw new ValidationError('Cards array is required')
    }

    const totalCards = cards.reduce((sum, card) => sum + (card.quantity || 0), 0)
    const isCommander = format === 'Commander'
    const expectedSize = isCommander ? 100 : 60
    const isValid = totalCards === expectedSize && cards.length > 0

    res.json({
      success: true,
      valid: isValid,
      totalCards,
      format,
      commander: isCommander ? commander : null,
      errors: isValid ? [] : [`Deck must contain exactly ${expectedSize} cards`],
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/meta
   * Get meta analysis data
   */
  router.get('/meta', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const metaData = {
      format: 'Standard',
      topDecks: [
        { name: 'Mono Red Aggro', winRate: 35.2, popularity: 18.5 },
        { name: 'Dimir Control', winRate: 32.1, popularity: 15.3 },
        { name: 'Gruul Midrange', winRate: 30.8, popularity: 14.2 }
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
   * GET /api/mtg/pricing/:cardId
   * Get pricing data for a card
   */
  router.get('/pricing/:cardId', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { cardId } = req.params

    if (!cardId || cardId.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const pricing = {
      cardId,
      name: 'Black Lotus',
      currentPrice: 15000.00,
      averagePrice: 14500.00,
      minPrice: 12000.00,
      maxPrice: 18000.00,
      priceHistory: [
        { date: '2026-05-31', price: 15000.00 },
        { date: '2026-05-30', price: 14800.00 }
      ]
    }

    res.json({
      success: true,
      data: pricing,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/mtg/health
   * Health check endpoint
   */
  router.get('/health', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      service: 'MTG Consolidated API',
      timestamp: new Date().toISOString()
    })
  }))

  return router
}

export default createMTGTCGConsolidatedRoutes
