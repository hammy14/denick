import { Router } from 'express'
import axios from 'axios'
import { asyncHandler, APIError, NotFoundError, ValidationError } from './errorHandler.js'
import { cacheMiddleware } from './caching.js'
import rateLimit from 'express-rate-limit'

/**
 * Pokémon TCG Consolidated API Service
 * Unified endpoint for all Pokémon TCG operations
 */

// Rate limiter for Pokémon endpoints
const pokemonLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests to Pokémon API. Please try again later.' }
})

// Pokémon TCG API Client
class PokemonTCGClient {
  constructor() {
    this.baseURL = 'https://api.pokemontcg.io/v2'
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: { 'Accept': 'application/json' }
    })
  }

  async getSets(options = {}) {
    try {
      const params = {
        'page[size]': Math.min(options.pageSize || 50, 250),
        'page[number]': options.page || 1,
        ...(options.query && { q: options.query })
      }
      const response = await this.client.get('/sets', { params })
      return {
        success: true,
        data: response.data.data,
        pagination: {
          total: response.data.total,
          page: response.data.page,
          pageSize: params['page[size]']
        }
      }
    } catch (error) {
      throw new APIError(`Failed to fetch Pokémon sets: ${error.message}`, 500)
    }
  }

  async getCards(options = {}) {
    try {
      const params = {
        'page[size]': Math.min(options.pageSize || 20, 250),
        'page[number]': options.page || 1,
        ...(options.search && { q: `name:*${options.search}*` }),
        ...(options.type && { q: `types:${options.type}` }),
        ...(options.rarity && { q: `rarity:${options.rarity}` })
      }
      const response = await this.client.get('/cards', { params })
      return {
        success: true,
        data: response.data.data,
        pagination: {
          total: response.data.total,
          page: response.data.page,
          pageSize: params['page[size]']
        }
      }
    } catch (error) {
      throw new APIError(`Failed to fetch Pokémon cards: ${error.message}`, 500)
    }
  }

  async getCardById(cardId) {
    try {
      const response = await this.client.get(`/cards/${cardId}`)
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      if (error.response?.status === 404) {
        throw new NotFoundError(`Pokémon card not found: ${cardId}`)
      }
      throw new APIError(`Failed to fetch Pokémon card: ${error.message}`, 500)
    }
  }

  async getSetById(setId) {
    try {
      const response = await this.client.get(`/sets/${setId}`)
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      if (error.response?.status === 404) {
        throw new NotFoundError(`Pokémon set not found: ${setId}`)
      }
      throw new APIError(`Failed to fetch Pokémon set: ${error.message}`, 500)
    }
  }
}

// Initialize client
const pokemonClient = new PokemonTCGClient()

/**
 * Create Pokémon TCG Consolidated Routes
 */
