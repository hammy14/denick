/**
 * Crime Prediction & Trend Analysis API Routes
 * 
 * Provides endpoints for time-series forecasting, anomaly detection,
 * seasonal analysis, trend strength calculation, and model management.
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'
import CrimePredictionService from '../src/services/crimePredictionService.js'

export default function crimePredictionRoutes(pools) {
  const r = Router()
  const pt = () => pools['tex7275_ProjectTracker']
  const service = new CrimePredictionService(pt())

  /**
   * GET /api/crime-prediction/forecast
   * Get crime trend forecasts with confidence intervals
   */
  r.get('/crime-prediction/forecast', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const forecast = await service.predictCrimeTrends(filters)

      res.json({
        ok: true,
        data: forecast,
      })
    } catch (error) {
      console.error('[ERROR] /crime-prediction/forecast:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/anomalies
   * Detect anomalies in crime data
   */
  r.get('/crime-prediction/anomalies', requireAuth, async (req, res) => {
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
      console.error('[ERROR] /crime-prediction/anomalies:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/seasonality
   * Analyze seasonal patterns in crime data
   */
  r.get('/crime-prediction/seasonality', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const seasonality = await service.analyzeSeasonality(filters)

      res.json({
        ok: true,
        data: seasonality,
      })
    } catch (error) {
      console.error('[ERROR] /crime-prediction/seasonality:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/trends
   * Calculate trend strength using linear regression
   */
  r.get('/crime-prediction/trends', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const trends = await service.calculateTrendStrength(filters)

      res.json({
        ok: true,
        data: trends,
      })
    } catch (error) {
      console.error('[ERROR] /crime-prediction/trends:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/models
   * Get prediction model metrics
   */
  r.get('/crime-prediction/models', requireAuth, async (req, res) => {
    try {
      const modelId = req.query.model_id || null

      const models = await service.getModelMetrics(modelId)

      res.json({
        ok: true,
        data: models,
      })
    } catch (error) {
      console.error('[ERROR] /crime-prediction/models:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/confidence
   * Get confidence intervals for predictions
   */
  r.get('/crime-prediction/confidence', requireAuth, async (req, res) => {
    try {
      const confidence = parseFloat(req.query.confidence || 0.95)
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }

      const forecast = await service.predictCrimeTrends(filters)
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
      console.error('[ERROR] /crime-prediction/confidence:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * POST /api/crime-prediction/train
   * Train new prediction model
   */
  r.post('/crime-prediction/train', requireAuth, async (req, res) => {
    try {
      const { modelType = 'exponential-smoothing', filters = {} } = req.body

      // In production, this would trigger model training
      // For now, return a placeholder response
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
      console.error('[ERROR] /crime-prediction/train:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/export
   * Export prediction data
   */
  r.get('/crime-prediction/export', requireAuth, async (req, res) => {
    try {
      const filters = {
        state: req.query.state || null,
        crimeType: req.query.crime_type || null,
      }
      const format = req.query.format || 'csv'

      const forecast = await service.predictCrimeTrends(filters)

      if (format === 'csv') {
        // Generate CSV
        let csv = 'Period,Value,Lower,Upper,Margin\n'
        forecast.forecast.forEach(f => {
          const withCI = service.calculateConfidenceIntervals([f], 0.95)[0]
          csv += `${f.period},${f.value},${withCI.lower},${withCI.upper},${withCI.margin}\n`
        })

        res.setHeader('Content-Type', 'text/csv')
        res.setHeader('Content-Disposition', 'attachment; filename="crime-forecast.csv"')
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
      console.error('[ERROR] /crime-prediction/export:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * GET /api/crime-prediction/cache-stats
   * Get cache statistics
   */
  r.get('/crime-prediction/cache-stats', requireAuth, async (req, res) => {
    try {
      const stats = service.getCacheStats()

      res.json({
        ok: true,
        data: stats,
      })
    } catch (error) {
      console.error('[ERROR] /crime-prediction/cache-stats:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  /**
   * POST /api/crime-prediction/cache-clear
   * Clear cache
   */
  r.post('/crime-prediction/cache-clear', requireAuth, async (req, res) => {
    try {
      service.clearCache()

      res.json({
        ok: true,
        message: 'Cache cleared successfully',
      })
    } catch (error) {
      console.error('[ERROR] /crime-prediction/cache-clear:', error.message)
      res.status(500).json({
        ok: false,
        error: error.message,
      })
    }
  })

  return r
}
