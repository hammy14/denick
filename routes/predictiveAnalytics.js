/**
 * Predictive Analytics API Routes
 * 
 * Provides endpoints for crime trend forecasting, pattern analysis,
 * anomaly detection, and predictive insights.
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'
import PredictiveAnalyticsService from '../src/services/predictiveAnalyticsService.js'

export default function predictiveAnalyticsRoutes(pools) {
  const r = Router()
  const pt = () => pools['tex7275_ProjectTracker']
  const service = new PredictiveAnalyticsService(pt())

  /**
   * GET /api/predictive/forecast
   * Get crime trend forecasts with multiple models
   */
  r.get('/predictive/forecast', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const forecast = await service.forecastCrimeTrends(filters)

      res.json({
        ok: true,
        data: forecast,
      })
    } catch (error) {
      console.error('[ERROR] /predictive/forecast:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/predictive/patterns
   * Analyze patterns in crime data
   */
  r.get('/predictive/patterns', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const patterns = await service.analyzePatterns(filters)

      res.json({
        ok: true,
        data: patterns,
      })
    } catch (error) {
      console.error('[ERROR] /predictive/patterns:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/predictive/anomalies
   * Detect anomalies in crime data
   */
  r.get('/predictive/anomalies', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const anomalies = await service.detectAnomalies(filters)

      res.json({
        ok: true,
        data: anomalies,
      })
    } catch (error) {
      console.error('[ERROR] /predictive/anomalies:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/predictive/insights
   * Generate actionable insights from data
   */
  r.get('/predictive/insights', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const insights = await service.generateInsights(filters)

      res.json({
        ok: true,
        data: insights,
      })
    } catch (error) {
      console.error('[ERROR] /predictive/insights:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/predictive/confidence
   * Get confidence intervals for predictions
   */
  r.get('/predictive/confidence', requireAuth, async (req, res) => {
    try {
      const confidence = parseFloat(req.query.confidence || 0.95)
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const forecast = await service.forecastCrimeTrends(filters)
      const withConfidence = service.calculateConfidenceIntervals(forecast.forecast, confidence)

      res.json({
        ok: true,
        data: {
          forecast: withConfidence,
          confidence,
          historical: forecast.historical,
        },
      })
    } catch (error) {
      console.error('[ERROR] /predictive/confidence:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * POST /api/predictive/train
   * Train new predictive model
   */
  r.post('/predictive/train', requireAuth, async (req, res) => {
    try {
      const { modelType = 'ensemble', filters = {} } = req.body

      // In production, this would trigger model training
      const result = {
        modelId: `model_${Date.now()}`,
        modelType,
        status: 'training',
        message: 'Model training initiated',
        estimatedTime: '5-10 minutes',
      }

      res.json({
        ok: true,
        data: result,
      })
    } catch (error) {
      console.error('[ERROR] /predictive/train:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/predictive/export
   * Export prediction data
   */
  r.get('/predictive/export', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }
      const format = req.query.format || 'csv'

      const forecast = await service.forecastCrimeTrends(filters)

      if (format === 'csv') {
        // Generate CSV
        let csv = 'Period,Value,Lower,Upper,Margin\n'
        forecast.forecast.forEach(f => {
          const withCI = service.calculateConfidenceIntervals([f], 0.95)[0]
          csv += `${f.period},${f.value},${withCI.lower},${withCI.upper},${withCI.margin}\n`
        })

        res.setHeader('Content-Type', 'text/csv')
        res.setHeader('Content-Disposition', 'attachment; filename="predictive-forecast.csv"')
        res.send(csv)
      } else if (format === 'json') {
        res.json({
          ok: true,
          data: forecast,
        })
      } else {
        res.status(400).json({
          ok: false,
          error: 'Unsupported format',
        })
      }
    } catch (error) {
      console.error('[ERROR] /predictive/export:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/predictive/cache-stats
   * Get cache statistics
   */
  r.get('/predictive/cache-stats', requireAuth, async (req, res) => {
    try {
      const stats = service.getCacheStats()

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /predictive/cache-stats:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * POST /api/predictive/cache-clear
   * Clear cache
   */
  r.post('/predictive/cache-clear', requireAuth, async (req, res) => {
    try {
      service.clearCache()

      res.json({
        ok: true,
        message: 'Cache cleared successfully',
      })
    } catch (error) {
      console.error('[ERROR] /predictive/cache-clear:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  return r
}
