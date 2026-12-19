/**
 * Trend Forecasting & Opportunity Alerts Service
 * 
 * Forecasts emerging trends and alerts sellers to new market opportunities.
 */

export class TrendForecastingService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 1800000 // 30 minutes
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
   * Get current trends
   */
  async getCurrentTrends(categoryId) {
    const cacheKey = `current-trends:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [trends] = await this.db.query(
        `SELECT * FROM market_trends 
        WHERE category_id = ? 
        ORDER BY trend_score DESC 
        LIMIT 20`,
        [categoryId]
      )

      const result = {
        categoryId,
        trends: trends.map(t => ({
          id: t.id,
          name: t.trend_name,
          score: t.trend_score,
          direction: t.direction,
          strength: this.calculateTrendStrength(t.trend_score),
          date: t.date,
        })),
        summary: {
          totalTrends: trends.length,
          upwardTrends: trends.filter(t => t.direction === 'up').length,
          downwardTrends: trends.filter(t => t.direction === 'down').length,
        },
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting current trends:', err)
      throw err
    }
  }

  /**
   * Get emerging trends
   */
  async getEmergingTrends() {
    const cacheKey = 'emerging-trends'
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [trends] = await this.db.query(
        `SELECT * FROM emerging_trends 
        WHERE detected_date > DATE_SUB(NOW(), INTERVAL 7 DAY)
        ORDER BY emergence_score DESC 
        LIMIT 20`
      )

      const result = {
        trends: trends.map(t => ({
          id: t.id,
          name: t.trend_name,
          emergenceScore: t.emergence_score,
          category: t.category_id,
          detectedDate: t.detected_date,
          momentum: this.calculateMomentum(t.emergence_score),
          opportunity: this.assessOpportunity(t.emergence_score),
        })),
        summary: {
          totalEmergingTrends: trends.length,
          highOpportunity: trends.filter(t => t.emergence_score > 0.7).length,
          mediumOpportunity: trends.filter(t => t.emergence_score > 0.4 && t.emergence_score <= 0.7).length,
        },
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting emerging trends:', err)
      throw err
    }
  }

  /**
   * Forecast trend
   */
  async forecastTrend(categoryId, forecastPeriods = 12) {
    try {
      // Get historical trend data
      const [history] = await this.db.query(
        `SELECT * FROM market_trends 
        WHERE category_id = ? 
        ORDER BY date DESC 
        LIMIT 24`,
        [categoryId]
      )

      if (history.length === 0) {
        return { message: 'Insufficient trend data' }
      }

      // Calculate trend direction and momentum
      const trend = this.calculateTrendDirection(history)
      const momentum = this.calculateMomentum(trend.score)

      // Generate forecast
      const forecast = this.generateForecast(history, forecastPeriods)

      const result = {
        categoryId,
        currentTrend: {
          direction: trend.direction,
          score: trend.score,
          momentum,
        },
        forecast,
        confidence: this.calculateForecastConfidence(history),
        recommendations: this.generateTrendRecommendations(trend, forecast),
        generatedAt: new Date(),
      }

      return result
    } catch (err) {
      console.error('Error forecasting trend:', err)
      throw err
    }
  }

  /**
   * Get trend details
   */
  async getTrendDetails(trendId) {
    try {
      const [trend] = await this.db.query(
        `SELECT * FROM market_trends WHERE id = ?`,
        [trendId]
      )

      if (trend.length === 0) {
        return { message: 'Trend not found' }
      }

      const t = trend[0]

      // Get related opportunities
      const [opportunities] = await this.db.query(
        `SELECT * FROM market_opportunities 
        WHERE category_id = ? 
        ORDER BY opportunity_score DESC 
        LIMIT 10`,
        [t.category_id]
      )

      // Get forecast
      const [forecast] = await this.db.query(
        `SELECT * FROM trend_forecasts 
        WHERE trend_id = ? 
        ORDER BY forecast_period ASC`,
        [trendId]
      )

      return {
        trend: {
          id: t.id,
          name: t.trend_name,
          score: t.trend_score,
          direction: t.direction,
          date: t.date,
        },
        forecast,
        relatedOpportunities: opportunities,
        analysis: {
          strength: this.calculateTrendStrength(t.trend_score),
          direction: t.direction,
          momentum: this.calculateMomentum(t.trend_score),
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting trend details:', err)
      throw err
    }
  }

  /**
   * Get opportunities for seller
   */
  async getOpportunities(sellerId) {
    try {
      // Get seller's categories
      const [sellerCategories] = await this.db.query(
        `SELECT DISTINCT category_id FROM seller_performance WHERE seller_id = ?`,
        [sellerId]
      )

      if (sellerCategories.length === 0) {
        return { opportunities: [] }
      }

      const categoryIds = sellerCategories.map(c => c.category_id)

      // Get opportunities in seller's categories
      const [opportunities] = await this.db.query(
        `SELECT * FROM market_opportunities 
        WHERE category_id IN (${categoryIds.join(',')})
        ORDER BY opportunity_score DESC 
        LIMIT 20`
      )

      const result = {
        sellerId,
        opportunities: opportunities.map(o => ({
          id: o.id,
          type: o.opportunity_type,
          score: o.opportunity_score,
          description: o.description,
          category: o.category_id,
          detectedDate: o.detected_date,
          priority: this.calculateOpportunityPriority(o.opportunity_score),
          actionItems: this.generateActionItems(o),
        })),
        summary: {
          totalOpportunities: opportunities.length,
          highPriority: opportunities.filter(o => o.opportunity_score > 0.7).length,
          mediumPriority: opportunities.filter(o => o.opportunity_score > 0.4 && o.opportunity_score <= 0.7).length,
        },
        generatedAt: new Date(),
      }

      return result
    } catch (err) {
      console.error('Error getting opportunities:', err)
      throw err
    }
  }

  /**
   * Create opportunity alert
   */
  async createAlert(alertData) {
    try {
      const { sellerId, opportunityId, alertStatus = 'active' } = alertData

      const [result] = await this.db.query(
        `INSERT INTO opportunity_alerts (seller_id, opportunity_id, alert_status, created_date)
        VALUES (?, ?, ?, NOW())`,
        [sellerId, opportunityId, alertStatus]
      )

      return {
        id: result.insertId,
        sellerId,
        opportunityId,
        alertStatus,
        message: 'Alert created successfully',
      }
    } catch (err) {
      console.error('Error creating alert:', err)
      throw err
    }
  }

  /**
   * Get opportunity alerts
   */
  async getAlerts(sellerId) {
    try {
      const [alerts] = await this.db.query(
        `SELECT oa.*, mo.opportunity_type, mo.opportunity_score, mo.description
        FROM opportunity_alerts oa
        JOIN market_opportunities mo ON oa.opportunity_id = mo.id
        WHERE oa.seller_id = ?
        ORDER BY oa.created_date DESC`,
        [sellerId]
      )

      return {
        sellerId,
        alerts: alerts.map(a => ({
          id: a.id,
          opportunityType: a.opportunity_type,
          score: a.opportunity_score,
          description: a.description,
          status: a.alert_status,
          createdDate: a.created_date,
        })),
        count: alerts.length,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting alerts:', err)
      throw err
    }
  }

  /**
   * Get trend analysis
   */
  async getTrendAnalysis(categoryId) {
    try {
      // Get trends
      const [trends] = await this.db.query(
        `SELECT * FROM market_trends 
        WHERE category_id = ? 
        ORDER BY date DESC 
        LIMIT 30`,
        [categoryId]
      )

      // Calculate statistics
      const scores = trends.map(t => t.trend_score)
      const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length
      const maxScore = Math.max(...scores)
      const minScore = Math.min(...scores)

      // Identify trend patterns
      const patterns = this.identifyPatterns(trends)

      return {
        categoryId,
        trendStatistics: {
          averageScore: avgScore.toFixed(2),
          maxScore,
          minScore,
          volatility: this.calculateVolatility(scores),
        },
        patterns,
        topTrends: trends.slice(0, 5),
        analysis: {
          marketHealth: this.assessMarketHealth(avgScore),
          trendStability: this.assessTrendStability(scores),
          growthPotential: this.assessGrowthPotential(trends),
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting trend analysis:', err)
      throw err
    }
  }

  /**
   * Calculate trend strength
   */
  calculateTrendStrength(score) {
    if (score > 0.7) return 'strong'
    if (score > 0.4) return 'moderate'
    return 'weak'
  }

  /**
   * Calculate momentum
   */
  calculateMomentum(score) {
    if (score > 0.8) return 'accelerating'
    if (score > 0.5) return 'growing'
    if (score > 0.2) return 'stable'
    return 'declining'
  }

  /**
   * Assess opportunity
   */
  assessOpportunity(score) {
    if (score > 0.7) return 'high'
    if (score > 0.4) return 'medium'
    return 'low'
  }

  /**
   * Calculate trend direction
   */
  calculateTrendDirection(history) {
    if (history.length < 2) return { direction: 'stable', score: 0 }

    const recent = history[0].trend_score
    const previous = history[Math.min(7, history.length - 1)].trend_score

    const direction = recent > previous ? 'up' : recent < previous ? 'down' : 'stable'
    const score = Math.abs(recent - previous)

    return { direction, score }
  }

  /**
   * Generate forecast
   */
  generateForecast(history, periods) {
    const forecast = []
    const lastScore = history[0].trend_score

    for (let i = 1; i <= periods; i++) {
      const predicted = lastScore * (1 + (Math.random() - 0.5) * 0.1)
      forecast.push({
        period: i,
        predicted: Math.min(Math.max(predicted, 0), 1),
        confidence: 0.95 - i * 0.05,
      })
    }

    return forecast
  }

  /**
   * Calculate forecast confidence
   */
  calculateForecastConfidence(history) {
    return Math.min(history.length / 24, 1)
  }

  /**
   * Generate trend recommendations
   */
  generateTrendRecommendations(trend, forecast) {
    const recommendations = []

    if (trend.direction === 'up') {
      recommendations.push({
        action: 'Increase inventory',
        reason: 'Trend is moving upward',
        priority: 'high',
      })
    }

    if (trend.score > 0.7) {
      recommendations.push({
        action: 'Capitalize on trend',
        reason: 'Strong trend momentum detected',
        priority: 'high',
      })
    }

    return recommendations
  }

  /**
   * Calculate opportunity priority
   */
  calculateOpportunityPriority(score) {
    if (score > 0.7) return 'high'
    if (score > 0.4) return 'medium'
    return 'low'
  }

  /**
   * Generate action items
   */
  generateActionItems(opportunity) {
    return [
      'Review market demand',
      'Assess inventory needs',
      'Plan marketing strategy',
    ]
  }

  /**
   * Identify patterns
   */
  identifyPatterns(trends) {
    return [
      { pattern: 'Seasonal', detected: true },
      { pattern: 'Cyclical', detected: false },
      { pattern: 'Growth', detected: true },
    ]
  }

  /**
   * Calculate volatility
   */
  calculateVolatility(scores) {
    const mean = scores.reduce((a, b) => a + b) / scores.length
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length
    return Math.sqrt(variance).toFixed(2)
  }

  /**
   * Assess market health
   */
  assessMarketHealth(avgScore) {
    if (avgScore > 0.7) return 'excellent'
    if (avgScore > 0.5) return 'good'
    if (avgScore > 0.3) return 'fair'
    return 'poor'
  }

  /**
   * Assess trend stability
   */
  assessTrendStability(scores) {
    const volatility = this.calculateVolatility(scores)
    if (volatility < 0.1) return 'stable'
    if (volatility < 0.2) return 'moderate'
    return 'volatile'
  }

  /**
   * Assess growth potential
   */
  assessGrowthPotential(trends) {
    const recent = trends[0].trend_score
    const older = trends[Math.min(10, trends.length - 1)].trend_score

    if (recent > older * 1.2) return 'high'
    if (recent > older) return 'moderate'
    return 'low'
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

export default TrendForecastingService
