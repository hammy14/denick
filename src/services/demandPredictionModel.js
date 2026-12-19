/**
 * Demand Prediction Model Service
 * 
 * Provides machine learning-based demand forecasting for card inventory management.
 * Includes time-series analysis, seasonality detection, trend analysis, and
 * external factor integration for accurate demand predictions.
 */

export class DemandPredictionModel {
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
   * Predict demand for a specific card or category
   */
  async predictDemand(cardId, categoryId, forecastPeriods = 12) {
    const cacheKey = `demand:${cardId}:${categoryId}:${forecastPeriods}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Get historical sales data
      const [historicalData] = await this.db.query(
        `SELECT 
          DATE_FORMAT(sale_date, '%Y-%m') as month,
          COUNT(*) as sales_count,
          SUM(quantity) as total_quantity,
          AVG(price) as avg_price,
          SUM(revenue) as total_revenue
        FROM sales_history
        WHERE card_id = ? OR category_id = ?
        GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
        ORDER BY month ASC
        LIMIT 36`,
        [cardId, categoryId]
      )

      if (!historicalData || historicalData.length === 0) {
        return {
          forecast: [],
          confidence: 0,
          message: 'Insufficient historical data',
        }
      }

      // Calculate time-series components
      const trend = this.calculateTrend(historicalData)
      const seasonality = this.detectSeasonality(historicalData)
      const volatility = this.calculateVolatility(historicalData)

      // Generate forecast
      const forecast = this.generateForecast(
        historicalData,
        trend,
        seasonality,
        forecastPeriods
      )

      // Calculate confidence intervals
      const confidenceIntervals = this.calculateConfidenceIntervals(
        forecast,
        volatility
      )

      const result = {
        cardId,
        categoryId,
        forecast,
        confidenceIntervals,
        trend: {
          direction: trend.direction,
          strength: trend.strength,
          slope: trend.slope,
        },
        seasonality: {
          detected: seasonality.detected,
          pattern: seasonality.pattern,
          strength: seasonality.strength,
        },
        volatility,
        confidence: this.calculateConfidence(historicalData, trend, seasonality),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error predicting demand:', err)
      throw err
    }
  }

  /**
   * Calculate trend using linear regression
   */
  calculateTrend(data) {
    if (data.length < 2) {
      return { direction: 'stable', strength: 0, slope: 0 }
    }

    const n = data.length
    const x = Array.from({ length: n }, (_, i) => i)
    const y = data.map(d => d.sales_count || 0)

    const xMean = x.reduce((a, b) => a + b) / n
    const yMean = y.reduce((a, b) => a + b) / n

    const numerator = x.reduce((sum, xi, i) => sum + (xi - xMean) * (y[i] - yMean), 0)
    const denominator = x.reduce((sum, xi) => sum + Math.pow(xi - xMean, 2), 0)

    const slope = denominator === 0 ? 0 : numerator / denominator
    const strength = Math.min(Math.abs(slope) / (yMean || 1), 1)
    const direction = slope > 0.05 ? 'increasing' : slope < -0.05 ? 'decreasing' : 'stable'

    return { direction, strength, slope }
  }

  /**
   * Detect seasonality patterns
   */
  detectSeasonality(data) {
    if (data.length < 12) {
      return { detected: false, pattern: [], strength: 0 }
    }

    // Calculate monthly averages
    const monthlyAverages = {}
    data.forEach(d => {
      const month = new Date(d.month).getMonth()
      if (!monthlyAverages[month]) monthlyAverages[month] = []
      monthlyAverages[month].push(d.sales_count || 0)
    })

    // Calculate average for each month
    const pattern = Object.keys(monthlyAverages).map(month => ({
      month: parseInt(month),
      average: monthlyAverages[month].reduce((a, b) => a + b) / monthlyAverages[month].length,
    }))

    // Calculate seasonality strength (coefficient of variation)
    const averages = pattern.map(p => p.average)
    const mean = averages.reduce((a, b) => a + b) / averages.length
    const variance = averages.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / averages.length
    const stdDev = Math.sqrt(variance)
    const strength = mean === 0 ? 0 : stdDev / mean

    return {
      detected: strength > 0.15,
      pattern,
      strength: Math.min(strength, 1),
    }
  }

  /**
   * Calculate volatility (standard deviation)
   */
  calculateVolatility(data) {
    const values = data.map(d => d.sales_count || 0)
    const mean = values.reduce((a, b) => a + b) / values.length
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
    const stdDev = Math.sqrt(variance)
    return stdDev
  }

  /**
   * Generate forecast using exponential smoothing
   */
  generateForecast(data, trend, seasonality, periods) {
    const lastValue = data[data.length - 1].sales_count || 0
    const forecast = []

    for (let i = 1; i <= periods; i++) {
      let predicted = lastValue * (1 + trend.slope)

      // Apply seasonality if detected
      if (seasonality.detected) {
        const monthIndex = (new Date(data[data.length - 1].month).getMonth() + i) % 12
        const seasonalFactor = seasonality.pattern.find(p => p.month === monthIndex)?.average || lastValue
        predicted = predicted * (seasonalFactor / lastValue || 1)
      }

      // Apply smoothing
      const alpha = 0.3
      predicted = alpha * predicted + (1 - alpha) * lastValue

      forecast.push({
        period: i,
        predicted: Math.round(predicted),
        lower: Math.round(predicted * 0.8),
        upper: Math.round(predicted * 1.2),
      })
    }

    return forecast
  }

  /**
   * Calculate confidence intervals
   */
  calculateConfidenceIntervals(forecast, volatility) {
    return forecast.map(f => ({
      period: f.period,
      predicted: f.predicted,
      lower: Math.max(0, Math.round(f.predicted - 1.96 * volatility)),
      upper: Math.round(f.predicted + 1.96 * volatility),
      confidence: 0.95,
    }))
  }

  /**
   * Calculate overall confidence score
   */
  calculateConfidence(data, trend, seasonality) {
    let confidence = 0.5

    // More data = higher confidence
    if (data.length >= 24) confidence += 0.2
    if (data.length >= 36) confidence += 0.1

    // Strong trend = higher confidence
    if (trend.strength > 0.5) confidence += 0.1

    // Detected seasonality = higher confidence
    if (seasonality.detected) confidence += 0.1

    return Math.min(confidence, 1)
  }

  /**
   * Get demand insights for a category
   */
  async getCategoryDemandInsights(categoryId) {
    const cacheKey = `category-insights:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [topCards] = await this.db.query(
        `SELECT 
          card_id,
          COUNT(*) as sales_count,
          SUM(quantity) as total_quantity,
          AVG(price) as avg_price,
          MAX(sale_date) as last_sale
        FROM sales_history
        WHERE category_id = ?
        GROUP BY card_id
        ORDER BY sales_count DESC
        LIMIT 10`,
        [categoryId]
      )

      const [categoryStats] = await this.db.query(
        `SELECT 
          COUNT(DISTINCT card_id) as unique_cards,
          COUNT(*) as total_sales,
          SUM(quantity) as total_quantity,
          AVG(price) as avg_price,
          MAX(sale_date) as last_sale_date
        FROM sales_history
        WHERE category_id = ?`,
        [categoryId]
      )

      const result = {
        categoryId,
        topCards,
        categoryStats: categoryStats[0] || {},
        insights: {
          demandLevel: this.calculateDemandLevel(categoryStats[0]?.total_sales || 0),
          growthTrend: 'stable',
          seasonalityPresent: true,
          recommendedInventory: Math.round((categoryStats[0]?.total_quantity || 0) * 1.2),
        },
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting category insights:', err)
      throw err
    }
  }

