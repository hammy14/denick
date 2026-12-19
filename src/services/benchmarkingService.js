/**
 * Benchmarking Service
 * 
 * Provides market benchmarking tools to compare store performance against
 * market averages and competitor metrics.
 */

export class BenchmarkingService {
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
   * Analyze store performance
   */
  async analyzeStore(storeId) {
    try {
      // Get store metrics
      const [metrics] = await this.db.query(
        `SELECT * FROM store_metrics WHERE store_id = ? ORDER BY date DESC LIMIT 10`,
        [storeId]
      )

      if (metrics.length === 0) {
        return { message: 'No metrics found for store' }
      }

      // Get market benchmarks
      const categoryId = metrics[0].category_id
      const [benchmarks] = await this.db.query(
        `SELECT * FROM market_benchmarks WHERE category_id = ? ORDER BY date DESC LIMIT 1`,
        [categoryId]
      )

      // Calculate comparison
      const comparison = this.compareMetrics(metrics[0], benchmarks[0])

      // Get percentile rankings
      const [rankings] = await this.db.query(
        `SELECT * FROM percentile_rankings WHERE store_id = ?`,
        [storeId]
      )

      const result = {
        storeId,
        storeMetrics: metrics[0],
        marketBenchmark: benchmarks[0] || {},
        comparison,
        percentileRankings: rankings,
        analysis: {
          performanceLevel: this.calculatePerformanceLevel(comparison),
          strengths: this.identifyStrengths(comparison),
          weaknesses: this.identifyWeaknesses(comparison),
        },
        generatedAt: new Date(),
      }

      return result
    } catch (err) {
      console.error('Error analyzing store:', err)
      throw err
    }
  }

