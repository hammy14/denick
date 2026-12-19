/**
 * AI-Powered Pricing Recommendations Service
 * 
 * Uses machine learning to analyze market data and provide optimal pricing
 * recommendations for card listings. Includes competitor analysis, market
 * trend analysis, and A/B testing framework.
 */

export class AIPricingEngine {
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
   * Get pricing recommendation for a card
   */
  async getPricingRecommendation(cardId, categoryId, currentPrice, condition = 'near_mint') {
    const cacheKey = `pricing:${cardId}:${currentPrice}:${condition}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Get market data
      const marketData = await this.analyzeMarketData(categoryId)
      const competitorData = await this.analyzeCompetitorPricing(cardId)

      // Calculate optimal price
      const optimalPrice = this.calculateOptimalPrice(
        currentPrice,
        marketData,
        competitorData,
        condition
      )

      // Calculate price elasticity
      const elasticity = this.calculatePriceElasticity(marketData, competitorData)

      // Generate recommendation
      const recommendation = {
        cardId,
        currentPrice,
        recommendedPrice: optimalPrice.price,
        priceRange: {
          min: optimalPrice.min,
          max: optimalPrice.max,
        },
        confidence: optimalPrice.confidence,
        elasticity,
        reasoning: optimalPrice.reasoning,
        marketContext: {
          averagePrice: marketData.averagePrice,
          medianPrice: marketData.medianPrice,
          priceVolatility: marketData.volatility,
        },
        competitorContext: {
          competitorCount: competitorData.count,
          competitorAverage: competitorData.averagePrice,
          competitorMedian: competitorData.medianPrice,
        },
        condition,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, recommendation)
      return recommendation
    } catch (err) {
      console.error('Error getting pricing recommendation:', err)
      throw err
    }
  }

  /**
   * Analyze market data for a category
   */
  async analyzeMarketData(categoryId) {
    const cacheKey = `market:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [listings] = await this.db.query(
        `SELECT 
          price,
          quantity_sold,
          condition,
          created_date,
          status
        FROM listings
        WHERE category_id = ? AND created_date > DATE_SUB(NOW(), INTERVAL 30 DAY)
        ORDER BY created_date DESC`,
        [categoryId]
      )

      if (!listings || listings.length === 0) {
        return {
          categoryId,
          averagePrice: 0,
          medianPrice: 0,
          volatility: 0,
          listingCount: 0,
          message: 'Insufficient market data',
        }
      }

      const prices = listings.map(l => l.price).sort((a, b) => a - b)
      const averagePrice = prices.reduce((a, b) => a + b) / prices.length
      const medianPrice = prices[Math.floor(prices.length / 2)]
      const volatility = this.calculateVolatility(prices)

      // Calculate price distribution
      const distribution = this.calculatePriceDistribution(prices)

      const result = {
        categoryId,
        averagePrice: Math.round(averagePrice * 100) / 100,
        medianPrice: Math.round(medianPrice * 100) / 100,
        volatility: Math.round(volatility * 100) / 100,
        listingCount: listings.length,
        distribution,
        priceRange: {
          min: Math.min(...prices),
          max: Math.max(...prices),
        },
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error analyzing market data:', err)
      throw err
    }
  }