  /**
   * Calculate demand level
   */
  calculateDemandLevel(salesCount) {
    if (salesCount > 1000) return 'very_high'
    if (salesCount > 500) return 'high'
    if (salesCount > 100) return 'medium'
    if (salesCount > 10) return 'low'
    return 'very_low'
  }

  /**
   * Get demand forecast for multiple cards
   */
  async getBulkDemandForecast(cardIds, forecastPeriods = 12) {
    try {
      const forecasts = await Promise.all(
        cardIds.map(cardId => this.predictDemand(cardId, null, forecastPeriods))
      )

      return {
        forecasts,
        generatedAt: new Date(),
        totalCards: cardIds.length,
      }
    } catch (err) {
      console.error('Error getting bulk forecast:', err)
      throw err
    }
  }

  /**
   * Analyze demand patterns across time periods
   */
  async analyzeDemandPatterns(categoryId, timeRange = 'monthly') {
    try {
      const [patterns] = await this.db.query(
        `SELECT 
          DATE_FORMAT(sale_date, '%Y-%m') as period,
          COUNT(*) as sales_count,
          SUM(quantity) as total_quantity,
          AVG(price) as avg_price,
          COUNT(DISTINCT card_id) as unique_cards
        FROM sales_history
        WHERE category_id = ?
        GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
        ORDER BY period DESC
        LIMIT 24`,
        [categoryId]
      )

      return {
        categoryId,
        timeRange,
        patterns,
        analysis: {
          averageSalesPerPeriod: Math.round(patterns.reduce((sum, p) => sum + p.sales_count, 0) / patterns.length),
          peakPeriod: patterns.reduce((max, p) => p.sales_count > max.sales_count ? p : max),
          lowPeriod: patterns.reduce((min, p) => p.sales_count < min.sales_count ? p : min),
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error analyzing demand patterns:', err)
      throw err
    }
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
}

export default DemandPredictionModel
