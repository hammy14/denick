/**
 * eBay AI/ML Routes
 * 
 * Integrates all Phase 6 AI/ML services:
 * - Task 896: AI-Powered Pricing Recommendations
 * - Task 897: AI Listing Optimization Engine
 * - Task 898: Demand Prediction Model
 * - Task 899: Anomaly Detection for Fraud Prevention
 */

import { Router } from 'express'
import { requireAuth, sendError } from './_helpers.js'
import { AIPricingEngine } from '../src/services/aiPricingEngine.js'
import { AIListingOptimizer } from '../src/services/aiListingOptimizer.js'
import { DemandPredictionModel } from '../src/services/demandPredictionModel.js'
import { FraudDetectionEngine } from '../src/services/fraudDetectionEngine.js'

export default function ebayAIRoutes(pools) {
  const r = Router()
  const db = pools['tex7275_ProjectTracker']

  // Initialize services
  const pricingEngine = new AIPricingEngine(db)
  const listingOptimizer = new AIListingOptimizer(db)
  const demandModel = new DemandPredictionModel(db)
  const fraudEngine = new FraudDetectionEngine(db)

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 896: AI-Powered Pricing Recommendations
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Get pricing recommendation for a card
   * POST /api/ebay-ai/pricing/recommend
   */
  r.post('/ebay-ai/pricing/recommend', requireAuth, async (req, res) => {
    try {
      const { cardId, categoryId, currentPrice, condition } = req.body

      if (!cardId || !currentPrice) {
        return sendError(res, 400, 'Missing required fields: cardId, currentPrice')
      }

      const recommendation = await pricingEngine.getPricingRecommendation(
        cardId,
        categoryId,
        currentPrice,
        condition
      )

      res.json(recommendation)
    } catch (err) {
      console.error('Error getting pricing recommendation:', err)
      sendError(res, 500, 'Failed to get pricing recommendation')
    }
  })

  /**
   * Analyze market data for pricing
   * GET /api/ebay-ai/pricing/market-analysis/:categoryId
   */
  r.get('/ebay-ai/pricing/market-analysis/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const analysis = await pricingEngine.analyzeMarketData(categoryId)

      res.json(analysis)
    } catch (err) {
      console.error('Error analyzing market data:', err)
      sendError(res, 500, 'Failed to analyze market data')
    }
  })

  /**
   * Get competitor pricing analysis
   * GET /api/ebay-ai/pricing/competitors/:cardId
   */
  r.get('/ebay-ai/pricing/competitors/:cardId', requireAuth, async (req, res) => {
    try {
      const { cardId } = req.params

      const analysis = await pricingEngine.analyzeCompetitorPricing(cardId)

      res.json(analysis)
    } catch (err) {
      console.error('Error analyzing competitor pricing:', err)
      sendError(res, 500, 'Failed to analyze competitor pricing')
    }
  })

  /**
   * Get A/B testing results
   * GET /api/ebay-ai/pricing/ab-test/:testId
   */
  r.get('/ebay-ai/pricing/ab-test/:testId', requireAuth, async (req, res) => {
    try {
      const { testId } = req.params

      const results = await pricingEngine.getABTestResults(testId)

      res.json(results)
    } catch (err) {
      console.error('Error getting A/B test results:', err)
      sendError(res, 500, 'Failed to get A/B test results')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 897: AI Listing Optimization Engine
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Optimize listing title
   * POST /api/ebay-ai/listing/optimize-title
   */
  r.post('/ebay-ai/listing/optimize-title', requireAuth, async (req, res) => {
    try {
      const { currentTitle, categoryId, cardDetails } = req.body

      if (!currentTitle) {
        return sendError(res, 400, 'Missing required field: currentTitle')
      }

      const optimization = await listingOptimizer.optimizeTitle(
        currentTitle,
        categoryId,
        cardDetails
      )

      res.json(optimization)
    } catch (err) {
      console.error('Error optimizing title:', err)
      sendError(res, 500, 'Failed to optimize title')
    }
  })

  /**
   * Enhance listing description
   * POST /api/ebay-ai/listing/enhance-description
   */
  r.post('/ebay-ai/listing/enhance-description', requireAuth, async (req, res) => {
    try {
      const { currentDescription, cardDetails, categoryId } = req.body

      if (!currentDescription) {
        return sendError(res, 400, 'Missing required field: currentDescription')
      }

      const enhancement = await listingOptimizer.enhanceDescription(
        currentDescription,
        cardDetails,
        categoryId
      )

      res.json(enhancement)
    } catch (err) {
      console.error('Error enhancing description:', err)
      sendError(res, 500, 'Failed to enhance description')
    }
  })

  /**
   * Get category recommendations
   * POST /api/ebay-ai/listing/recommend-category
   */
  r.post('/ebay-ai/listing/recommend-category', requireAuth, async (req, res) => {
    try {
      const { cardDetails, currentCategory } = req.body

      if (!cardDetails) {
        return sendError(res, 400, 'Missing required field: cardDetails')
      }

      const recommendations = await listingOptimizer.recommendCategory(
        cardDetails,
        currentCategory
      )

      res.json(recommendations)
    } catch (err) {
      console.error('Error recommending category:', err)
      sendError(res, 500, 'Failed to recommend category')
    }
  })

  /**
   * Analyze keywords for listing
   * POST /api/ebay-ai/listing/analyze-keywords
   */
  r.post('/ebay-ai/listing/analyze-keywords', requireAuth, async (req, res) => {
    try {
      const { title, description, categoryId } = req.body

      if (!title) {
        return sendError(res, 400, 'Missing required field: title')
      }

      const analysis = await listingOptimizer.analyzeKeywords(
        title,
        description,
        categoryId
      )

      res.json(analysis)
    } catch (err) {
      console.error('Error analyzing keywords:', err)
      sendError(res, 500, 'Failed to analyze keywords')
    }
  })

  /**
   * Get SEO optimization suggestions
   * POST /api/ebay-ai/listing/seo-suggestions
   */
  r.post('/ebay-ai/listing/seo-suggestions', requireAuth, async (req, res) => {
    try {
      const { title, description, categoryId } = req.body

      if (!title) {
        return sendError(res, 400, 'Missing required field: title')
      }

      const suggestions = await listingOptimizer.getSEOSuggestions(
        title,
        description,
        categoryId
      )

      res.json(suggestions)
    } catch (err) {
      console.error('Error getting SEO suggestions:', err)
      sendError(res, 500, 'Failed to get SEO suggestions')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 898: Demand Prediction Model
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Predict demand for a card
   * GET /api/ebay-ai/demand/predict/:cardId
   */
  r.get('/ebay-ai/demand/predict/:cardId', requireAuth, async (req, res) => {
    try {
      const { cardId } = req.params
      const { categoryId, forecastPeriods = 12 } = req.query

      const forecast = await demandModel.predictDemand(
        cardId,
        categoryId,
        parseInt(forecastPeriods)
      )

      res.json(forecast)
    } catch (err) {
      console.error('Error predicting demand:', err)
      sendError(res, 500, 'Failed to predict demand')
    }
  })

  /**
   * Get category demand insights
   * GET /api/ebay-ai/demand/category-insights/:categoryId
   */
  r.get('/ebay-ai/demand/category-insights/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params

      const insights = await demandModel.getCategoryDemandInsights(categoryId)

      res.json(insights)
    } catch (err) {
      console.error('Error getting category insights:', err)
      sendError(res, 500, 'Failed to get category insights')
    }
  })

  /**
   * Get bulk demand forecast
   * POST /api/ebay-ai/demand/bulk-forecast
   */
  r.post('/ebay-ai/demand/bulk-forecast', requireAuth, async (req, res) => {
    try {
      const { cardIds, forecastPeriods = 12 } = req.body

      if (!cardIds || !Array.isArray(cardIds)) {
        return sendError(res, 400, 'Missing required field: cardIds (array)')
      }

      const forecast = await demandModel.getBulkDemandForecast(
        cardIds,
        parseInt(forecastPeriods)
      )

      res.json(forecast)
    } catch (err) {
      console.error('Error getting bulk forecast:', err)
      sendError(res, 500, 'Failed to get bulk forecast')
    }
  })

  /**
   * Analyze demand patterns
   * GET /api/ebay-ai/demand/patterns/:categoryId
   */
  r.get('/ebay-ai/demand/patterns/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params
      const { timeRange = 'monthly' } = req.query

      const patterns = await demandModel.analyzeDemandPatterns(categoryId, timeRange)

      res.json(patterns)
    } catch (err) {
      console.error('Error analyzing demand patterns:', err)
      sendError(res, 500, 'Failed to analyze demand patterns')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 899: Anomaly Detection for Fraud Prevention
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Analyze transaction for fraud
   * POST /api/ebay-ai/fraud/analyze-transaction
   */
  r.post('/ebay-ai/fraud/analyze-transaction', requireAuth, async (req, res) => {
    try {
      const { transactionId, transactionData } = req.body

      if (!transactionId || !transactionData) {
        return sendError(res, 400, 'Missing required fields: transactionId, transactionData')
      }

      const analysis = await fraudEngine.analyzeTransaction(transactionId, transactionData)

      res.json(analysis)
    } catch (err) {
      console.error('Error analyzing transaction:', err)
      sendError(res, 500, 'Failed to analyze transaction')
    }
  })

  /**
   * Analyze seller behavior
   * GET /api/ebay-ai/fraud/seller-behavior/:sellerId
   */
  r.get('/ebay-ai/fraud/seller-behavior/:sellerId', requireAuth, async (req, res) => {
    try {
      const { sellerId } = req.params

      const analysis = await fraudEngine.analyzeSellerBehavior(sellerId)

      res.json(analysis)
    } catch (err) {
      console.error('Error analyzing seller behavior:', err)
      sendError(res, 500, 'Failed to analyze seller behavior')
    }
  })

  /**
   * Analyze buyer behavior
   * GET /api/ebay-ai/fraud/buyer-behavior/:buyerId
   */
  r.get('/ebay-ai/fraud/buyer-behavior/:buyerId', requireAuth, async (req, res) => {
    try {
      const { buyerId } = req.params

      const analysis = await fraudEngine.analyzeBuyerBehavior(buyerId)

      res.json(analysis)
    } catch (err) {
      console.error('Error analyzing buyer behavior:', err)
      sendError(res, 500, 'Failed to analyze buyer behavior')
    }
  })

  /**
   * Get fraud statistics
   * GET /api/ebay-ai/fraud/statistics
   */
  r.get('/ebay-ai/fraud/statistics', requireAuth, async (req, res) => {
    try {
      const { timeRange = '30days' } = req.query

      const stats = await fraudEngine.getFraudStatistics(timeRange)

      res.json(stats)
    } catch (err) {
      console.error('Error getting fraud statistics:', err)
      sendError(res, 500, 'Failed to get fraud statistics')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // Service Health & Diagnostics
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Get service health status
   * GET /api/ebay-ai/health
   */
  r.get('/ebay-ai/health', requireAuth, async (req, res) => {
    try {
      res.json({
        status: 'healthy',
        services: {
          pricing: { status: 'active', cache: pricingEngine.getCacheStats() },
          listing: { status: 'active', cache: listingOptimizer.getCacheStats() },
          demand: { status: 'active', cache: demandModel.getCacheStats() },
          fraud: { status: 'active', cache: fraudEngine.getCacheStats() },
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
   * POST /api/ebay-ai/cache/clear
   */
  r.post('/ebay-ai/cache/clear', requireAuth, async (req, res) => {
    try {
      pricingEngine.clearCache()
      listingOptimizer.clearCache()
      demandModel.clearCache()
      fraudEngine.clearCache()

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
