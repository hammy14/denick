/**
 * Heatmap API Routes
 * 
 * Provides endpoints for accessing geographic crime heatmap data,
 * including real-time updates, hotspots, clusters, and exports.
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'
import HeatmapService from '../src/services/heatmapService.js'

export default function heatmapRoutes(pools) {
  const r = Router()
  const pt = () => pools['tex7275_ProjectTracker']
  const service = new HeatmapService(pt())

  /**
   * GET /api/heatmap/data
   * Get heatmap data for visualization
   */
  r.get('/heatmap/data', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
        radius: req.query.radius ? parseFloat(req.query.radius) : null,
      }

      const heatmapData = await service.getHeatmapData(filters)

      res.json({
        ok: true,
        data: heatmapData,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/data:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/bounds
   * Get heatmap data for a specific geographic bounding box
   */
  r.get('/heatmap/bounds', requireAuth, async (req, res) => {
    try {
      const bounds = {
        north: parseFloat(req.query.north),
        south: parseFloat(req.query.south),
        east: parseFloat(req.query.east),
        west: parseFloat(req.query.west),
      }

      // Validate bounds
      if (!bounds.north || !bounds.south || !bounds.east || !bounds.west) {
        return res.status(400).json({
          error: 'Missing or invalid bounds parameters (north, south, east, west)',
        })
      }

      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const heatmapData = await service.getHeatmapByBounds(bounds, filters)

      res.json({
        ok: true,
        data: heatmapData,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/bounds:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/hotspots
   * Get high-crime hotspots
   */
  r.get('/heatmap/hotspots', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const hotspots = await service.getHotspots(filters)

      res.json({
        ok: true,
        data: hotspots,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/hotspots:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/density
   * Get crime density by region
   */
  r.get('/heatmap/density', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const density = await service.getCrimeDensity(filters)

      res.json({
        ok: true,
        data: density,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/density:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/clusters
   * Get geographic clusters
   */
  r.get('/heatmap/clusters', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const clusters = await service.getGeographicClusters(filters)

      res.json({
        ok: true,
        data: clusters,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/clusters:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/stats
   * Get heatmap statistics
   */
  r.get('/heatmap/stats', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const stats = await service.getHeatmapStats(filters)

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/stats:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/filters
   * Get available geographic filters
   */
  r.get('/heatmap/filters', requireAuth, async (req, res) => {
    try {
      const filters = await service.getGeographicFilters()

      res.json({
        ok: true,
        data: filters,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/filters:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/export/geojson
   * Export heatmap data as GeoJSON
   */
  r.get('/heatmap/export/geojson', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const geojson = await service.exportToGeoJSON(filters)

      res.setHeader('Content-Type', 'application/geo+json')
      res.setHeader('Content-Disposition', 'attachment; filename="heatmap-data.geojson"')
      res.send(geojson)
    } catch (error) {
      console.error('[ERROR] /heatmap/export/geojson:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/cache-stats
   * Get cache statistics (admin only)
   */
  r.get('/heatmap/cache-stats', requireAuth, async (req, res) => {
    try {
      const stats = service.getCacheStats()

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/cache-stats:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * POST /api/heatmap/cache-clear
   * Clear cache (admin only)
   */
  r.post('/heatmap/cache-clear', requireAuth, async (req, res) => {
    try {
      service.clearCache()

      res.json({
        ok: true,
        message: 'Heatmap cache cleared',
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/cache-clear:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/search
   * Search for specific locations on heatmap
   */
  r.get('/heatmap/search', requireAuth, async (req, res) => {
    try {
      const query = req.query.q || ''
      const limit = req.query.limit ? parseInt(req.query.limit) : 10

      if (!query || query.length < 2) {
        return res.status(400).json({
          error: 'Search query must be at least 2 characters',
        })
      }

      const [results] = await pt().query(
        `SELECT 
          state,
          county,
          latitude,
          longitude,
          crime_count,
          crime_rate,
          year
        FROM crime_heatmap_data
        WHERE state LIKE ? OR county LIKE ?
        ORDER BY crime_rate DESC
        LIMIT ?`,
        [`%${query}%`, `%${query}%`, limit]
      )

      const data = results.map(row => ({
        state: row.state,
        county: row.county,
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
        crimeCount: row.crime_count,
        crimeRate: parseFloat(row.crime_rate || 0).toFixed(2),
        year: row.year,
      }))

      res.json({
        ok: true,
        data,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/search:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/nearby
   * Get nearby crime data for a specific location
   */
  r.get('/heatmap/nearby', requireAuth, async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat)
      const lng = parseFloat(req.query.lng)
      const radius = parseFloat(req.query.radius || 10) // km

      if (!lat || !lng) {
        return res.status(400).json({
          error: 'Missing latitude or longitude',
        })
      }

      const [results] = await pt().query(
        `SELECT 
          state,
          county,
          latitude,
          longitude,
          crime_count,
          crime_rate,
          crime_type,
          year,
          SQRT(POWER(latitude - ?, 2) + POWER(longitude - ?, 2)) * 111 as distance
        FROM crime_heatmap_data
        WHERE SQRT(POWER(latitude - ?, 2) + POWER(longitude - ?, 2)) * 111 <= ?
        ORDER BY distance ASC
        LIMIT 50`,
        [lat, lng, lat, lng, radius]
      )

      const data = results.map(row => ({
        state: row.state,
        county: row.county,
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
        crimeCount: row.crime_count,
        crimeRate: parseFloat(row.crime_rate || 0).toFixed(2),
        crimeType: row.crime_type,
        year: row.year,
        distance: parseFloat(row.distance).toFixed(2),
      }))

      res.json({
        ok: true,
        data,
        center: { lat, lng },
        radius,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/nearby:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/heatmap/trends
   * Get heatmap trends over time
   */
  r.get('/heatmap/trends', requireAuth, async (req, res) => {
    try {
      const state = req.query.state || null
      const county = req.query.county || null

      const [trends] = await pt().query(
        `SELECT 
          year,
          AVG(crime_rate) as avg_rate,
          SUM(crime_count) as total_crimes,
          COUNT(*) as locations
        FROM crime_heatmap_data
        WHERE 1=1
          ${state ? 'AND state = ?' : ''}
          ${county ? 'AND county = ?' : ''}
        GROUP BY year
        ORDER BY year ASC`,
        [state, county].filter(v => v !== null)
      )

      const data = trends.map(row => ({
        year: row.year,
        avgRate: parseFloat(row.avg_rate || 0).toFixed(2),
        totalCrimes: row.total_crimes,
        locations: row.locations,
      }))

      res.json({
        ok: true,
        data,
      })
    } catch (error) {
      console.error('[ERROR] /heatmap/trends:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  return r
}
