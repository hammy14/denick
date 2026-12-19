import axios from 'axios'
import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'

/**
 * Pokémon TCG API Client
 * Integrates with the official Pokémon TCG API
 */
class PokemonTCGClient {
  constructor() {
    this.baseURL = 'https://api.pokemontcg.io/v2'
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Accept': 'application/json'
      }
    })
  }

  /**
   * Get all Pokémon TCG sets
   * @param {object} options - Query options (page, pageSize, q)
   * @returns {Promise} Sets data
   */
  async getSets(options = {}) {
    try {
      const params = {
        'page[size]': options.pageSize || 250,
        'page[number]': options.page || 1,
        ...options.query && { q: options.query }
      }

      const response = await this.client.get('/sets', { params })
      return {
        success: true,
        data: response.data.data,
        total: response.data.total,
        page: response.data.page
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get set by ID
   * @param {string} setId - Set ID
   * @returns {Promise} Set data
   */
  async getSet(setId) {
    try {
      const response = await this.client.get(`/sets/${setId}`)
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get all cards
   * @param {object} options - Query options (page, pageSize, q)
   * @returns {Promise} Cards data
   */
  async getCards(options = {}) {
    try {
      const params = {
        'page[size]': options.pageSize || 250,
        'page[number]': options.page || 1,
        ...options.query && { q: options.query }
      }

      const response = await this.client.get('/cards', { params })
      return {
        success: true,
        data: response.data.data,
        total: response.data.total,
        page: response.data.page
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get card by ID
   * @param {string} cardId - Card ID
   * @returns {Promise} Card data
   */
  async getCard(cardId) {
    try {
      const response = await this.client.get(`/cards/${cardId}`)
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Search cards by query
   * @param {string} query - Search query
   * @param {object} options - Additional options
   * @returns {Promise} Search results
   */
  async searchCards(query, options = {}) {
    try {
      const params = {
        q: query,
        'page[size]': options.pageSize || 100,
        'page[number]': options.page || 1
      }

      const response = await this.client.get('/cards', { params })
      return {
        success: true,
        data: response.data.data,
        total: response.data.total,
        page: response.data.page
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get cards by set ID
   * @param {string} setId - Set ID
   * @param {object} options - Query options
   * @returns {Promise} Cards data
   */
  async getCardsBySet(setId, options = {}) {
    try {
      const query = `q:set.id:${setId}`
      return await this.searchCards(query, options)
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get cards by rarity
   * @param {string} rarity - Rarity level
   * @param {object} options - Query options
   * @returns {Promise} Cards data
   */
  async getCardsByRarity(rarity, options = {}) {
    try {
      const query = `q:rarity:${rarity}`
      return await this.searchCards(query, options)
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get cards by type
   * @param {string} type - Card type
   * @param {object} options - Query options
   * @returns {Promise} Cards data
   */
  async getCardsByType(type, options = {}) {
    try {
      const query = `q:types:${type}`
      return await this.searchCards(query, options)
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get card types
   * @returns {Promise} Types data
   */
  async getTypes() {
    try {
      const response = await this.client.get('/types')
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get card rarities
   * @returns {Promise} Rarities data
   */
  async getRarities() {
    try {
      const response = await this.client.get('/rarities')
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get supertypes
   * @returns {Promise} Supertypes data
   */
  async getSupertypes() {
    try {
      const response = await this.client.get('/supertypes')
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }

  /**
   * Get subtypes
   * @returns {Promise} Subtypes data
   */
  async getSubtypes() {
    try {
      const response = await this.client.get('/subtypes')
      return {
        success: true,
        data: response.data.data
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }
}

/**
 * Create Pokémon TCG routes
 * @param {object} pools - Database connection pools
 * @returns {Router} Express router
 */
export function createPokemonTCGRoutes(pools) {
  const router = Router()
  const tcgClient = new PokemonTCGClient()

  /**
   * GET /api/pokemon/sets
   * Get all Pokémon TCG sets
   */
  router.get('/sets', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const pageSize = parseInt(req.query.pageSize) || 250
    const query = req.query.q

    const result = await tcgClient.getSets({ page, pageSize, query })

    if (!result.success) {
      throw new APIError('Failed to fetch sets', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page
    })
  }))

  /**
   * GET /api/pokemon/sets/:setId
   * Get set by ID
   */
  router.get('/sets/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params

    const result = await tcgClient.getSet(setId)

    if (!result.success) {
      throw new NotFoundError('Set not found')
    }

    res.json({
      success: true,
      data: result.data
    })
  }))

  /**
   * GET /api/pokemon/cards
   * Get all cards with optional search
   */
  router.get('/cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const pageSize = parseInt(req.query.pageSize) || 100
    const query = req.query.q

    let result
    if (query) {
      result = await tcgClient.searchCards(query, { page, pageSize })
    } else {
      result = await tcgClient.getCards({ page, pageSize })
    }

    if (!result.success) {
      throw new APIError('Failed to fetch cards', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page
    })
  }))

  /**
   * GET /api/pokemon/cards/:cardId
   * Get card by ID
   */
  router.get('/cards/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const result = await tcgClient.getCard(cardId)

    if (!result.success) {
      throw new NotFoundError('Card not found')
    }

    res.json({
      success: true,
      data: result.data
    })
  }))

  /**
   * GET /api/pokemon/cards/set/:setId
   * Get cards by set ID
   */
  router.get('/cards/set/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const page = parseInt(req.query.page) || 1
    const pageSize = parseInt(req.query.pageSize) || 100

    const result = await tcgClient.getCardsBySet(setId, { page, pageSize })

    if (!result.success) {
      throw new APIError('Failed to fetch cards', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page
    })
  }))

  /**
   * GET /api/pokemon/types
   * Get card types
   */
  router.get('/types', asyncHandler(async (req, res) => {
    const result = await tcgClient.getTypes()

    if (!result.success) {
      throw new APIError('Failed to fetch types', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data
    })
  }))

  /**
   * GET /api/pokemon/rarities
   * Get card rarities
   */
  router.get('/rarities', asyncHandler(async (req, res) => {
    const result = await tcgClient.getRarities()

    if (!result.success) {
      throw new APIError('Failed to fetch rarities', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data
    })
  }))

  /**
   * GET /api/pokemon/supertypes
   * Get supertypes
   */
  router.get('/supertypes', asyncHandler(async (req, res) => {
    const result = await tcgClient.getSupertypes()

    if (!result.success) {
      throw new APIError('Failed to fetch supertypes', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data
    })
  }))

  /**
   * GET /api/pokemon/subtypes
   * Get subtypes
   */
  router.get('/subtypes', asyncHandler(async (req, res) => {
    const result = await tcgClient.getSubtypes()

    if (!result.success) {
      throw new APIError('Failed to fetch subtypes', 500, result.error)
    }

    res.json({
      success: true,
      data: result.data
    })
  }))

  return router
}

export default {
  PokemonTCGClient,
  createPokemonTCGRoutes
}
