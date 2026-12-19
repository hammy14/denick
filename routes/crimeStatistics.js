/**
 * Crime Statistics API Routes
 * 
 * Provides endpoints for accessing crime statistics data,
 * including dashboards, trends, comparisons, and exports.
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'
import CrimeStatisticsService from '../src/services/crimeStatisticsService.js'

export default function crimeStatisticsRoutes(pools) {
  const r = Router()
  const pt = () => pools['tex7275_ProjectTracker']
  const service = new CrimeStatisticsService(pt())

  /**
   * GET /api/crime-stats/overview
   * Get dashboard overview statistics
   */
  r.get('/crime-stats/overview', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const overview = await service.getDashboardOverview(filters)

      res.json({
        ok: true,
        data: overview,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/overview:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/trends
   * Get crime trends over time
   */
  r.get('/crime-stats/trends', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const trends = await service.getCrimeTrends(filters)

      res.json({
        ok: true,
        data: trends,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/trends:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/by-state
   * Get crime statistics by state
   */
  r.get('/crime-stats/by-state', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        crimeType: req.query.crime_type || null,
      }

      const byState = await service.getCrimeByState(filters)

      res.json({
        ok: true,
        data: byState,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/by-state:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/by-type
   * Get crime statistics by type
   */
  r.get('/crime-stats/by-type', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
      }

      const byType = await service.getCrimeByType(filters)

      res.json({
        ok: true,
        data: byType,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/by-type:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/comparison
   * Get comparison data (serial killers vs general crime)
   */
  r.get('/crime-stats/comparison', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
      }

      const comparison = await service.getComparisonData(filters)

      res.json({
        ok: true,
        data: comparison,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/comparison:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/filters
   * Get available filters (years, states, crime types)
   */
  r.get('/crime-stats/filters', requireAuth, async (req, res) => {
    try {
      const filters = await service.getAvailableFilters()

      res.json({
        ok: true,
        data: filters,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/filters:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/export
   * Export crime statistics data
   */
  r.get('/crime-stats/export', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const csv = await service.exportToCSV(filters)

      // Set response headers for CSV download
      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', 'attachment; filename="crime-statistics.csv"')
      res.send(csv)
    } catch (error) {
      console.error('[ERROR] /crime-stats/export:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-stats/cache-stats
   * Get cache statistics (admin only)
   */
  r.get('/crime-stats/cache-stats', requireAuth, async (req, res) => {
    try {
      const stats = service.getCacheStats()

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/cache-stats:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * POST /api/crime-stats/cache-clear
   * Clear cache (admin only)
   */
  r.post('/crime-stats/cache-clear', requireAuth, async (req, res) => {
    try {
      service.clearCache()

      res.json({
        ok: true,
        message: 'Cache cleared',
      })
    } catch (error) {
      console.error('[ERROR] /crime-stats/cache-clear:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  return r
}
