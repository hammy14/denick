/**
 * Crime Prediction & Trend Analysis Service
 * 
 * Provides time-series forecasting, anomaly detection, seasonal analysis,
 * and trend strength calculation for crime data. Includes model management
 * and confidence interval calculations.
 */

export class CrimePredictionService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
    this.models = new Map()
  }

  /**
   * Get from cache with TTL check
   */
  getFromCache(key) {
    const item = this.cache.get(key)
    if (!item) return null
    if (Date.now() - item.timestamp > this.cacheTTL) {
      this.cache.delete(key)
      return null
    }
    return item.data
  }

  /**
   * Set item in cache with timestamp
   */
  setInCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    })
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear()
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      ttl: this.cacheTTL,
      items: Array.from(this.cache.keys()),
    }
  }

  /**
   * Predict crime trends using time-series forecasting
   * Uses exponential smoothing and ARIMA-like approach
   */
  async predictCrimeTrends(filters = {}) {
    const cacheKey = `trends:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Get historical data
      const [data] = await this.db.query(
        `SELECT 
          year,
          month,
          crime_type,
          COUNT(*) as count,
          AVG(rate) as avg_rate
        FROM crime_statistics
        WHERE 1=1
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY year, month, crime_type
        ORDER BY year ASC, month ASC`,
        this.buildParams(filters, ['state', 'crimeType'])
      )

      if (!data || data.length === 0) {
        return {
          forecast: [],
          historical: [],
          confidence: 0,
          message: 'Insufficient data for forecasting',
        }
      }

      // Calculate trend using simple exponential smoothing
      const forecast = this.exponentialSmoothing(data, 12) // 12 months ahead
      const trend = this.calculateTrend(data)
      const seasonality = this.detectSeasonality(data)

      const result = {
        forecast,
        historical: data,
        trend,
        seasonality,
        confidence: this.calculateConfidence(data),
        modelType: 'exponential-smoothing',
        generatedAt: new Date().toISOString(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error predicting crime trends:', error.message)
      throw new Error(`Failed to predict crime trends: ${error.message}`)
    }
  }

  /**
   * Detect anomalies in crime data using statistical methods
   */
  async detectAnomalies(filters = {}) {
    const cacheKey = `anomalies:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          id,
          year,
          month,
          crime_type,
          state,
          count,
          rate
        FROM crime_statistics
        WHERE 1=1
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        ORDER BY year ASC, month ASC`,
        this.buildParams(filters, ['state', 'crimeType'])
      )

      if (!data || data.length < 10) {
        return {
          anomalies: [],
          message: 'Insufficient data for anomaly detection',
        }
      }

      // Calculate mean and standard deviation
      const mean = data.reduce((sum, d) => sum + (d.rate || 0), 0) / data.length
      const variance = data.reduce((sum, d) => sum + Math.pow((d.rate || 0) - mean, 2), 0) / data.length
      const stdDev = Math.sqrt(variance)

      // Identify anomalies (values > 2.5 standard deviations from mean)
      const anomalies = data
        .map((d, idx) => ({
          ...d,
          zScore: ((d.rate || 0) - mean) / stdDev,
          isAnomaly: Math.abs(((d.rate || 0) - mean) / stdDev) > 2.5,
          severity: Math.abs(((d.rate || 0) - mean) / stdDev),
        }))
        .filter(d => d.isAnomaly)
        .sort((a, b) => b.severity - a.severity)

      const result = {
        anomalies,
        statistics: {
          mean: parseFloat(mean.toFixed(2)),
          stdDev: parseFloat(stdDev.toFixed(2)),
          threshold: parseFloat((mean + 2.5 * stdDev).toFixed(2)),
        },
        count: anomalies.length,
        percentage: parseFloat(((anomalies.length / data.length) * 100).toFixed(2)),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error detecting anomalies:', error.message)
      throw new Error(`Failed to detect anomalies: ${error.message}`)
    }
  }

  /**
   * Analyze seasonality patterns in crime data
   */
  async analyzeSeasonality(filters = {}) {
    const cacheKey = `seasonality:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          month,
          crime_type,
          AVG(count) as avg_count,
          AVG(rate) as avg_rate,
          COUNT(*) as occurrences
        FROM crime_statistics
        WHERE 1=1
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY month, crime_type
        ORDER BY month ASC`,
        this.buildParams(filters, ['state', 'crimeType'])
      )

      if (!data || data.length === 0) {
        return {
          seasonality: [],
          message: 'Insufficient data for seasonality analysis',
        }
      }

      // Calculate seasonal indices
      const overallAvg = data.reduce((sum, d) => sum + (d.avg_rate || 0), 0) / data.length
      const seasonality = data.map(d => ({
        month: d.month,
        crimeType: d.crime_type,
        avgRate: parseFloat((d.avg_rate || 0).toFixed(2)),
        seasonalIndex: parseFloat(((d.avg_rate || 0) / overallAvg).toFixed(3)),
        occurrences: d.occurrences,
      }))

      // Identify peak and low seasons
      const sorted = [...seasonality].sort((a, b) => b.seasonalIndex - a.seasonalIndex)
      const peakSeasons = sorted.slice(0, 3)
      const lowSeasons = sorted.slice(-3)

      const result = {
        seasonality,
        peakSeasons,
        lowSeasons,
        overallAverage: parseFloat(overallAvg.toFixed(2)),
        seasonalityStrength: this.calculateSeasonalityStrength(seasonality),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error analyzing seasonality:', error.message)
      throw new Error(`Failed to analyze seasonality: ${error.message}`)
    }
  }

  /**
   * Calculate trend strength using linear regression
   */
  async calculateTrendStrength(filters = {}) {
    const cacheKey = `trend-strength:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          year,
          AVG(rate) as avg_rate,
          COUNT(*) as count
        FROM crime_statistics
        WHERE 1=1
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY year
        ORDER BY year ASC`,
        this.buildParams(filters, ['state', 'crimeType'])
      )

      if (!data || data.length < 2) {
        return {
          trend: 'insufficient_data',
          strength: 0,
          slope: 0,
          rSquared: 0,
        }
      }

      // Linear regression
      const n = data.length
      const xValues = Array.from({ length: n }, (_, i) => i)
      const yValues = data.map(d => d.avg_rate || 0)

      const xMean = xValues.reduce((a, b) => a + b) / n
      const yMean = yValues.reduce((a, b) => a + b) / n

      const numerator = xValues.reduce((sum, x, i) => sum + (x - xMean) * (yValues[i] - yMean), 0)
      const denominator = xValues.reduce((sum, x) => sum + Math.pow(x - xMean, 2), 0)

      const slope = denominator !== 0 ? numerator / denominator : 0
      const intercept = yMean - slope * xMean

      // Calculate R-squared
      const ssRes = yValues.reduce((sum, y, i) => sum + Math.pow(y - (slope * xValues[i] + intercept), 2), 0)
      const ssTot = yValues.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0)
      const rSquared = ssTot !== 0 ? 1 - (ssRes / ssTot) : 0

      const trend = slope > 0.1 ? 'increasing' : slope < -0.1 ? 'decreasing' : 'stable'

      const result = {
        trend,
        slope: parseFloat(slope.toFixed(4)),
        intercept: parseFloat(intercept.toFixed(2)),
        rSquared: parseFloat(rSquared.toFixed(4)),
        strength: parseFloat(Math.abs(rSquared).toFixed(4)),
        dataPoints: n,
        yearRange: `${data[0].year}-${data[n - 1].year}`,
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error calculating trend strength:', error.message)
      throw new Error(`Failed to calculate trend strength: ${error.message}`)
    }
  }

  /**
   * Get model metrics and performance statistics
   */
  async getModelMetrics(modelId = null) {
    try {
      const [metrics] = await this.db.query(
        `SELECT 
          id,
          model_type,
          accuracy,
          precision,
          recall,
          f1_score,
          rmse,
          mae,
          created_at,
          updated_at
        FROM prediction_models
        ${modelId ? 'WHERE id = ?' : ''}
        ORDER BY created_at DESC
        LIMIT 10`,
        modelId ? [modelId] : []
      )

      return metrics.map(m => ({
        id: m.id,
        modelType: m.model_type,
        accuracy: parseFloat((m.accuracy || 0).toFixed(4)),
        precision: parseFloat((m.precision || 0).toFixed(4)),
        recall: parseFloat((m.recall || 0).toFixed(4)),
        f1Score: parseFloat((m.f1_score || 0).toFixed(4)),
        rmse: parseFloat((m.rmse || 0).toFixed(4)),
        mae: parseFloat((m.mae || 0).toFixed(4)),
        createdAt: m.created_at,
        updatedAt: m.updated_at,
      }))
    } catch (error) {
      console.error('Error getting model metrics:', error.message)
      throw new Error(`Failed to get model metrics: ${error.message}`)
    }
  }

  /**
   * Compare multiple prediction models
   */
  async compareModels(modelIds = []) {
    try {
      const [models] = await this.db.query(
        `SELECT 
          id,
          model_type,
          accuracy,
          precision,
          recall,
          f1_score,
          rmse,
          mae,
          training_time,
          created_at
        FROM prediction_models
        WHERE id IN (${modelIds.map(() => '?').join(',')})
        ORDER BY accuracy DESC`,
        modelIds
      )

      if (models.length === 0) {
        return {
          models: [],
          comparison: null,
          bestModel: null,
        }
      }

      // Calculate comparison metrics
      const comparison = {
        bestAccuracy: Math.max(...models.map(m => m.accuracy || 0)),
        avgAccuracy: models.reduce((sum, m) => sum + (m.accuracy || 0), 0) / models.length,
        bestF1: Math.max(...models.map(m => m.f1_score || 0)),
        avgF1: models.reduce((sum, m) => sum + (m.f1_score || 0), 0) / models.length,
        bestRMSE: Math.min(...models.map(m => m.rmse || Infinity)),
        avgRMSE: models.reduce((sum, m) => sum + (m.rmse || 0), 0) / models.length,
      }

      const result = {
        models: models.map(m => ({
          id: m.id,
          modelType: m.model_type,
          accuracy: parseFloat((m.accuracy || 0).toFixed(4)),
          precision: parseFloat((m.precision || 0).toFixed(4)),
          recall: parseFloat((m.recall || 0).toFixed(4)),
          f1Score: parseFloat((m.f1_score || 0).toFixed(4)),
          rmse: parseFloat((m.rmse || 0).toFixed(4)),
          mae: parseFloat((m.mae || 0).toFixed(4)),
          trainingTime: m.training_time,
          createdAt: m.created_at,
        })),
        comparison: {
          bestAccuracy: parseFloat(comparison.bestAccuracy.toFixed(4)),
          avgAccuracy: parseFloat(comparison.avgAccuracy.toFixed(4)),
          bestF1: parseFloat(comparison.bestF1.toFixed(4)),
          avgF1: parseFloat(comparison.avgF1.toFixed(4)),
          bestRMSE: parseFloat(comparison.bestRMSE.toFixed(4)),
          avgRMSE: parseFloat(comparison.avgRMSE.toFixed(4)),
        },
        bestModel: models[0],
      }

      return result
    } catch (error) {
      console.error('Error comparing models:', error.message)
      throw new Error(`Failed to compare models: ${error.message}`)
    }
  }

  /**
   * Calculate confidence intervals for predictions
   */
  calculateConfidenceIntervals(forecast, confidence = 0.95) {
    // Calculate standard error from forecast residuals
    const mean = forecast.reduce((sum, f) => sum + f.value, 0) / forecast.length
    const variance = forecast.reduce((sum, f) => sum + Math.pow(f.value - mean, 2), 0) / forecast.length
    const stdError = Math.sqrt(variance)

    // Z-score for 95% confidence
    const zScore = confidence === 0.95 ? 1.96 : confidence === 0.90 ? 1.645 : 1.96

    return forecast.map(f => ({
      ...f,
      lower: parseFloat((f.value - zScore * stdError).toFixed(2)),
      upper: parseFloat((f.value + zScore * stdError).toFixed(2)),
      margin: parseFloat((zScore * stdError).toFixed(2)),
    }))
  }

  /**
   * Helper: Exponential smoothing forecast
   */
  exponentialSmoothing(data, periods, alpha = 0.3) {
    if (data.length === 0) return []

    const values = data.map(d => d.count || d.avg_rate || 0)
    const forecast = []
    let level = values[0]

    for (let i = 0; i < periods; i++) {
      forecast.push({
        period: i + 1,
        value: parseFloat(level.toFixed(2)),
        timestamp: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString(),
      })

      if (i < values.length - 1) {
        level = alpha * values[i + 1] + (1 - alpha) * level
      }
    }

    return forecast
  }

  /**
   * Helper: Calculate trend
   */
  calculateTrend(data) {
    if (data.length < 2) return 'insufficient_data'

    const first = data[0].count || data[0].avg_rate || 0
    const last = data[data.length - 1].count || data[data.length - 1].avg_rate || 0
    const change = ((last - first) / first) * 100

    return {
      direction: change > 5 ? 'increasing' : change < -5 ? 'decreasing' : 'stable',
      percentChange: parseFloat(change.toFixed(2)),
      firstValue: parseFloat(first.toFixed(2)),
      lastValue: parseFloat(last.toFixed(2)),
    }
  }

  /**
   * Helper: Detect seasonality
   */
  detectSeasonality(data) {
    const monthlyAverages = {}
    data.forEach(d => {
      if (!monthlyAverages[d.month]) {
        monthlyAverages[d.month] = []
      }
      monthlyAverages[d.month].push(d.count || d.avg_rate || 0)
    })

    const monthlyMeans = Object.entries(monthlyAverages).map(([month, values]) => ({
      month: parseInt(month),
      mean: values.reduce((a, b) => a + b) / values.length,
    }))

    const overallMean = monthlyMeans.reduce((sum, m) => sum + m.mean, 0) / monthlyMeans.length
    const seasonalIndices = monthlyMeans.map(m => ({
      month: m.month,
      index: parseFloat((m.mean / overallMean).toFixed(3)),
    }))

    return {
      indices: seasonalIndices,
      strength: this.calculateSeasonalityStrength(seasonalIndices),
    }
  }

  /**
   * Helper: Calculate seasonality strength
   */
  calculateSeasonalityStrength(seasonality) {
    if (!seasonality || seasonality.length === 0) return 0

    const indices = seasonality.map(s => s.seasonalIndex || s.index || 1)
    const mean = indices.reduce((a, b) => a + b) / indices.length
    const variance = indices.reduce((sum, idx) => sum + Math.pow(idx - mean, 2), 0) / indices.length

    return parseFloat(Math.sqrt(variance).toFixed(3))
  }

  /**
   * Helper: Calculate confidence
   */
  calculateConfidence(data) {
    if (!data || data.length < 5) return 0.3
    if (data.length < 20) return 0.6
    if (data.length < 50) return 0.8
    return 0.95
  }

  /**
   * Helper: Build query parameters
   */
  buildParams(filters, keys = []) {
    const params = []
    keys.forEach(key => {
      if (filters[key]) {
        params.push(filters[key])
      }
    })
    return params
  }
}

export default CrimePredictionService
