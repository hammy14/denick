import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import request from 'supertest'
import express from 'express'
import { createPokemonTCGConsolidatedRoutes } from '../routes/pokemonTCGConsolidated.js'
import { createMTGTCGConsolidatedRoutes } from '../routes/mtgTCGConsolidated.js'
import { createYuGiOhTCGConsolidatedRoutes } from '../routes/yugiohTCGConsolidated.js'
import { createStarWarsLorcanaConsolidatedRoutes } from '../routes/starWarsLorcanaConsolidated.js'
import { createTCGAggregationRoutes } from '../routes/tcgAggregation.js'

let app

beforeAll(() => {
  app = express()
  app.use(express.json())
  
  // Register routes
  app.use('/api/pokemon', createPokemonTCGConsolidatedRoutes())
  app.use('/api/mtg', createMTGTCGConsolidatedRoutes())
  app.use('/api/yugioh', createYuGiOhTCGConsolidatedRoutes())
  app.use('/api/starwars', createStarWarsLorcanaConsolidatedRoutes())
  app.use('/api/lorcana', createStarWarsLorcanaConsolidatedRoutes())
  app.use('/api/tcg', createTCGAggregationRoutes())
})

describe('Pokémon TCG API', () => {
  it('should return cards with valid search', async () => {
    const response = await request(app)
      .get('/api/pokemon/cards')
      .query({ search: 'Charizard' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should validate pagination parameters', async () => {
    const response = await request(app)
      .get('/api/pokemon/cards')
      .query({ page: 0 })
    
    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  it('should return trending cards', async () => {
    const response = await request(app)
      .get('/api/pokemon/trending')
      .query({ timeframe: 'week' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should validate deck with 60 cards', async () => {
    const response = await request(app)
      .post('/api/pokemon/deck-builder/validate')
      .send({
        cards: [
          { id: 'card-1', quantity: 60 }
        ],
        format: 'Standard'
      })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.valid).toBe(true)
  })

  it('should reject invalid deck', async () => {
    const response = await request(app)
      .post('/api/pokemon/deck-builder/validate')
      .send({
        cards: [
          { id: 'card-1', quantity: 30 }
        ],
        format: 'Standard'
      })
    
    expect(response.status).toBe(200)
    expect(response.body.valid).toBe(false)
  })

  it('should return health status', async () => {
    const response = await request(app)
      .get('/api/pokemon/health')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.status).toBe('healthy')
  })
})

describe('Magic: The Gathering API', () => {
  it('should return cards with valid search', async () => {
    const response = await request(app)
      .get('/api/mtg/cards')
      .query({ search: 'Black Lotus' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should return color information', async () => {
    const response = await request(app)
      .get('/api/mtg/colors')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
    expect(response.body.data.length).toBe(5)
  })

  it('should validate Commander deck with 100 cards', async () => {
    const response = await request(app)
      .post('/api/mtg/deck-builder/validate')
      .send({
        cards: Array(100).fill({ id: 'card-1', quantity: 1 }),
        format: 'Commander',
        commander: 'Black Lotus'
      })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })

  it('should return health status', async () => {
    const response = await request(app)
      .get('/api/mtg/health')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })
})

describe('Yu-Gi-Oh! API', () => {
  it('should return cards with valid search', async () => {
    const response = await request(app)
      .get('/api/yugioh/cards')
      .query({ search: 'Blue-Eyes' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should return archetypes', async () => {
    const response = await request(app)
      .get('/api/yugioh/archetypes')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should return banlist', async () => {
    const response = await request(app)
      .get('/api/yugioh/banlist')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.data.banned).toBeDefined()
    expect(response.body.data.limited).toBeDefined()
  })

  it('should validate deck with 40-60 cards', async () => {
    const response = await request(app)
      .post('/api/yugioh/deck-builder/validate')
      .send({
        cards: [
          { id: 'card-1', quantity: 50 }
        ],
        format: 'Advanced'
      })
    
    expect(response.status).toBe(200)
    expect(response.body.valid).toBe(true)
  })

  it('should return health status', async () => {
    const response = await request(app)
      .get('/api/yugioh/health')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })
})

describe('Star Wars & Lorcana API', () => {
  it('should return Star Wars cards', async () => {
    const response = await request(app)
      .get('/api/starwars/cards')
      .query({ search: 'Luke' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should return Lorcana cards', async () => {
    const response = await request(app)
      .get('/api/lorcana/cards')
      .query({ search: 'Mickey' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should validate Star Wars deck', async () => {
    const response = await request(app)
      .post('/api/starwars/deck-builder/validate')
      .send({
        cards: [
          { id: 'card-1', quantity: 50 }
        ],
        format: 'Constructed'
      })
    
    expect(response.status).toBe(200)
    expect(response.body.valid).toBe(true)
  })

  it('should validate Lorcana deck', async () => {
    const response = await request(app)
      .post('/api/lorcana/deck-builder/validate')
      .send({
        cards: [
          { id: 'card-1', quantity: 50 }
        ],
        format: 'Constructed'
      })
    
    expect(response.status).toBe(200)
    expect(response.body.valid).toBe(true)
  })
})

describe('Cross-TCG Aggregation API', () => {
  it('should search across all TCG systems', async () => {
    const response = await request(app)
      .get('/api/tcg/search')
      .query({ q: 'Dragon', limit: 50 })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should return trending cards across all systems', async () => {
    const response = await request(app)
      .get('/api/tcg/trending')
      .query({ timeframe: 'week' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should return sets from all systems', async () => {
    const response = await request(app)
      .get('/api/tcg/sets')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('should compare cards across systems', async () => {
    const response = await request(app)
      .post('/api/tcg/compare')
      .send({
        cardIds: ['card-1', 'card-2', 'card-3']
      })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.data.cards).toBeDefined()
  })

  it('should return market data', async () => {
    const response = await request(app)
      .get('/api/tcg/market-data')
      .query({ timeframe: 'week' })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.data.totalMarketValue).toBeDefined()
  })

  it('should return statistics', async () => {
    const response = await request(app)
      .get('/api/tcg/stats')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.data.totalCards).toBeDefined()
  })

  it('should return health status', async () => {
    const response = await request(app)
      .get('/api/tcg/health')
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })
})

describe('Error Handling', () => {
  it('should return 400 for invalid search query', async () => {
    const response = await request(app)
      .get('/api/pokemon/cards')
      .query({ pageSize: 1000 })
    
    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  it('should return 400 for invalid timeframe', async () => {
    const response = await request(app)
      .get('/api/pokemon/trending')
      .query({ timeframe: 'invalid' })
    
    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  it('should return 400 for missing required parameters', async () => {
    const response = await request(app)
      .post('/api/tcg/compare')
      .send({})
    
    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })
})

describe('Performance', () => {
  it('should respond within 1 second', async () => {
    const start = Date.now()
    await request(app)
      .get('/api/pokemon/cards')
      .query({ search: 'Charizard' })
    const duration = Date.now() - start
    
    expect(duration).toBeLessThan(1000)
  })

  it('should handle pagination efficiently', async () => {
    const response = await request(app)
      .get('/api/pokemon/cards')
      .query({ page: 5, pageSize: 50 })
    
    expect(response.status).toBe(200)
    expect(response.body.pagination.page).toBe(5)
  })
})
