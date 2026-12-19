/**
 * Competitive Intelligence Service
 * 
 * Tracks competitor activity, pricing strategies, and market positioning.
 * Provides real-time alerts and competitive analysis for sellers.
 */

export class CompetitiveIntelligenceService {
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
   * Get all competitors
   */
  async getCompetitors(categoryId = null, limit = 50) {
    const cacheKey = `competitors:${categoryId}:${limit}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      let query = `SELECT 
        id, name, category_id, market_share, rating, 
        total_listings, avg_price, response_time, created_at
      FROM competitors`

      const params = []
      if (categoryId) {
        query += ` WHERE category_id = ?`
        params.push(categoryId)
      }

      query += ` ORDER BY market_share DESC LIMIT ?`
      params.push(limit)

      const [competitors] = await this.db.query(query, params)

      const result = {
        competitors,
        count: competitors.length,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting competitors:', err)
      throw err
    }
  }

  /**
   * Get competitor details
   */
  async getCompetitorDetails(competitorId) {
    const cacheKey = `competitor:${competitorId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [competitor] = await this.db.query(
        `SELECT * FROM competitors WHERE id = ?`,
        [competitorId]
      )

      if (!competitor || competitor.length === 0) {
        return { message: 'Competitor not found' }
      }

      const comp = competitor[0]

      // Get recent activity
      const [activity] = await this.db.query(
        `SELECT * FROM competitor_activity 
        WHERE competitor_id = ? 
        ORDER BY activity_date DESC 
        LIMIT 10`,
        [competitorId]
      )

      // Get pricing history
      const [pricing] = await this.db.query(
        `SELECT * FROM competitor_pricing 
        WHERE competitor_id = ? 
        ORDER BY date DESC 
        LIMIT 20`,
        [competitorId]
      )

      // Get strategies
      const [strategies] = await this.db.query(
        `SELECT * FROM competitor_strategies 
        WHERE competitor_id = ?`,
        [competitorId]
      )

      const result = {
        competitor: comp,
        recentActivity: activity,
        pricingHistory: pricing,
        strategies,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting competitor details:', err)
      throw err
    }
  }

  /**
   * Track a new competitor
   */
  async trackCompetitor(competitorData) {
    try {
      const { name, categoryId, marketShare, rating } = competitorData

      const [result] = await this.db.query(
        `INSERT INTO competitors (name, category_id, market_share, rating, created_at)
        VALUES (?, ?, ?, ?, NOW())`,
        [name, categoryId, marketShare || 0, rating || 0]
      )

      return {
        id: result.insertId,
        name,
        categoryId,
        marketShare,
        rating,
        message: 'Competitor tracked successfully',
      }
    } catch (err) {
      console.error('Error tracking competitor:', err)
      throw err
    }
  }

  /**
   * Get competitor activity
   */
  async getCompetitorActivity(competitorId, days = 30) {
    try {
      const [activity] = await this.db.query(
        `SELECT 
          activity_type,
          COUNT(*) as count,
          MAX(activity_date) as last_activity
        FROM competitor_activity
        WHERE competitor_id = ? 
        AND activity_date > DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY activity_type
        ORDER BY count DESC`,
        [competitorId, days]
      )

      // Get timeline
      const [timeline] = await this.db.query(
        `SELECT 
          DATE(activity_date) as date,
          COUNT(*) as activity_count
        FROM competitor_activity
        WHERE competitor_id = ? 
        AND activity_date > DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(activity_date)
        ORDER BY date DESC`,
        [competitorId, days]
      )

      return {
        competitorId,
        activitySummary: activity,
        timeline,
        timeRange: `${days} days`,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting competitor activity:', err)
      throw err
    }
  }

  /**
   * Get pricing comparison
   */
  async getPricingComparison(categoryId) {
    const cacheKey = `pricing-comparison:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [competitors] = await this.db.query(
        `SELECT DISTINCT c.id, c.name, c.market_share
        FROM competitors c
        WHERE c.category_id = ?
        ORDER BY c.market_share DESC
        LIMIT 10`,
        [categoryId]
      )

      const pricingData = []

      for (const comp of competitors) {
        const [prices] = await this.db.query(
          `SELECT 
            AVG(price) as avg_price,
            MIN(price) as min_price,
            MAX(price) as max_price,
            COUNT(*) as listing_count
          FROM competitor_pricing
          WHERE competitor_id = ?
          AND date > DATE_SUB(NOW(), INTERVAL 7 DAY)`,
          [comp.id]
        )

        pricingData.push({
          competitorId: comp.id,
          competitorName: comp.name,
          marketShare: comp.market_share,
          pricing: prices[0] || {},
        })
      }

      const result = {
        categoryId,
        competitors: pricingData,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting pricing comparison:', err)
      throw err
    }
  }

  /**
   * Get market positioning
   */
  async getMarketPositioning(categoryId) {
    const cacheKey = `market-positioning:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [competitors] = await this.db.query(
        `SELECT 
          id,
          name,
          market_share,
          rating,
          total_listings,
          avg_price,
          response_time
        FROM competitors
        WHERE category_id = ?
        ORDER BY market_share DESC`,
        [categoryId]
      )

      // Calculate positioning metrics
      const positioning = competitors.map((comp, index) => ({
        rank: index + 1,
        competitorId: comp.id,
        name: comp.name,
        marketShare: comp.market_share,
        rating: comp.rating,
        totalListings: comp.total_listings,
        avgPrice: comp.avg_price,
        responseTime: comp.response_time,
        positioning: this.calculatePositioning(comp, competitors),
      }))

      const result = {
        categoryId,
        positioning,
        totalCompetitors: competitors.length,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting market positioning:', err)
      throw err
    }
  }

  /**
   * Calculate positioning metrics
   */
  calculatePositioning(competitor, allCompetitors) {
    const avgMarketShare = allCompetitors.reduce((sum, c) => sum + c.market_share, 0) / allCompetitors.length
    const avgRating = allCompetitors.reduce((sum, c) => sum + c.rating, 0) / allCompetitors.length

    return {
      marketShareVsAvg: ((competitor.market_share - avgMarketShare) / avgMarketShare * 100).toFixed(1),
      ratingVsAvg: ((competitor.rating - avgRating) / avgRating * 100).toFixed(1),
      strength: competitor.market_share > avgMarketShare ? 'strong' : 'weak',
      reputation: competitor.rating > avgRating ? 'excellent' : 'average',
    }
  }

  /**
   * Create competitor alert
   */
  async createAlert(alertData) {
    try {
      const { competitorId, alertType, threshold, enabled = true } = alertData

      const [result] = await this.db.query(
        `INSERT INTO competitor_alerts (competitor_id, alert_type, threshold, enabled, created_at)
        VALUES (?, ?, ?, ?, NOW())`,
        [competitorId, alertType, threshold, enabled]
      )

      return {
        id: result.insertId,
        competitorId,
        alertType,
        threshold,
        enabled,
        message: 'Alert created successfully',
      }
    } catch (err) {
      console.error('Error creating alert:', err)
      throw err
    }
  }

  /**
   * Get competitor alerts
   */
  async getAlerts(competitorId = null) {
    try {
      let query = `SELECT * FROM competitor_alerts`
      const params = []

      if (competitorId) {
        query += ` WHERE competitor_id = ?`
        params.push(competitorId)
      }

      query += ` ORDER BY created_at DESC`

      const [alerts] = await this.db.query(query, params)

      return {
        alerts,
        count: alerts.length,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting alerts:', err)
      throw err
    }
  }

  /**
   * Log competitor activity
   */
  async logActivity(competitorId, activityType, details = {}) {
    try {
      await this.db.query(
        `INSERT INTO competitor_activity (competitor_id, activity_type, details, activity_date)
        VALUES (?, ?, ?, NOW())`,
        [competitorId, activityType, JSON.stringify(details)]
      )

      return { success: true, message: 'Activity logged' }
    } catch (err) {
      console.error('Error logging activity:', err)
      throw err
    }
  }

  /**
   * Record competitor pricing
   */
  async recordPricing(competitorId, cardId, price) {
    try {
      await this.db.query(
        `INSERT INTO competitor_pricing (competitor_id, card_id, price, date)
        VALUES (?, ?, ?, NOW())`,
        [competitorId, cardId, price]
      )

      return { success: true, message: 'Pricing recorded' }
    } catch (err) {
      console.error('Error recording pricing:', err)
      throw err
    }
  }

  /**
   * Analyze competitor strategies
   */
  async analyzeStrategies(competitorId) {
    try {
      const [strategies] = await this.db.query(
        `SELECT * FROM competitor_strategies WHERE competitor_id = ?`,
        [competitorId]
      )

      // Calculate strategy effectiveness
      const analysis = strategies.map(strategy => ({
        strategyType: strategy.strategy_type,
        description: strategy.description,
        effectivenessScore: strategy.effectiveness_score,
        effectiveness: strategy.effectiveness_score > 0.7 ? 'high' : strategy.effectiveness_score > 0.4 ? 'medium' : 'low',
      }))

      return {
        competitorId,
        strategies: analysis,
        topStrategies: analysis.sort((a, b) => b.effectivenessScore - a.effectivenessScore).slice(0, 3),
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error analyzing strategies:', err)
      throw err
    }
  }

  /**
   * Get competitive insights
   */
  async getCompetitiveInsights(categoryId) {
    try {
      const [competitors] = await this.db.query(
        `SELECT 
          COUNT(*) as total_competitors,
          AVG(market_share) as avg_market_share,
          AVG(rating) as avg_rating,
          MAX(market_share) as max_market_share,
          MIN(market_share) as min_market_share
        FROM competitors
        WHERE category_id = ?`,
        [categoryId]
      )

      const stats = competitors[0] || {}

      // Get top competitors
      const [topCompetitors] = await this.db.query(
        `SELECT id, name, market_share, rating
        FROM competitors
        WHERE category_id = ?
        ORDER BY market_share DESC
        LIMIT 5`,
        [categoryId]
      )

      return {
        categoryId,
        marketStats: {
          totalCompetitors: stats.total_competitors,
          avgMarketShare: (stats.avg_market_share || 0).toFixed(2),
          avgRating: (stats.avg_rating || 0).toFixed(2),
          marketShareRange: {
            min: (stats.min_market_share || 0).toFixed(2),
            max: (stats.max_market_share || 0).toFixed(2),
          },
        },
        topCompetitors,
        insights: {
          marketConcentration: stats.total_competitors > 10 ? 'fragmented' : 'concentrated',
          competitiveIntensity: stats.avg_market_share < 5 ? 'high' : 'moderate',
          qualityLevel: stats.avg_rating > 4 ? 'high' : 'moderate',
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting competitive insights:', err)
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

export default CompetitiveIntelligenceService
