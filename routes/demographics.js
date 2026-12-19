/**
 * Demographics API Routes
 * 
 * Provides endpoints for accessing victim demographic data,
 * including analysis, trends, and statistical comparisons.
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'
import DemographicsService from '../src/services/demographicsService.js'
import StatisticalAnalysis from '../src/services/statisticalAnalysis.js'

export default function demographicsRoutes(pools) {
  const r = Router()
  const pt = () => pools['tex7275_ProjectTracker']
  const service = new DemographicsService(pt())

  /**
   * GET /api/demographics/overview
   * Get demographics overview statistics
   */
  r.get('/demographics/overview', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const overview = await service.getDemographicsOverview(filters)

      res.json({
        ok: true,
        data: overview,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/overview:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/by-age
   * Get victim demographics by age group
   */
  r.get('/demographics/by-age', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const byAge = await service.getVictimsByAgeGroup(filters)

      res.json({
        ok: true,
        data: byAge,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/by-age:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/by-gender
   * Get victim demographics by gender
   */
  r.get('/demographics/by-gender', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const byGender = await service.getVictimsByGender(filters)

      res.json({
        ok: true,
        data: byGender,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/by-gender:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/by-race
   * Get victim demographics by race/ethnicity
   */
  r.get('/demographics/by-race', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const byRace = await service.getVictimsByRace(filters)

      res.json({
        ok: true,
        data: byRace,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/by-race:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/by-crime-type
   * Get victim demographics by crime type
   */
  r.get('/demographics/by-crime-type', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
      }

      const byCrimeType = await service.getVictimsByCrimeType(filters)

      res.json({
        ok: true,
        data: byCrimeType,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/by-crime-type:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/by-state
   * Get victim demographics by state
   */
  r.get('/demographics/by-state', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        crimeType: req.query.crime_type || null,
      }

      const byState = await service.getVictimsByState(filters)

      res.json({
        ok: true,
        data: byState,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/by-state:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/trends
   * Get demographic trends over time
   */
  r.get('/demographics/trends', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const trends = await service.getDemographicTrends(filters)

      res.json({
        ok: true,
        data: trends,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/trends:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/crosstab
   * Get demographic cross-tabulation
   */
  r.get('/demographics/crosstab', requireAuth, async (req, res) => {
    try {
      const dim1 = req.query.dimension1 || 'age_group'
      const dim2 = req.query.dimension2 || 'gender'

      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const crosstab = await service.getDemographicCrosstab(dim1, dim2, filters)

      res.json({
        ok: true,
        data: crosstab,
        dimensions: { dimension1: dim1, dimension2: dim2 },
      })
    } catch (error) {
      console.error('[ERROR] /demographics/crosstab:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/statistics
   * Get statistical analysis of demographics
   */
  r.get('/demographics/statistics', requireAuth, async (req, res) => {
    try {
      const dimension = req.query.dimension || 'age'

      // Get raw data for the dimension
      let data = []
      if (dimension === 'age') {
        const byAge = await service.getVictimsByAgeGroup()
        data = byAge.map(item => parseInt(item.avgAge))
      } else if (dimension === 'gender') {
        const byGender = await service.getVictimsByGender()
        data = byGender.map(item => item.count)
      } else if (dimension === 'race') {
        const byRace = await service.getVictimsByRace()
        data = byRace.map(item => item.count)
      }

      const stats = StatisticalAnalysis.distributionStats(data)
      const frequency = StatisticalAnalysis.frequencyDistribution(data, 10)

      res.json({
        ok: true,
        data: {
          dimension,
          statistics: stats,
          frequency,
        },
      })
    } catch (error) {
      console.error('[ERROR] /demographics/statistics:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/filters
   * Get available demographic filters
   */
  r.get('/demographics/filters', requireAuth, async (req, res) => {
    try {
      const filters = await service.getAvailableFilters()

      res.json({
        ok: true,
        data: filters,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/filters:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/export
   * Export demographics data to CSV
   */
  r.get('/demographics/export', requireAuth, async (req, res) => {
    try {
      const filters = {
        year: req.query.year ? parseInt(req.query.year) : null,
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const csv = await service.exportToCSV(filters)

      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', 'attachment; filename="demographics.csv"')
      res.send(csv)
    } catch (error) {
      console.error('[ERROR] /demographics/export:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/cache-stats
   * Get cache statistics (admin only)
   */
  r.get('/demographics/cache-stats', requireAuth, async (req, res) => {
    try {
      const stats = service.getCacheStats()

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /demographics/cache-stats:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * POST /api/demographics/cache-clear
   * Clear cache (admin only)
   */
  r.post('/demographics/cache-clear', requireAuth, async (req, res) => {
    try {
      service.clearCache()

      res.json({
        ok: true,
        message: 'Demographics cache cleared',
      })
    } catch (error) {
      console.error('[ERROR] /demographics/cache-clear:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * POST /api/demographics/compare
   * Compare two demographic groups
   */
  r.post('/demographics/compare', requireAuth, async (req, res) => {
    try {
      const { group1, group2, dimension } = req.body

      if (!group1 || !group2 || !dimension) {
        return res.status(400).json({
          error: 'Missing required parameters: group1, group2, dimension',
        })
      }

      // Get data for both groups
      let data1 = []
      let data2 = []

      if (dimension === 'age') {
        const byAge = await service.getVictimsByAgeGroup()
        data1 = byAge.filter(item => item.ageGroup === group1).map(item => parseInt(item.avgAge))
        data2 = byAge.filter(item => item.ageGroup === group2).map(item => parseInt(item.avgAge))
      } else if (dimension === 'gender') {
        const byGender = await service.getVictimsByGender()
        data1 = byGender.filter(item => item.gender === group1).map(item => item.count)
        data2 = byGender.filter(item => item.gender === group2).map(item => item.count)
      }

      const comparison = StatisticalAnalysis.compareDistributions(data1, data2)

      res.json({
        ok: true,
        data: {
          group1,
          group2,
          dimension,
          comparison,
        },
      })
    } catch (error) {
      console.error('[ERROR] /demographics/compare:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  /**
   * GET /api/demographics/outliers
   * Identify outliers in demographic data
   */
  r.get('/demographics/outliers', requireAuth, async (req, res) => {
    try {
      const dimension = req.query.dimension || 'age'

      let data = []
      if (dimension === 'age') {
        const byAge = await service.getVictimsByAgeGroup()
        data = byAge.map(item => parseInt(item.avgAge))
      } else if (dimension === 'gender') {
        const byGender = await service.getVictimsByGender()
        data = byGender.map(item => item.count)
      }

      const outliers = StatisticalAnalysis.identifyOutliers(data)

      res.json({
        ok: true,
        data: {
          dimension,
          outliers,
          count: outliers.length,
        },
      })
    } catch (error) {
      console.error('[ERROR] /demographics/outliers:', error.message)
      res.status(500).json({
        error: error.message,
      })
    }
  })

  return r
}