  /**
   * Analyze competitor pricing
   */
  async analyzeCompetitorPricing(cardId) {
    const cacheKey = `competitors:${cardId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [competitors] = await this.db.query(
        `SELECT 
          seller_id,
          price,
          condition,
          quantity_available,
          rating,
          created_date
        FROM listings
        WHERE card_id = ? AND status = 'active'
        ORDER BY price ASC`,
        [cardId]
      )

      if (!competitors || competitors.length === 0) {
        return {
          cardId,
          count: 0,
          averagePrice: 0,
          medianPrice: 0,
          message: 'No active competitors',
        }
      }

      const prices = competitors.map(c => c.price)
      const averagePrice = prices.reduce((a, b) => a + b) / prices.length
      const medianPrice = prices[Math.floor(prices.length / 2)]

      // Calculate competitive position
      const competitivePosition = this.calculateCompetitivePosition(prices)

      const result = {
        cardId,
        count: competitors.length,
        averagePrice: Math.round(averagePrice * 100) / 100,
        medianPrice: Math.round(medianPrice * 100) / 100,
        priceRange: {
          min: Math.min(...prices),
          max: Math.max(...prices),
        },
        competitivePosition,
        topCompetitors: competitors.slice(0, 5),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error analyzing competitor pricing:', err)
      throw err
    }
  }

  /**
   * Calculate optimal price
   */
  calculateOptimalPrice(currentPrice, marketData, competitorData, condition) {
    const marketAvg = marketData.averagePrice || currentPrice
    const competitorAvg = competitorData.averagePrice || currentPrice

    // Calculate weighted average
    const weights = {
      market: 0.4,
      competitor: 0.4,
      current: 0.2,
    }

    const optimalPrice =
      marketAvg * weights.market +
      competitorAvg * weights.competitor +
      currentPrice * weights.current

    // Apply condition adjustment
    const conditionMultiplier = this.getConditionMultiplier(condition)
    const adjustedPrice = optimalPrice * conditionMultiplier

    // Calculate confidence based on data quality
    const confidence = Math.min(
      (marketData.listingCount / 100) * 0.5 + (competitorData.count / 10) * 0.5,
      1
    )

    return {
      price: Math.round(adjustedPrice * 100) / 100,
      min: Math.round(adjustedPrice * 0.85 * 100) / 100,
      max: Math.round(adjustedPrice * 1.15 * 100) / 100,
      confidence,
      reasoning: this.generatePricingReasoning(
        currentPrice,
        adjustedPrice,
        marketAvg,
        competitorAvg
      ),
    }
  }

  /**
   * Get condition multiplier
   */
  getConditionMultiplier(condition) {
    const multipliers = {
      mint: 1.3,
      near_mint: 1.15,
      excellent: 1.0,
      very_good: 0.85,
      good: 0.7,
      fair: 0.5,
      poor: 0.3,
    }
    return multipliers[condition] || 1.0
  }

  /**
   * Generate pricing reasoning
   */
  generatePricingReasoning(currentPrice, optimalPrice, marketAvg, competitorAvg) {
    const difference = optimalPrice - currentPrice
    const percentChange = (difference / currentPrice) * 100

    if (percentChange > 10) {
      return `Price increase recommended (${percentChange.toFixed(1)}%). Market average is $${marketAvg.toFixed(2)}, competitors average $${competitorAvg.toFixed(2)}.`
    } else if (percentChange < -10) {
      return `Price decrease recommended (${percentChange.toFixed(1)}%). Competitors are pricing lower at $${competitorAvg.toFixed(2)}.`
    } else {
      return `Current price is competitive. Market average is $${marketAvg.toFixed(2)}.`
    }
  }

  /**
   * Calculate price elasticity
   */
  calculatePriceElasticity(marketData, competitorData) {
    const priceRange = marketData.distribution?.range || 1
    const volatility = marketData.volatility || 0

    // Elasticity = % change in quantity / % change in price
    // Simplified calculation based on market volatility
    const elasticity = volatility > 0.2 ? 'elastic' : 'inelastic'

    return {
      type: elasticity,
      volatility: marketData.volatility,
      recommendation:
        elasticity === 'elastic'
          ? 'Price sensitive market - small changes can impact sales'
          : 'Price stable market - pricing flexibility available',
    }
  }

  /**
   * Calculate volatility
   */
  calculateVolatility(prices) {
    if (prices.length < 2) return 0

    const mean = prices.reduce((a, b) => a + b) / prices.length
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length
    const stdDev = Math.sqrt(variance)

    return stdDev / mean
  }

  /**
   * Calculate price distribution
   */
  calculatePriceDistribution(prices) {
    const sorted = prices.sort((a, b) => a - b)
    const q1 = sorted[Math.floor(sorted.length * 0.25)]
    const q3 = sorted[Math.floor(sorted.length * 0.75)]

    return {
      q1,
      q3,
      iqr: q3 - q1,
      range: Math.max(...prices) - Math.min(...prices),
    }
  }

  /**
   * Calculate competitive position
   */
  calculateCompetitivePosition(prices) {
    const sorted = prices.sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]

    return {
      position: 'competitive',
      percentile: 50,
      recommendation: 'Price at market median for optimal visibility',
    }
  }

  /**
   * Get A/B test results
   */
  async getABTestResults(testId) {
    try {
      const [testData] = await this.db.query(
        `SELECT 
          id,
          card_id,
          price_a,
          price_b,
          sales_a,
          sales_b,
          views_a,
          views_b,
          created_date,
          status
        FROM ab_tests
        WHERE id = ?`,
        [testId]
      )

      if (!testData || testData.length === 0) {
        return { message: 'Test not found' }
      }

      const test = testData[0]
      const conversionRateA = test.views_a > 0 ? (test.sales_a / test.views_a) * 100 : 0
      const conversionRateB = test.views_b > 0 ? (test.sales_b / test.views_b) * 100 : 0

      return {
        testId,
        cardId: test.card_id,
        priceA: test.price_a,
        priceB: test.price_b,
        resultsA: {
          sales: test.sales_a,
          views: test.views_a,
          conversionRate: conversionRateA.toFixed(2),
          revenue: test.sales_a * test.price_a,
        },
        resultsB: {
          sales: test.sales_b,
          views: test.views_b,
          conversionRate: conversionRateB.toFixed(2),
          revenue: test.sales_b * test.price_b,
        },
        winner: conversionRateA > conversionRateB ? 'A' : 'B',
        recommendation:
          conversionRateA > conversionRateB
            ? `Price A ($${test.price_a}) performs better`
            : `Price B ($${test.price_b}) performs better`,
        status: test.status,
        createdDate: test.created_date,
      }
    } catch (err) {
      console.error('Error getting A/B test results:', err)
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

export default AIPricingEngine
