import { Router } from 'express'
import { asyncHandler, APIError, NotFoundError } from './errorHandler.js'
import fetch from 'node-fetch'

/**
 * Pokémon TCG API Integration
 * Fetches card data, sets, and metadata from official Pokémon TCG API
 */

const POKEMON_TCG_API = 'https://api.pokemontcg.io/v2'

export function createPokemonAPIIntegrationRoutes(pools) {
  const router = Router()

  /**
   * GET /api/pokemon/api/sets
   * Fetch sets from Pokémon TCG API
   */
  router.get('/sets', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20

    try {
      const response = await fetch(`${POKEMON_TCG_API}/sets?page=${page}&pageSize=${limit}`)
      const data = await response.json()

      res.json({
        success: true,
        data: data.data,
        pagination: {
          page,
          limit,
          total: data.totalCount,
          pages: Math.ceil(data.totalCount / limit)
        }
      })
    } catch (error) {
      throw new APIError('Failed to fetch sets from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/sets/:setId
   * Fetch specific set from Pokémon TCG API
   */
  router.get('/sets/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params

    try {
      const response = await fetch(`${POKEMON_TCG_API}/sets/${setId}`)
      const data = await response.json()

      if (!data.data) {
        throw new NotFoundError('Set not found')
      }

      res.json({
        success: true,
        data: data.data
      })
    } catch (error) {
      if (error instanceof NotFoundError) throw error
      throw new APIError('Failed to fetch set from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/cards
   * Fetch cards from Pokémon TCG API with filtering
   */
  router.get('/cards', asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const q = req.query.q || ''
    const setId = req.query.set

    try {
      let query = ''
      if (q) {
        query += `name:"${q}"`
      }
      if (setId) {
        query += query ? ` AND ` : ''
        query += `q=set.id:${setId}`
      }

      const queryParam = query ? `?q=${encodeURIComponent(query)}&page=${page}&pageSize=${limit}` : `?page=${page}&pageSize=${limit}`
      const response = await fetch(`${POKEMON_TCG_API}/cards${queryParam}`)
      const data = await response.json()

      res.json({
        success: true,
        data: data.data,
        pagination: {
          page,
          limit,
          total: data.totalCount,
          pages: Math.ceil(data.totalCount / limit)
        }
      })
    } catch (error) {
      throw new APIError('Failed to fetch cards from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/cards/:cardId
   * Fetch specific card from Pokémon TCG API
   */
  router.get('/cards/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    try {
      const response = await fetch(`${POKEMON_TCG_API}/cards/${cardId}`)
      const data = await response.json()

      if (!data.data) {
        throw new NotFoundError('Card not found')
      }

      res.json({
        success: true,
        data: data.data
      })
    } catch (error) {
      if (error instanceof NotFoundError) throw error
      throw new APIError('Failed to fetch card from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/rarities
   * Fetch rarities from Pokémon TCG API
   */
  router.get('/rarities', asyncHandler(async (req, res) => {
    try {
      const response = await fetch(`${POKEMON_TCG_API}/rarities`)
      const data = await response.json()

      res.json({
        success: true,
        data: data.data
      })
    } catch (error) {
      throw new APIError('Failed to fetch rarities from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/types
   * Fetch card types from Pokémon TCG API
   */
  router.get('/types', asyncHandler(async (req, res) => {
    try {
      const response = await fetch(`${POKEMON_TCG_API}/types`)
      const data = await response.json()

      res.json({
        success: true,
        data: data.data
      })
    } catch (error) {
      throw new APIError('Failed to fetch types from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/supertypes
   * Fetch supertypes from Pokémon TCG API
   */
  router.get('/supertypes', asyncHandler(async (req, res) => {
    try {
      const response = await fetch(`${POKEMON_TCG_API}/supertypes`)
      const data = await response.json()

      res.json({
        success: true,
        data: data.data
      })
    } catch (error) {
      throw new APIError('Failed to fetch supertypes from Pokémon TCG API')
    }
  }))

  /**
   * GET /api/pokemon/api/subtypes
   * Fetch subtypes from Pokémon TCG API
   */
  router.get('/subtypes', asyncHandler(async (req, res) => {
    try {
      const response = await fetch(`${POKEMON_TCG_API}/subtypes`)
      const data = await response.json()

      res.json({
        success: true,
        data: data.data
      })
    } catch (error) {
      throw new APIError('Failed to fetch subtypes from Pokémon TCG API')
    }
  }))

  /**
   * POST /api/pokemon/api/sync-sets
   * Sync sets from Pokémon TCG API to local database
   */
  router.post('/sync-sets', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      let page = 1
      let totalSynced = 0
      let hasMore = true

      while (hasMore) {
        const response = await fetch(`${POKEMON_TCG_API}/sets?page=${page}&pageSize=100`)
        const data = await response.json()

        for (const set of data.data) {
          await connection.execute(`
            INSERT INTO pokemon_sets (id, name, series, total_cards, release_date, images_logo, images_symbol)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            series = VALUES(series),
            total_cards = VALUES(total_cards),
            release_date = VALUES(release_date),
            images_logo = VALUES(images_logo),
            images_symbol = VALUES(images_symbol)
          `, [
            set.id,
            set.name,
            set.series,
            set.total,
            set.releaseDate,
            set.images?.logo || null,
            set.images?.symbol || null
          ])
          totalSynced++
        }

        hasMore = data.page < data.pageCount
        page++
      }

      res.json({
        success: true,
        message: `Synced ${totalSynced} sets from Pokémon TCG API`
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/api/sync-cards/:setId
   * Sync cards for specific set from Pokémon TCG API
   */
  router.post('/sync-cards/:setId', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      let page = 1
      let totalSynced = 0
      let hasMore = true

      while (hasMore) {
        const response = await fetch(`${POKEMON_TCG_API}/cards?q=set.id:${setId}&page=${page}&pageSize=100`)
        const data = await response.json()

        for (const card of data.data) {
          await connection.execute(`
            INSERT INTO pokemon_cards (id, name, set_id, card_number, rarity, hp, types, attack_cost, attack_damage, attack_text, ability_name, ability_text, weakness, resistance, retreat_cost, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            rarity = VALUES(rarity),
            hp = VALUES(hp),
            types = VALUES(types),
            image_url = VALUES(image_url)
          `, [
            card.id,
            card.name,
            card.set.id,
            card.number,
            card.rarity || null,
            card.hp || null,
            card.types?.join(',') || null,
            card.attacks?.[0]?.cost?.join(',') || null,
            card.attacks?.[0]?.damage || null,
            card.attacks?.[0]?.text || null,
            card.abilities?.[0]?.name || null,
            card.abilities?.[0]?.text || null,
            card.weaknesses?.[0]?.type || null,
            card.resistances?.[0]?.type || null,
            card.retreatCost?.length || null,
            card.images?.large || null
          ])
          totalSynced++
        }

        hasMore = data.page < data.pageCount
        page++
      }

      res.json({
        success: true,
        message: `Synced ${totalSynced} cards for set ${setId}`
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonAPIIntegrationRoutes
}