  /**
   * Get market averages
   */
  async getMarketAverages(categoryId) {
    const cacheKey = `market-averages:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [benchmarks] = await this.db.query(
        `SELECT * FROM market_benchmarks WHERE category_id = ? ORDER BY date DESC LIMIT 1`,
        [categoryId]
      )

      if (benchmarks.length === 0) {
        return { message: 'No benchmarks available' }
      }

      const benchmark = benchmarks[0]

      const result = {
        categoryId,
        averages: {
          avgValue: benchmark.average_value,
          p25: benchmark.percentile_25,
          p50: benchmark.percentile_50,
          p75: benchmark.percentile_75,
        },
        distribution: {
          bottom25: `Below $${benchmark.percentile_25}`,
          middle50: `$${benchmark.percentile_25} - $${benchmark.percentile_75}`,
          top25: `Above $${benchmark.percentile_75}`,
        },
        date: benchmark.date,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting market averages:', err)
      throw err
    }
  }

  /**
   * Get percentile rank
   */
  async getPercentileRank(storeId, metric) {
    try {
      const [ranking] = await this.db.query(
        `SELECT * FROM percentile_rankings 
        WHERE store_id = ? AND metric_type = ?
        ORDER BY date DESC LIMIT 1`,
        [storeId, metric]
      )

      if (ranking.length === 0) {
        return { message: 'No ranking data available' }
      }

      const rank = ranking[0]

      return {
        storeId,
        metric,
        percentileRank: rank.percentile_rank,
        interpretation: this.interpretPercentile(rank.percentile_rank),
        date: rank.date,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting percentile rank:', err)
      throw err
    }
  }

  /**
   * Get gap analysis
   */
  async getGapAnalysis(storeId) {
    try {
      const [gaps] = await this.db.query(
        `SELECT * FROM gap_analysis WHERE store_id = ? ORDER BY date DESC`,
        [storeId]
      )

      const analysis = gaps.map(gap => ({
        metric: gap.metric_type,
        current: gap.current_value,
        benchmark: gap.benchmark_value,
        gap: gap.gap,
        gapPercentage: ((gap.gap / gap.benchmark_value) * 100).toFixed(1),
        recommendation: gap.recommendation,
        priority: Math.abs(gap.gap) > gap.benchmark_value * 0.2 ? 'high' : 'medium',
      }))

      return {
        storeId,
        gaps: analysis,
        summary: {
          totalGaps: gaps.length,
          highPriority: analysis.filter(a => a.priority === 'high').length,
          mediumPriority: analysis.filter(a => a.priority === 'medium').length,
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting gap analysis:', err)
      throw err
    }
  }

  /**
   * Get improvement recommendations
   */
  async getImprovementRecommendations(storeId) {
    try {
      const [gaps] = await this.db.query(
        `SELECT * FROM gap_analysis WHERE store_id = ? ORDER BY gap DESC`,
        [storeId]
      )

      const recommendations = gaps
        .filter(gap => Math.abs(gap.gap) > 0)
        .map(gap => ({
          metric: gap.metric_type,
          currentValue: gap.current_value,
          targetValue: gap.benchmark_value,
          improvementNeeded: gap.gap,
          recommendation: gap.recommendation,
          estimatedImpact: this.estimateImpact(gap),
          priority: Math.abs(gap.gap) > gap.benchmark_value * 0.2 ? 'high' : 'medium',
        }))
        .sort((a, b) => b.priority === 'high' ? -1 : 1)

      return {
        storeId,
        recommendations: recommendations.slice(0, 10),
        summary: {
          totalRecommendations: recommendations.length,
          highPriority: recommendations.filter(r => r.priority === 'high').length,
          estimatedTotalImpact: recommendations.reduce((sum, r) => sum + r.estimatedImpact, 0).toFixed(2),
        },
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting improvement recommendations:', err)
      throw err
    }
  }

  /**
   * Get peer comparison
   */
  async getPeerComparison(storeId) {
    try {
      // Get store metrics
      const [storeMetrics] = await this.db.query(
        `SELECT * FROM store_metrics WHERE store_id = ? ORDER BY date DESC LIMIT 1`,
        [storeId]
      )

      if (storeMetrics.length === 0) {
        return { message: 'Store metrics not found' }
      }

      const store = storeMetrics[0]

      // Get similar stores
      const [peers] = await this.db.query(
        `SELECT sm.store_id, AVG(sm.value) as avg_value
        FROM store_metrics sm
        WHERE sm.metric_type = ? AND sm.store_id != ?
        GROUP BY sm.store_id
        ORDER BY ABS(AVG(sm.value) - ?) ASC
        LIMIT 10`,
        [store.metric_type, storeId, store.value]
      )

      const comparison = peers.map((peer, index) => ({
        rank: index + 1,
        storeId: peer.store_id,
        value: peer.avg_value,
        difference: (peer.avg_value - store.value).toFixed(2),
        performanceVs: peer.avg_value > store.value ? 'better' : 'worse',
      }))

      return {
        storeId,
        yourStore: {
          storeId,
          value: store.value,
        },
        peerComparison: comparison,
        yourRank: comparison.findIndex(p => p.value >= store.value) + 1,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting peer comparison:', err)
      throw err
    }
  }

  /**
   * Generate report
   */
  async generateReport(storeId) {
    try {
      // Get all analysis
      const analysis = await this.analyzeStore(storeId)
      const gaps = await this.getGapAnalysis(storeId)
      const recommendations = await this.getImprovementRecommendations(storeId)
      const peers = await this.getPeerComparison(storeId)

      const [result] = await this.db.query(
        `INSERT INTO benchmark_comparisons (store_id, comparison_result, date)
        VALUES (?, ?, NOW())`,
        [storeId, JSON.stringify({ analysis, gaps, recommendations, peers })]
      )

      return {
        reportId: result.insertId,
        storeId,
        analysis,
        gaps,
        recommendations,
        peers,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error generating report:', err)
      throw err
    }
  }

  /**
   * Get report
   */
  async getReport(reportId) {
    try {
      const [report] = await this.db.query(
        `SELECT * FROM benchmark_comparisons WHERE id = ?`,
        [reportId]
      )

      if (report.length === 0) {
        return { message: 'Report not found' }
      }

      return {
        reportId,
        ...JSON.parse(report[0].comparison_result),
        date: report[0].date,
      }
    } catch (err) {
      console.error('Error getting report:', err)
      throw err
    }
  }

  /**
   * Compare metrics
   */
  compareMetrics(storeMetric, benchmark) {
    if (!benchmark) return {}

    return {
      storeValue: storeMetric.value,
      benchmarkValue: benchmark.average_value,
      difference: (storeMetric.value - benchmark.average_value).toFixed(2),
      percentageDifference: ((storeMetric.value - benchmark.average_value) / benchmark.average_value * 100).toFixed(1),
      performance: storeMetric.value > benchmark.average_value ? 'above_average' : 'below_average',
    }
  }

  /**
   * Calculate performance level
   */
  calculatePerformanceLevel(comparison) {
    if (!comparison.percentageDifference) return 'unknown'

    const diff = parseFloat(comparison.percentageDifference)
    if (diff > 20) return 'excellent'
    if (diff > 10) return 'good'
    if (diff > -10) return 'average'
    if (diff > -20) return 'below_average'
    return 'poor'
  }

  /**
   * Identify strengths
   */
  identifyStrengths(comparison) {
    if (!comparison.performance) return []

    if (comparison.performance === 'above_average') {
      return [
        'Performance above market average',
        'Competitive advantage in this metric',
      ]
    }
    return []
  }

  /**
   * Identify weaknesses
   */
  identifyWeaknesses(comparison) {
    if (!comparison.performance) return []

    if (comparison.performance === 'below_average') {
      return [
        'Performance below market average',
        'Opportunity for improvement',
      ]
    }
    return []
  }

  /**
   * Interpret percentile
   */
  interpretPercentile(percentile) {
    if (percentile >= 75) return 'Top performer'
    if (percentile >= 50) return 'Above average'
    if (percentile >= 25) return 'Average'
    return 'Below average'
  }

  /**
   * Estimate impact
   */
  estimateImpact(gap) {
    return Math.abs(gap.gap) * 0.5 // Simplified impact calculation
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

export default BenchmarkingService
