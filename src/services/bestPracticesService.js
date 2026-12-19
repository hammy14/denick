/**
 * Best Practices Service
 * 
 * Analyzes successful sellers and provides recommendations for best practices
 * in listing, pricing, and customer service.
 */

export class BestPracticesService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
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
   * Get recommendations for a seller
   */
  async getRecommendations(sellerId) {
    const cacheKey = `recommendations:${sellerId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Get seller performance
      const [performance] = await this.db.query(
        `SELECT * FROM seller_performance WHERE seller_id = ? ORDER BY date DESC LIMIT 1`,
        [sellerId]
      )

      // Get applicable practices
      const [practices] = await this.db.query(
        `SELECT pr.*, bp.practice_name, bp.description, bp.impact_score
        FROM practice_recommendations pr
        JOIN best_practices bp ON pr.practice_id = bp.id
        WHERE pr.seller_id = ?
        ORDER BY pr.recommendation_score DESC`,
        [sellerId]
      )

      // Get adoption status
      const [adoption] = await this.db.query(
        `SELECT * FROM practice_adoption WHERE seller_id = ?`,
        [sellerId]
      )

      const result = {
        sellerId,
        sellerPerformance: performance[0] || {},
        recommendations: practices,
        adoptionStatus: adoption,
        summary: {
          totalRecommendations: practices.length,
          adoptedPractices: adoption.filter(a => a.status === 'adopted').length,
          pendingPractices: adoption.filter(a => a.status === 'pending').length,
        },
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting recommendations:', err)
      throw err
    }
  }

  /**
   * Get listing best practices for category
   */
  async getListingPractices(categoryId) {
    const cacheKey = `listing-practices:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [practices] = await this.db.query(
        `SELECT * FROM best_practices 
        WHERE category = 'listing' 
        ORDER BY impact_score DESC`
      )

      // Get top sellers in category
      const [topSellers] = await this.db.query(
        `SELECT DISTINCT seller_id FROM seller_performance 
        WHERE category_id = ? 
        ORDER BY value DESC 
        LIMIT 10`,
        [categoryId]
      )

      const result = {
        categoryId,
        practices: practices.map(p => ({
          id: p.id,
          name: p.practice_name,
          description: p.description,
          impact: p.impact_score,
          impactLevel: p.impact_score > 0.7 ? 'high' : p.impact_score > 0.4 ? 'medium' : 'low',
        })),
        topSellersCount: topSellers.length,
        recommendations: this.generateListingRecommendations(practices),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting listing practices:', err)
      throw err
    }
  }

  /**
   * Get pricing best practices for category
   */
  async getPricingPractices(categoryId) {
    const cacheKey = `pricing-practices:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [practices] = await this.db.query(
        `SELECT * FROM best_practices 
        WHERE category = 'pricing' 
        ORDER BY impact_score DESC`
      )

      // Get pricing data from top sellers
      const [pricingData] = await this.db.query(
        `SELECT 
          AVG(value) as avg_price,
          MIN(value) as min_price,
          MAX(value) as max_price,
          STDDEV(value) as price_stddev
        FROM seller_performance
        WHERE category_id = ? AND metric_type = 'avg_price'`,
        [categoryId]
      )

      const result = {
        categoryId,
        practices: practices.map(p => ({
          id: p.id,
          name: p.practice_name,
          description: p.description,
          impact: p.impact_score,
        })),
        marketPricing: pricingData[0] || {},
        recommendations: this.generatePricingRecommendations(practices, pricingData[0]),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting pricing practices:', err)
      throw err
    }
  }

  /**
   * Get customer service best practices
   */
  async getCustomerServicePractices() {
    const cacheKey = 'customer-service-practices'
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [practices] = await this.db.query(
        `SELECT * FROM best_practices 
        WHERE category = 'customer_service' 
        ORDER BY impact_score DESC`
      )

      const result = {
        practices: practices.map(p => ({
          id: p.id,
          name: p.practice_name,
          description: p.description,
          impact: p.impact_score,
          recommendations: this.getServiceRecommendations(p),
        })),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting customer service practices:', err)
      throw err
    }
  }

  /**
   * Get top sellers in category
   */
  async getTopSellers(categoryId, limit = 10) {
    try {
      const [sellers] = await this.db.query(
        `SELECT DISTINCT sp.seller_id, 
          MAX(sp.value) as performance_score
        FROM seller_performance sp
        WHERE sp.category_id = ?
        GROUP BY sp.seller_id
        ORDER BY performance_score DESC
        LIMIT ?`,
        [categoryId, limit]
      )

      // Get practices adopted by top sellers
      const topSellerIds = sellers.map(s => s.seller_id)
      const [practices] = await this.db.query(
        `SELECT practice_id, COUNT(*) as adoption_count
        FROM practice_adoption
        WHERE seller_id IN (${topSellerIds.join(',')})
        AND status = 'adopted'
        GROUP BY practice_id
        ORDER BY adoption_count DESC`
      )

      return {
        categoryId,
        topSellers: sellers,
        commonPractices: practices,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting top sellers:', err)
      throw err
    }
  }

  /**
   * Analyze seller performance
   */
  async analyzeSeller(sellerId) {
    try {
      // Get seller metrics
      const [metrics] = await this.db.query(
        `SELECT * FROM seller_performance WHERE seller_id = ? ORDER BY date DESC LIMIT 10`,
        [sellerId]
      )

      // Get adopted practices
      const [adopted] = await this.db.query(
        `SELECT bp.*, pa.adopted_date
        FROM practice_adoption pa
        JOIN best_practices bp ON pa.practice_id = bp.id
        WHERE pa.seller_id = ? AND pa.status = 'adopted'`,
        [sellerId]
      )

      // Get effectiveness
      const [effectiveness] = await this.db.query(
        `SELECT * FROM practice_effectiveness WHERE seller_id = ? ORDER BY date DESC`,
        [sellerId]
      )

      const result = {
        sellerId,
        metrics,
        adoptedPractices: adopted,
        effectiveness,
        analysis: {
          performanceTrend: this.calculateTrend(metrics),
          practiceImpact: this.calculatePracticeImpact(effectiveness),
          recommendations: this.generateSellerRecommendations(metrics, adopted),
        },
        generatedAt: new Date(),
      }

      return result
    } catch (err) {
      console.error('Error analyzing seller:', err)
      throw err
    }
  }

  /**
   * Get adoption status
   */
  async getAdoptionStatus(sellerId) {
    try {
      const [adoption] = await this.db.query(
        `SELECT pa.*, bp.practice_name, bp.impact_score
        FROM practice_adoption pa
        JOIN best_practices bp ON pa.practice_id = bp.id
        WHERE pa.seller_id = ?
        ORDER BY pa.adopted_date DESC`,
        [sellerId]
      )

      const adopted = adoption.filter(a => a.status === 'adopted').length
      const pending = adoption.filter(a => a.status === 'pending').length
      const rejected = adoption.filter(a => a.status === 'rejected').length

      return {
        sellerId,
        adoptionSummary: {
          adopted,
          pending,
          rejected,
          total: adoption.length,
        },
        adoptionDetails: adoption,
        adoptionRate: adoption.length > 0 ? (adopted / adoption.length * 100).toFixed(1) : 0,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting adoption status:', err)
      throw err
    }
  }

  /**
   * Get effectiveness report
   */
  async getEffectivenessReport(sellerId = null) {
    try {
      let query = `SELECT 
        practice_id,
        AVG(effectiveness_score) as avg_effectiveness,
        COUNT(*) as measurement_count,
        MAX(date) as last_measured
      FROM practice_effectiveness`

      const params = []
      if (sellerId) {
        query += ` WHERE seller_id = ?`
        params.push(sellerId)
      }

      query += ` GROUP BY practice_id ORDER BY avg_effectiveness DESC`

      const [effectiveness] = await this.db.query(query, params)

      return {
        sellerId: sellerId || 'all',
        effectiveness,
        summary: {
          highEffectiveness: effectiveness.filter(e => e.avg_effectiveness > 0.7).length,
          mediumEffectiveness: effectiveness.filter(e => e.avg_effectiveness > 0.4 && e.avg_effectiveness <= 0.7).length,
          lowEffectiveness: effectiveness.filter(e => e.avg_effectiveness <= 0.4).length,
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting effectiveness report:', err)
      throw err
    }
  }

  /**
   * Calculate trend
   */
  calculateTrend(metrics) {
    if (metrics.length < 2) return 'stable'

    const recent = metrics[0]?.value || 0
    const previous = metrics[1]?.value || 0

    if (recent > previous * 1.1) return 'improving'
    if (recent < previous * 0.9) return 'declining'
    return 'stable'
  }

  /**
   * Calculate practice impact
   */
  calculatePracticeImpact(effectiveness) {
    if (effectiveness.length === 0) return 0

    const avgScore = effectiveness.reduce((sum, e) => sum + e.effectiveness_score, 0) / effectiveness.length
    return avgScore.toFixed(2)
  }

  /**
   * Generate listing recommendations
   */
  generateListingRecommendations(practices) {
    return practices.slice(0, 5).map(p => ({
      practice: p.practice_name,
      reason: p.description,
      priority: p.impact_score > 0.7 ? 'high' : 'medium',
    }))
  }

  /**
   * Generate pricing recommendations
   */
  generatePricingRecommendations(practices, pricingData) {
    const recommendations = []

    if (pricingData?.avg_price) {
      recommendations.push({
        practice: 'Market-aligned pricing',
        reason: `Price near market average of $${pricingData.avg_price.toFixed(2)}`,
        priority: 'high',
      })
    }

    return recommendations.concat(
      practices.slice(0, 3).map(p => ({
        practice: p.practice_name,
        reason: p.description,
        priority: p.impact_score > 0.7 ? 'high' : 'medium',
      }))
    )
  }

  /**
   * Get service recommendations
   */
  getServiceRecommendations(practice) {
    return [
      'Respond to inquiries within 24 hours',
      'Maintain clear communication',
      'Handle issues professionally',
    ]
  }

  /**
   * Generate seller recommendations
   */
  generateSellerRecommendations(metrics, adopted) {
    const recommendations = []

    if (metrics.length > 0 && metrics[0].value < 3.5) {
      recommendations.push({
        area: 'Customer Service',
        recommendation: 'Focus on improving customer satisfaction',
        priority: 'high',
      })
    }

    if (adopted.length < 5) {
      recommendations.push({
        area: 'Best Practices',
        recommendation: 'Adopt more proven best practices',
        priority: 'medium',
      })
    }

    return recommendations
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

export default BestPracticesService