export function createPokemonTCGConsolidatedRoutes() {
  const router = Router()

  // Apply rate limiting to all routes
  router.use(pokemonLimiter)

  /**
   * GET /api/pokemon/cards
   * Search and list Pokémon cards
   * Query params: search, type, rarity, page, pageSize
   */
  router.get('/cards', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { search, type, rarity, page = 1, pageSize = 20 } = req.query

    // Validate pagination
    if (page < 1 || pageSize < 1 || pageSize > 250) {
      throw new ValidationError('Invalid pagination parameters')
    }

    const result = await pokemonClient.getCards({
      search,
      type,
      rarity,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    })

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/cards/:id
   * Get a specific Pokémon card by ID
   */
  router.get('/cards/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    const result = await pokemonClient.getCardById(id)

    res.json({
      success: true,
      data: result.data,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/sets
   * Get all Pokémon TCG sets
   * Query params: search, page, pageSize
   */
  router.get('/sets', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { search, page = 1, pageSize = 50 } = req.query

    // Validate pagination
    if (page < 1 || pageSize < 1 || pageSize > 250) {
      throw new ValidationError('Invalid pagination parameters')
    }

    const result = await pokemonClient.getSets({
      query: search,
      page: parseInt(page),
      pageSize: parseInt(pageSize)
    })

    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/sets/:id
   * Get a specific Pokémon set by ID
   */
  router.get('/sets/:id', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!id || id.trim() === '') {
      throw new ValidationError('Set ID is required')
    }

    const result = await pokemonClient.getSetById(id)

    res.json({
      success: true,
      data: result.data,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/trending
   * Get trending Pokémon cards
   * Query params: timeframe (day, week, month), limit
   */
  router.get('/trending', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { timeframe = 'week', limit = 20 } = req.query

    if (!['day', 'week', 'month'].includes(timeframe)) {
      throw new ValidationError('Invalid timeframe. Must be day, week, or month')
    }

    if (limit < 1 || limit > 100) {
      throw new ValidationError('Limit must be between 1 and 100')
    }

    // Simulate trending data (in production, this would come from a database)
    const trendingCards = [
      {
        id: 'sv04pt-1',
        name: 'Charizard ex',
        type: 'Fire',
        rarity: 'Ultra Rare',
        currentPrice: 45.99,
        priceChange: 12.5,
        trend: 'up'
      },
      {
        id: 'sv04pt-2',
        name: 'Pikachu',
        type: 'Electric',
        rarity: 'Holo Rare',
        currentPrice: 15.99,
        priceChange: 8.3,
        trend: 'up'
      },
      {
        id: 'sv04pt-3',
        name: 'Blastoise ex',
        type: 'Water',
        rarity: 'Ultra Rare',
        currentPrice: 38.50,
        priceChange: -5.2,
        trend: 'down'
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
   * GET /api/pokemon/deck-builder/leaders
   * Get available leaders for deck building
   */
  router.get('/deck-builder/leaders', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { limit = 20, page = 1 } = req.query

    const result = await pokemonClient.getCards({
      search: 'type:Pokémon',
      page: parseInt(page),
      pageSize: Math.min(parseInt(limit), 100)
    })

    res.json({
      success: true,
      data: result.data.filter(card => card.hp), // Filter for Pokémon with HP
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * POST /api/pokemon/deck-builder/validate
   * Validate a Pokémon deck
   */
  router.post('/deck-builder/validate', asyncHandler(async (req, res) => {
    const { cards, format = 'Standard' } = req.body

    if (!cards || !Array.isArray(cards)) {
      throw new ValidationError('Cards array is required')
    }

    const totalCards = cards.reduce((sum, card) => sum + (card.quantity || 0), 0)
    const isValid = totalCards === 60 && cards.length > 0

    res.json({
      success: true,
      valid: isValid,
      totalCards,
      format,
      errors: isValid ? [] : ['Deck must contain exactly 60 cards'],
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/valuation/:cardId
   * Get card valuation information
   */
  router.get('/valuation/:cardId', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { cardId } = req.params

    if (!cardId || cardId.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    // Simulate valuation data
    const valuation = {
      cardId,
      name: 'Charizard ex',
      currentPrice: 45.99,
      averagePrice: 42.50,
      minPrice: 35.00,
      maxPrice: 65.00,
      priceHistory: [
        { date: '2026-05-31', price: 45.99 },
        { date: '2026-05-30', price: 44.50 },
        { date: '2026-05-29', price: 43.00 }
      ],
      trend: 'up',
      volatility: 'medium'
    }

    res.json({
      success: true,
      data: valuation,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/grading/:cardId
   * Get grading information for a card
   */
  router.get('/grading/:cardId', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { cardId } = req.params

    if (!cardId || cardId.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    // Simulate grading data
    const gradingInfo = {
      cardId,
      name: 'Charizard ex',
      gradingCompanies: [
        { name: 'PSA', avgGrade: 8.5, avgPrice: 120.00 },
        { name: 'BGS', avgGrade: 8.2, avgPrice: 110.00 },
        { name: 'CGC', avgGrade: 8.7, avgPrice: 130.00 }
      ],
      recommendedGraders: ['PSA', 'BGS'],
      estimatedGradingCost: 15.00,
      turnaroundTime: '10-15 business days'
    }

    res.json({
      success: true,
      data: gradingInfo,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/marketplace
   * Get marketplace data and listings
   */
  router.get('/marketplace', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { cardId, limit = 10 } = req.query

    if (!cardId || cardId.trim() === '') {
      throw new ValidationError('Card ID is required')
    }

    // Simulate marketplace listings
    const listings = [
      {
        id: 'listing-1',
        seller: 'CardSeller123',
        price: 45.99,
        condition: 'Near Mint',
        quantity: 2,
        platform: 'TCGPlayer'
      },
      {
        id: 'listing-2',
        seller: 'PokemonPro',
        price: 48.50,
        condition: 'Mint',
        quantity: 1,
        platform: 'eBay'
      }
    ]

    res.json({
      success: true,
      data: listings.slice(0, parseInt(limit)),
      cardId,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/pokemon/health
   * Health check endpoint
   */
  router.get('/health', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      service: 'Pokémon TCG Consolidated API',
      timestamp: new Date().toISOString()
    })
  }))

  return router
}

export default createPokemonTCGConsolidatedRoutes
