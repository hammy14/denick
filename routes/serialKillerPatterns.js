/**
 * Serial Killer Pattern Recognition & Profiling API Routes
 * 
 * Provides endpoints for behavioral analysis, victim patterns,
 * geographic patterns, temporal patterns, similarity scoring,
 * case clustering, and risk assessment.
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'
import SerialKillerPatternService from '../src/services/serialKillerPatternService.js'

export default function serialKillerPatternsRoutes(pools) {
  const r = Router()
  const pt = () => pools['tex7275_ProjectTracker']
  const service = new SerialKillerPatternService(pt())

  /**
   * GET /api/serial-killer/behavioral
   * Analyze behavioral patterns
   */
  r.get('/serial-killer/behavioral', requireAuth, async (req, res) => {
    try {
      const killerId = req.query.killer_id ? parseInt(req.query.killer_id) : null
      const filters = {}

      const patterns = await service.analyzeBehavioralPatterns(killerId, filters)

      res.json({
        ok: true,
        data: patterns,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/behavioral:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/victim
   * Identify victim selection patterns
   */
  r.get('/serial-killer/victim', requireAuth, async (req, res) => {
    try {
      const killerId = req.query.killer_id ? parseInt(req.query.killer_id) : null
      const filters = {}

      const victimPatterns = await service.identifyVictimPatterns(killerId, filters)

      res.json({
        ok: true,
        data: victimPatterns,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/victim:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/geographic
   * Analyze geographic patterns
   */
  r.get('/serial-killer/geographic', requireAuth, async (req, res) => {
    try {
      const killerId = req.query.killer_id ? parseInt(req.query.killer_id) : null
      const filters = {}

      const geoPatterns = await service.analyzeGeographicPatterns(killerId, filters)

      res.json({
        ok: true,
        data: geoPatterns,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/geographic:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/temporal
   * Detect temporal patterns
   */
  r.get('/serial-killer/temporal', requireAuth, async (req, res) => {
    try {
      const killerId = req.query.killer_id ? parseInt(req.query.killer_id) : null
      const filters = {}

      const tempPatterns = await service.detectTemporalPatterns(killerId, filters)

      res.json({
        ok: true,
        data: tempPatterns,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/temporal:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/similarity
   * Calculate similarity score between cases
   */
  r.get('/serial-killer/similarity', requireAuth, async (req, res) => {
    try {
      const killerId1 = parseInt(req.query.killer_id_1)
      const killerId2 = parseInt(req.query.killer_id_2)

      if (!killerId1 || !killerId2) {
        return res.status(400).json({
          ok: false,
          error: 'Both killer_id_1 and killer_id_2 are required',
        })
      }

      const similarity = await service.calculateSimilarityScore(killerId1, killerId2)

      res.json({
        ok: true,
        data: similarity,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/similarity:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/clusters
   * Find similar cases (clustering)
   */
  r.get('/serial-killer/clusters', requireAuth, async (req, res) => {
    try {
      const killerId = parseInt(req.query.killer_id)
      const threshold = parseFloat(req.query.threshold || 0.6)

      if (!killerId) {
        return res.status(400).json({
          ok: false,
          error: 'killer_id is required',
        })
      }

      const clusters = await service.findSimilarCases(killerId, threshold)

      res.json({
        ok: true,
        data: clusters,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/clusters:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/profile
   * Generate behavioral profile
   */
  r.get('/serial-killer/profile', requireAuth, async (req, res) => {
    try {
      const killerId = parseInt(req.query.killer_id)

      if (!killerId) {
        return res.status(400).json({
          ok: false,
          error: 'killer_id is required',
        })
      }

      const profile = await service.generateBehavioralProfile(killerId)

      res.json({
        ok: true,
        data: profile,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/profile:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/risk
   * Assess risk level
   */
  r.get('/serial-killer/risk', requireAuth, async (req, res) => {
    try {
      const killerId = parseInt(req.query.killer_id)

      if (!killerId) {
        return res.status(400).json({
          ok: false,
          error: 'killer_id is required',
        })
      }

      const riskAssessment = await service.assessRiskLevel(killerId)

      res.json({
        ok: true,
        data: riskAssessment,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/risk:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/serial-killer/cache-stats
   * Get cache statistics
   */
  r.get('/serial-killer/cache-stats', requireAuth, async (req, res) => {
    try {
      const stats = service.getCacheStats()

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/cache-stats:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * POST /api/serial-killer/cache-clear
   * Clear cache
   */
  r.post('/serial-killer/cache-clear', requireAuth, async (req, res) => {
    try {
      service.clearCache()

      res.json({
        ok: true,
        message: 'Cache cleared successfully',
      })
    } catch (error) {
      console.error('[ERROR] /serial-killer/cache-clear:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  return r
}
