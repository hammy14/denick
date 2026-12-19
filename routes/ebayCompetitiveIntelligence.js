/**
 * eBay Competitive Intelligence & Market Analysis Routes
 * 
 * Integrates all Phase 7 services:
 * - Task 900: Competitive Intelligence Dashboard
 * - Task 901: Best Practices Recommendations
 * - Task 902: Market Benchmarking Tools
 * - Task 903: Trend Forecasting & Opportunity Alerts
 */

import { Router } from 'express'
import { requireAuth, sendError } from './_helpers.js'
import { CompetitiveIntelligenceService } from '../src/services/competitiveIntelligenceService.js'
import { BestPracticesService } from '../src/services/bestPracticesService.js'
import { BenchmarkingService } from '../src/services/benchmarkingService.js'
import { TrendForecastingService } from '../src/services/trendForecastingService.js'

export default function ebayCompetitiveIntelligenceRoutes(pools) {
  const r = Router()
  const db = pools['tex7275_ProjectTracker']

  // Initialize services
  const competitiveIntel = new CompetitiveIntelligenceService(db)
  const bestPractices = new BestPracticesService(db)
  const benchmarking = new BenchmarkingService(db)
  const trendForecasting = new TrendForecastingService(db)

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 900: Competitive Intelligence Dashboard
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Get all competitors
   * GET /api/ebay-ai/competitive-intelligence/competitors
   */
  r.get('/ebay-ai/competitive-intelligence/competitors', requireAuth, async (req, res) => {
    try {
      const { categoryId, limit = 50 } = req.query

      const result = await competitiveIntel.getCompetitors(categoryId, parseInt(limit))

      res.json(result)
    } catch (err) {
      console.error('Error getting competitors:', err)
      sendError(res, 500, 'Failed to get competitors')
    }
  })

  /**
   * Get competitor details
   * GET /api/ebay-ai/competitive-intelligence/competitor/:competitorId
   */
  r.get('/ebay-ai/competitive-intelligence/competitor/:competitorId', requireAuth, async (req, res) => {
    try {
      const { competitorId } = req.params

      const result = await competitiveIntel.getCompetitorDetails(competitorId)

      res.json(result)
    } catch (err) {
      console.error('Error getting competitor details:', err)
      sendError(res, 500, 'Failed to get competitor details')
    }
  })

  /**
   * Track a new competitor
   * POST /api/ebay-ai/competitive-intelligence/track-competitor
   */
  r.post('/ebay-ai/competitive-intelligence/track-competitor', requireAuth, async (req, res) => {
    try {
      const { name, categoryId, marketShare, rating } = req.body

      if (!name || !categoryId) {
        return sendError(res, 400, 'Missing required fields: name, categoryId')
      }

      const result = await competitiveIntel.trackCompetitor({
        name,
        categoryId,
        marketShare,
        rating,
      })

      res.json(result)
    } catch (err) {
      console.error('Error tracking competitor:', err)
      sendError(res, 500, 'Failed to track competitor')
    }
  })

  /**
   * Get competitor activity
   * GET /api/ebay-ai/competitive-intelligence/activity/:competitorId
   */
  r.get('/ebay-ai/competitive-intelligence/activity/:competitorId', requireAuth, async (req, res) => {
    try {
      const { competitorId } = req.params
      const { days = 30 } = req.query

      const result = await competitiveIntel.getCompetitorActivity(competitorId, parseInt(days))

      res.json(result)
    } catch (err) {
      console.error('Error getting competitor activity:', err)
      sendError(res, 500, 'Failed to get competitor activity')
    }
  })

  /**
   * Get pricing comparison
   * GET /api/ebay-ai/competitive-intelligence/pricing-comparison/:categoryId
   */
  r.get('/ebay-ai/competitive-intelligence/pricing-comparison/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await competitiveIntel.getPricingComparison(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting pricing comparison:', err)
      sendError(res, 500, 'Failed to get pricing comparison')
    }
  })

  /**
   * Get market positioning
   * GET /api/ebay-ai/competitive-intelligence/market-positioning/:categoryId
   */
  r.get('/ebay-ai/competitive-intelligence/market-positioning/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await competitiveIntel.getMarketPositioning(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting market positioning:', err)
      sendError(res, 500, 'Failed to get market positioning')
    }
  })

  /**
   * Create competitor alert
   * POST /api/ebay-ai/competitive-intelligence/alerts/create
   */
  r.post('/ebay-ai/competitive-intelligence/alerts/create', requireAuth, async (req, res) => {
    try {
      const { competitorId, alertType, threshold, enabled } = req.body

      if (!competitorId || !alertType) {
        return sendError(res, 400, 'Missing required fields: competitorId, alertType')
      }

      const result = await competitiveIntel.createAlert({
        competitorId,
        alertType,
        threshold,
        enabled,
      })

      res.json(result)
    } catch (err) {
      console.error('Error creating alert:', err)
      sendError(res, 500, 'Failed to create alert')
    }
  })

  /**
   * Get competitor alerts
   * GET /api/ebay-ai/competitive-intelligence/alerts
   */
  r.get('/ebay-ai/competitive-intelligence/alerts', requireAuth, async (req, res) => {
    try {
      const { competitorId } = req.query

      const result = await competitiveIntel.getAlerts(competitorId)

      res.json(result)
    } catch (err) {
      console.error('Error getting alerts:', err)
      sendError(res, 500, 'Failed to get alerts')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 901: Best Practices Recommendations
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Get recommendations for seller
   * GET /api/ebay-ai/best-practices/recommendations/:sellerId
   */
  r.get('/ebay-ai/best-practices/recommendations/:sellerId', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.params

      const result = await bestPractices.getRecommendations(sellerId)

      res.json(result)
    } catch (err) {
      console.error('Error getting recommendations:', err)
      sendError(res, 500, 'Failed to get recommendations')
    }
  })

  /**
   * Get listing best practices
   * GET /api/ebay-ai/best-practices/listing-practices/:categoryId
   */
  r.get('/ebay-ai/best-practices/listing-practices/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await bestPractices.getListingPractices(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting listing practices:', err)
      sendError(res, 500, 'Failed to get listing practices')
    }
  })

  /**
   * Get pricing best practices
   * GET /api/ebay-ai/best-practices/pricing-practices/:categoryId
   */
  r.get('/ebay-ai/best-practices/pricing-practices/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await bestPractices.getPricingPractices(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting pricing practices:', err)
      sendError(res, 500, 'Failed to get pricing practices')
    }
  })

  /**
   * Get customer service best practices
   * GET /api/ebay-ai/best-practices/customer-service-practices
   */
  r.get('/ebay-ai/best-practices/customer-service-practices', requireAuth, async (req, res) => {
    try {
      const result = await bestPractices.getCustomerServicePractices()

      res.json(result)
    } catch (err) {
      console.error('Error getting customer service practices:', err)
      sendError(res, 500, 'Failed to get customer service practices')
    }
  })

  /**
   * Get top sellers in category
   * GET /api/ebay-ai/best-practices/top-sellers/:categoryId
   */
  r.get('/ebay-ai/best-practices/top-sellers/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params
      const { limit = 10 } = req.query

      const result = await bestPractices.getTopSellers(categoryId, parseInt(limit))

      res.json(result)
    } catch (err) {
      console.error('Error getting top sellers:', err)
      sendError(res, 500, 'Failed to get top sellers')
    }
  })

  /**
   * Analyze seller
   * POST /api/ebay-ai/best-practices/analyze-seller/:sellerId
   */
  r.post('/ebay-ai/best-practices/analyze-seller/:sellerId', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.params

      const result = await bestPractices.analyzeSeller(sellerId)

      res.json(result)
    } catch (err) {
      console.error('Error analyzing seller:', err)
      sendError(res, 500, 'Failed to analyze seller')
    }
  })

  /**
   * Get adoption status
   * GET /api/ebay-ai/best-practices/adoption-status/:sellerId
   */
  r.get('/ebay-ai/best-practices/adoption-status/:sellerId', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.params

      const result = await bestPractices.getAdoptionStatus(sellerId)

      res.json(result)
    } catch (err) {
      console.error('Error getting adoption status:', err)
      sendError(res, 500, 'Failed to get adoption status')
    }
  })

  /**
   * Get effectiveness report
   * GET /api/ebay-ai/best-practices/effectiveness-report
   */
  r.get('/ebay-ai/best-practices/effectiveness-report', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.query

      const result = await bestPractices.getEffectivenessReport(sellerId)

      res.json(result)
    } catch (err) {
      console.error('Error getting effectiveness report:', err)
      sendError(res, 500, 'Failed to get effectiveness report')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 902: Market Benchmarking Tools
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Analyze store
   * POST /api/ebay-ai/benchmarking/analyze-store/:storeId
   */
  r.post('/ebay-ai/benchmarking/analyze-store/:storeId', requireAuth, async (req, res) => {
    try {
      const { storeId } = req.params

      const result = await benchmarking.analyzeStore(storeId)

      res.json(result)
    } catch (err) {
      console.error('Error analyzing store:', err)
      sendError(res, 500, 'Failed to analyze store')
    }
  })

  /**
   * Get market averages
   * GET /api/ebay-ai/benchmarking/market-averages/:categoryId
   */
  r.get('/ebay-ai/benchmarking/market-averages/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await benchmarking.getMarketAverages(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting market averages:', err)
      sendError(res, 500, 'Failed to get market averages')
    }
  })

  /**
   * Get percentile rank
   * GET /api/ebay-ai/benchmarking/percentile-rank/:storeId/:metric
   */
  r.get('/ebay-ai/benchmarking/percentile-rank/:storeId/:metric', requireAuth, async (req, res) => {
    try {
      const { storeId, metric } = req.params

      const result = await benchmarking.getPercentileRank(storeId, metric)

      res.json(result)
    } catch (err) {
      console.error('Error getting percentile rank:', err)
      sendError(res, 500, 'Failed to get percentile rank')
    }
  })

  /**
   * Get gap analysis
   * GET /api/ebay-ai/benchmarking/gap-analysis/:storeId
   */
  r.get('/ebay-ai/benchmarking/gap-analysis/:storeId', requireAuth, async (req, res) => {
    try {
      const { storeId } = req.params

      const result = await benchmarking.getGapAnalysis(storeId)

      res.json(result)
    } catch (err) {
      console.error('Error getting gap analysis:', err)
      sendError(res, 500, 'Failed to get gap analysis')
    }
  })

  /**
   * Get improvement recommendations
   * GET /api/ebay-ai/benchmarking/improvement-recommendations/:storeId
   */
  r.get('/ebay-ai/benchmarking/improvement-recommendations/:storeId', requireAuth, async (req, res) => {
    try {
      const { storeId } = req.params

      const result = await benchmarking.getImprovementRecommendations(storeId)

      res.json(result)
    } catch (err) {
      console.error('Error getting improvement recommendations:', err)
      sendError(res, 500, 'Failed to get improvement recommendations')
    }
  })

  /**
   * Get peer comparison
   * GET /api/ebay-ai/benchmarking/peer-comparison/:storeId
   */
  r.get('/ebay-ai/benchmarking/peer-comparison/:storeId', requireAuth, async (req, res) => {
    try {
      const { storeId } = req.params

      const result = await benchmarking.getPeerComparison(storeId)

      res.json(result)
    } catch (err) {
      console.error('Error getting peer comparison:', err)
      sendError(res, 500, 'Failed to get peer comparison')
    }
  })

  /**
   * Generate report
   * POST /api/ebay-ai/benchmarking/generate-report/:storeId
   */
  r.post('/ebay-ai/benchmarking/generate-report/:storeId', requireAuth, async (req, res) => {
    try {
      const { storeId } = req.params

      const result = await benchmarking.generateReport(storeId)

      res.json(result)
    } catch (err) {
      console.error('Error generating report:', err)
      sendError(res, 500, 'Failed to generate report')
    }
  })

  /**
   * Get report
   * GET /api/ebay-ai/benchmarking/report/:reportId
   */
  r.get('/api/ebay-ai/benchmarking/report/:reportId', requireAuth, async (req, res) => {
    try {
      const { reportId } = req.params

      const result = await benchmarking.getReport(reportId)

      res.json(result)
    } catch (err) {
      console.error('Error getting report:', err)
      sendError(res, 500, 'Failed to get report')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 903: Trend Forecasting & Opportunity Alerts
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Get current trends
   * GET /api/ebay-ai/trends/current-trends/:categoryId
   */
  r.get('/ebay-ai/trends/current-trends/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await trendForecasting.getCurrentTrends(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting current trends:', err)
      sendError(res, 500, 'Failed to get current trends')
    }
  })

  /**
   * Get emerging trends
   * GET /api/ebay-ai/trends/emerging-trends
   */
  r.get('/ebay-ai/trends/emerging-trends', requireAuth, async (req, res) => {
    try {
      const result = await trendForecasting.getEmergingTrends()

      res.json(result)
    } catch (err) {
      console.error('Error getting emerging trends:', err)
      sendError(res, 500, 'Failed to get emerging trends')
    }
  })

  /**
   * Forecast trend
   * POST /api/ebay-ai/trends/forecast/:categoryId
   */
  r.post('/ebay-ai/trends/forecast/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params
      const { forecastPeriods = 12 } = req.body

      const result = await trendForecasting.forecastTrend(categoryId, parseInt(forecastPeriods))

      res.json(result)
    } catch (err) {
      console.error('Error forecasting trend:', err)
      sendError(res, 500, 'Failed to forecast trend')
    }
  })

  /**
   * Get trend details
   * GET /api/ebay-ai/trends/trend-details/:trendId
   */
  r.get('/ebay-ai/trends/trend-details/:trendId', requireAuth, async (req, res) => {
    try {
      const { trendId } = req.params

      const result = await trendForecasting.getTrendDetails(trendId)

      res.json(result)
    } catch (err) {
      console.error('Error getting trend details:', err)
      sendError(res, 500, 'Failed to get trend details')
    }
  })

  /**
   * Get opportunities for seller
   * GET /api/ebay-ai/trends/opportunities/:sellerId
   */
  r.get('/ebay-ai/trends/opportunities/:sellerId', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.params

      const result = await trendForecasting.getOpportunities(sellerId)

      res.json(result)
    } catch (err) {
      console.error('Error getting opportunities:', err)
      sendError(res, 500, 'Failed to get opportunities')
    }
  })

  /**
   * Create opportunity alert
   * POST /api/ebay-ai/trends/opportunity-alerts/create
   */
  r.post('/ebay-ai/trends/opportunity-alerts/create', requireAuth, async (req, res) => {
    try {
      const { sellerId, opportunityId, alertStatus } = req.body

      if (!sellerId || !opportunityId) {
        return sendError(res, 400, 'Missing required fields: sellerId, opportunityId')
      }

      const result = await trendForecasting.createAlert({
        sellerId,
        opportunityId,
        alertStatus,
      })

      res.json(result)
    } catch (err) {
      console.error('Error creating alert:', err)
      sendError(res, 500, 'Failed to create alert')
    }
  })

  /**
   * Get opportunity alerts
   * GET /api/ebay-ai/trends/opportunity-alerts/:sellerId
   */
  r.get('/ebay-ai/trends/opportunity-alerts/:sellerId', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.params

      const result = await trendForecasting.getAlerts(sellerId)

      res.json(result)
    } catch (err) {
      console.error('Error getting alerts:', err)
      sendError(res, 500, 'Failed to get alerts')
    }
  })

  /**
   * Get trend analysis
   * GET /api/ebay-ai/trends/trend-analysis/:categoryId
   */
  r.get('/ebay-ai/trends/trend-analysis/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const result = await trendForecasting.getTrendAnalysis(categoryId)

      res.json(result)
    } catch (err) {
      console.error('Error getting trend analysis:', err)
      sendError(res, 500, 'Failed to get trend analysis')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // Service Health & Diagnostics
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Get service health status
   * GET /api/ebay-ai/competitive-intelligence/health
   */
  r.get('/ebay-ai/competitive-intelligence/health', requireAuth, async (req, res) => {
    try {
      res.json({
        status: 'healthy',
        services: {
          competitiveIntelligence: { status: 'active', cache: competitiveIntel.getCacheStats() },
          bestPractices: { status: 'active', cache: bestPractices.getCacheStats() },
          benchmarking: { status: 'active', cache: benchmarking.getCacheStats() },
          trendForecasting: { status: 'active', cache: trendForecasting.getCacheStats() },
        },
        timestamp: new Date(),
      })
    } catch (err) {
      console.error('Error getting health status:', err)
      sendError(res, 500, 'Failed to get health status')
    }
  })

  /**
   * Clear all service caches
   * POST /api/ebay-ai/competitive-intelligence/cache/clear
   */
  r.post('/ebay-ai/competitive-intelligence/cache/clear', requireAuth, async (req, res) => {
    try {
      competitiveIntel.clearCache()
      bestPractices.clearCache()
      benchmarking.clearCache()
      trendForecasting.clearCache()

      res.json({
        ok: true,
        message: 'All service caches cleared',
        timestamp: new Date(),
      })
    } catch (err) {
      console.error('Error clearing caches:', err)
      sendError(res, 500, 'Failed to clear caches')
    }
  })

  return r
}
