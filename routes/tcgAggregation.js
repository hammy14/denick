import { Router } from 'express'
import { asyncHandler, APIError, ValidationError } from './errorHandler.js'
import { cacheMiddleware } from './caching.js'
import rateLimit from 'express-rate-limit'

/**
 * Cross-TCG Search & Aggregation API
 * Unified search and aggregation across all TCG systems
 */

// Rate limiter
const aggregationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many aggregation requests. Please try again later.' }
})

/**
 * Create TCG Aggregation Routes
 */
export function createTCGAggregationRoutes() {
  const router = Router()

  // Apply rate limiting
  router.use(aggregationLimiter)

  /**
   * GET /api/tcg/search
   * Search across all TCG systems
   */
  router.get('/search', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { q, limit = 50, tcg } = req.query

    if (!q || q.trim() === '') {
      throw new ValidationError('Search query is required')
    }

    if (limit < 1 || limit > 200) {
      throw new ValidationError('Limit must be between 1 and 200')
    }

    // Simulate cross-TCG search results
    const results = {
      pokemon: [
        {
          id: 'poke-1',
          name: 'Charizard ex',
          tcg: 'Pokémon',
          type: 'Fire',
          price: 45.99,
          rarity: 'Ultra Rare'
        }
      ],
      mtg: [
        {
          id: 'mtg-1',
          name: 'Charizard',
          tcg: 'Magic: The Gathering',
          color: 'Red',
          price: 12.50,
          rarity: 'Rare'
        }
      ],
      yugioh: [
        {
          id: 'yugioh-1',
          name: 'Red-Eyes Black Dragon',
          tcg: 'Yu-Gi-Oh!',
          attribute: 'Dark',
          price: 18.99,
          rarity: 'Ultra Rare'
        }
      ],
      starwars: [
        {
          id: 'sw-1',
          name: 'Darth Vader',
          tcg: 'Star Wars: Unlimited',
          aspect: 'Villainy',
          price: 52.50,
          rarity: 'Rare'
        }
      ],
      lorcana: [
        {
          id: 'lorcana-1',
          name: 'Maleficent',
          tcg: 'Disney Lorcana',
          color: 'Purple',
          price: 28.99,
          rarity: 'Rare'
        }
      ]
    }

    // Filter by TCG if specified
    let aggregated = []
    if (tcg) {
      aggregated = results[tcg.toLowerCase()] || []
    } else {
      aggregated = Object.values(results).flat()
    }

    // Deduplicate and limit results
    const deduped = Array.from(new Map(aggregated.map(item => [item.id, item])).values())
    const limited = deduped.slice(0, parseInt(limit))

    res.json({
      success: true,
      data: limited,
      total: deduped.length,
      query: q,
      tcgFilter: tcg || 'all',
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/tcg/trending
   * Get trending cards across all TCG systems
   */
  router.get('/trending', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { timeframe = 'week', limit = 50, tcg } = req.query

    if (!['day', 'week', 'month'].includes(timeframe)) {
      throw new ValidationError('Invalid timeframe')
    }

    if (limit < 1 || limit > 200) {
      throw new ValidationError('Limit must be between 1 and 200')
    }

    // Simulate trending data across all systems
    const trendingByTCG = {
      pokemon: [
        { id: 'poke-1', name: 'Charizard ex', tcg: 'Pokémon', priceChange: 12.5, trend: 'up' },
        { id: 'poke-2', name: 'Pikachu', tcg: 'Pokémon', priceChange: 8.3, trend: 'up' }
      ],
      mtg: [
        { id: 'mtg-1', name: 'Black Lotus', tcg: 'Magic', priceChange: 5.2, trend: 'up' },
        { id: 'mtg-2', name: 'Mox Pearl', tcg: 'Magic', priceChange: 3.1, trend: 'up' }
      ],
      yugioh: [
        { id: 'yugioh-1', name: 'Blue-Eyes White Dragon', tcg: 'Yu-Gi-Oh!', priceChange: 8.5, trend: 'up' },
        { id: 'yugioh-2', name: 'Dark Magician', tcg: 'Yu-Gi-Oh!', priceChange: 6.2, trend: 'up' }
      ],
      starwars: [
        { id: 'sw-1', name: 'Luke Skywalker', tcg: 'Star Wars', priceChange: 12.5, trend: 'up' },
        { id: 'sw-2', name: 'Darth Vader', tcg: 'Star Wars', priceChange: 8.3, trend: 'up' }
      ],
      lorcana: [
        { id: 'lorcana-1', name: 'Mickey Mouse', tcg: 'Lorcana', priceChange: 5.2, trend: 'up' },
        { id: 'lorcana-2', name: 'Elsa', tcg: 'Lorcana', priceChange: 8.3, trend: 'up' }
      ]
    }

    let trending = []
    if (tcg) {
      trending = trendingByTCG[tcg.toLowerCase()] || []
    } else {
      trending = Object.values(trendingByTCG).flat()
    }

    // Sort by price change
    trending.sort((a, b) => b.priceChange - a.priceChange)

    res.json({
      success: true,
      data: trending.slice(0, parseInt(limit)),
      timeframe,
      tcgFilter: tcg || 'all',
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/tcg/sets
   * Get all sets from all TCG systems
   */
  router.get('/sets', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const { tcg, limit = 100 } = req.query

    if (limit < 1 || limit > 500) {
      throw new ValidationError('Limit must be between 1 and 500')
    }

    // Simulate sets from all systems
    const setsByTCG = {
      pokemon: [
        { id: 'poke-set-1', name: 'Scarlet & Violet', tcg: 'Pokémon', totalCards: 200 },
        { id: 'poke-set-2', name: 'Paldea Evolved', tcg: 'Pokémon', totalCards: 200 }
      ],
      mtg: [
        { id: 'mtg-set-1', name: 'Dominaria United', tcg: 'Magic', totalCards: 274 },
        { id: 'mtg-set-2', name: 'The Brothers War', tcg: 'Magic', totalCards: 287 }
      ],
      yugioh: [
        { id: 'yugioh-set-1', name: 'Burst of Destiny', tcg: 'Yu-Gi-Oh!', totalCards: 100 },
        { id: 'yugioh-set-2', name: 'Phantom Rage', tcg: 'Yu-Gi-Oh!', totalCards: 100 }
      ],
      starwars: [
        { id: 'sw-set-1', name: 'Spark of Rebellion', tcg: 'Star Wars', totalCards: 200 },
        { id: 'sw-set-2', name: 'Shadows of the Galaxy', tcg: 'Star Wars', totalCards: 200 }
      ],
      lorcana: [
        { id: 'lorcana-set-1', name: 'The First Chapter', tcg: 'Lorcana', totalCards: 204 },
        { id: 'lorcana-set-2', name: 'Rise of the Floodborn', tcg: 'Lorcana', totalCards: 204 }
      ]
    }

    let sets = []
    if (tcg) {
      sets = setsByTCG[tcg.toLowerCase()] || []
    } else {
      sets = Object.values(setsByTCG).flat()
    }

    res.json({
      success: true,
      data: sets.slice(0, parseInt(limit)),
      total: sets.length,
      tcgFilter: tcg || 'all',
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * POST /api/tcg/compare
   * Compare cards across TCG systems
   */
  router.post('/compare', asyncHandler(async (req, res) => {
    const { cardIds } = req.body

    if (!cardIds || !Array.isArray(cardIds) || cardIds.length === 0) {
      throw new ValidationError('Card IDs array is required')
    }

    if (cardIds.length > 10) {
      throw new ValidationError('Maximum 10 cards can be compared')
    }

    // Simulate comparison data
    const comparison = {
      cards: cardIds.map((id, index) => ({
        id,
        name: `Card ${index + 1}`,
        tcg: ['Pokémon', 'Magic', 'Yu-Gi-Oh!', 'Star Wars', 'Lorcana'][index % 5],
        price: 25.00 + (index * 5),
        trend: index % 2 === 0 ? 'up' : 'down',
        priceChange: (index + 1) * 2.5
      })),
      summary: {
        averagePrice: 35.00,
        highestPrice: 50.00,
        lowestPrice: 20.00,
        bestTrend: 'up'
      }
    }

    res.json({
      success: true,
      data: comparison,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/tcg/portfolio
   * Get portfolio aggregation across all TCG systems
   */
  router.get('/portfolio', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { userId } = req.query

    if (!userId || userId.trim() === '') {
      throw new ValidationError('User ID is required')
    }

    // Simulate portfolio data
    const portfolio = {
      userId,
      totalValue: 5250.00,
      totalCards: 450,
      byTCG: {
        pokemon: { value: 2100.00, cards: 150 },
        mtg: { value: 1500.00, cards: 100 },
        yugioh: { value: 900.00, cards: 120 },
        starwars: { value: 500.00, cards: 50 },
        lorcana: { value: 250.00, cards: 30 }
      },
      topCards: [
        { id: 'poke-1', name: 'Charizard ex', tcg: 'Pokémon', value: 500.00 },
        { id: 'mtg-1', name: 'Black Lotus', tcg: 'Magic', value: 450.00 }
      ]
    }

    res.json({
      success: true,
      data: portfolio,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/tcg/market-data
   * Get aggregated market data across all TCG systems
   */
  router.get('/market-data', cacheMiddleware(300), asyncHandler(async (req, res) => {
    const { timeframe = 'week' } = req.query

    if (!['day', 'week', 'month', 'year'].includes(timeframe)) {
      throw new ValidationError('Invalid timeframe')
    }

    // Simulate market data
    const marketData = {
      timeframe,
      totalMarketValue: 125000000,
      byTCG: {
        pokemon: { value: 45000000, growth: 12.5 },
        mtg: { value: 35000000, growth: 8.3 },
        yugioh: { value: 25000000, growth: 15.2 },
        starwars: { value: 12000000, growth: 22.1 },
        lorcana: { value: 8000000, growth: 35.5 }
      },
      topGainers: [
        { tcg: 'Lorcana', growth: 35.5 },
        { tcg: 'Star Wars', growth: 22.1 },
        { tcg: 'Yu-Gi-Oh!', growth: 15.2 }
      ],
      topLosers: [
        { tcg: 'Magic', growth: -2.1 },
        { tcg: 'Pokémon', growth: -1.5 }
      ]
    }

    res.json({
      success: true,
      data: marketData,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/tcg/stats
   * Get aggregated statistics across all TCG systems
   */
  router.get('/stats', cacheMiddleware(600), asyncHandler(async (req, res) => {
    const stats = {
      totalCards: 1250000,
      totalSets: 150,
      totalUsers: 500000,
      byTCG: {
        pokemon: { cards: 450000, sets: 50, users: 250000 },
        mtg: { cards: 350000, sets: 40, users: 150000 },
        yugioh: { cards: 250000, sets: 30, users: 75000 },
        starwars: { cards: 100000, sets: 20, users: 15000 },
        lorcana: { cards: 100000, sets: 10, users: 10000 }
      }
    }

    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    })
  }))

  /**
   * GET /api/tcg/health
   * Health check endpoint
   */
  router.get('/health', asyncHandler(async (req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      service: 'TCG Aggregation API',
      timestamp: new Date().toISOString()
    })
  }))

  return router
}

export default createTCGAggregationRoutes
