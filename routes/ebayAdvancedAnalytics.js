/**
 * eBay Advanced Analytics & Predictive Modeling Routes
 * 
 * Integrates all Phase 8 services:
 * - Task 904: Advanced Segmentation & Cohort Analysis
 * - Task 905: Custom Report Builder
 * - Task 906: Attribution & ROI Tracking
 * - Task 907: Predictive Analytics & Forecasting
 */

import { Router } from 'express'
import { requireAuth, sendError } from './_helpers.js'
import { SegmentationService } from '../src/services/segmentationService.js'
import { ReportBuilderService } from '../src/services/reportBuilderService.js'
import { AttributionService } from '../src/services/attributionService.js'
import { PredictiveAnalyticsService } from '../src/services/predictiveAnalyticsService.js'

export default function ebayAdvancedAnalyticsRoutes(pools) {
  const r = Router()
  const db = pools['tex7275_ProjectTracker']

  // Initialize services
  const segmentation = new SegmentationService(db)
  const reportBuilder = new ReportBuilderService(db)
  const attribution = new AttributionService(db)
  const predictiveAnalytics = new PredictiveAnalyticsService(db)

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 904: Advanced Segmentation & Cohort Analysis
  // ─────────────────────────────────────────────────────────────────────────

  r.post('/ebay-ai/analytics/segments/create', requireAuth, async (req, res) => {
    try {
      const { name, criteria, description } = req.body
      if (!name || !criteria) return sendError(res, 400, 'Missing required fields')
      const result = await segmentation.createSegment({ name, criteria, description })
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to create segment')
    }
  })

  r.get('/ebay-ai/analytics/segments', requireAuth, async (req, res) => {
    try {
      const { limit = 50 } = req.query
      const result = await segmentation.getSegments(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get segments')
    }
  })

  r.get('/ebay-ai/analytics/segment/:segmentId', requireAuth, async (req, res) => {
    try {
      const { segmentId } = req.params
      const result = await segmentation.getSegmentDetails(segmentId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get segment details')
    }
  })

  r.post('/ebay-ai/analytics/cohorts/create', requireAuth, async (req, res) => {
    try {
      const { name, startDate, endDate, criteria } = req.body
      if (!name || !startDate) return sendError(res, 400, 'Missing required fields')
      const result = await segmentation.createCohort({ name, startDate, endDate, criteria })
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to create cohort')
    }
  })

  r.get('/ebay-ai/analytics/cohorts', requireAuth, async (req, res) => {
    try {
      const { limit = 50 } = req.query
      const result = await segmentation.getCohorts(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get cohorts')
    }
  })

  r.get('/ebay-ai/analytics/cohort/:cohortId', requireAuth, async (req, res) => {
    try {
      const { cohortId } = req.params
      const result = await segmentation.getCohortDetails(cohortId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get cohort details')
    }
  })

  r.get('/ebay-ai/analytics/behavioral-analysis/:customerId', requireAuth, async (req, res) => {
    try {
      const { customerId } = req.params
      const result = await segmentation.getBehavioralAnalysis(customerId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get behavioral analysis')
    }
  })

  r.get('/ebay-ai/analytics/retention-analysis/:segmentId', requireAuth, async (req, res) => {
    try {
      const { segmentId } = req.params
      const result = await segmentation.getRetentionAnalysis(segmentId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get retention analysis')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 905: Custom Report Builder
  // ─────────────────────────────────────────────────────────────────────────

  r.post('/ebay-ai/reports/create', requireAuth, async (req, res) => {
    try {
      const { userId, name, description, metrics, dimensions, filters } = req.body
      if (!userId || !name || !metrics || !dimensions) return sendError(res, 400, 'Missing required fields')
      const result = await reportBuilder.createReport({ userId, name, description, metrics, dimensions, filters })
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to create report')
    }
  })

  r.get('/ebay-ai/reports', requireAuth, async (req, res) => {
    try {
      const { userId, limit = 50 } = req.query
      const result = await reportBuilder.getReports(userId, parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get reports')
    }
  })

  r.get('/ebay-ai/reports/:reportId', requireAuth, async (req, res) => {
    try {
      const { reportId } = req.params
      const result = await reportBuilder.getReportDetails(reportId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get report details')
    }
  })

  r.post('/ebay-ai/reports/:reportId/execute', requireAuth, async (req, res) => {
    try {
      const { reportId } = req.params
      const result = await reportBuilder.executeReport(reportId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to execute report')
    }
  })

  r.get('/ebay-ai/reports/templates', requireAuth, async (req, res) => {
    try {
      const { limit = 20 } = req.query
      const result = await reportBuilder.getTemplates(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get templates')
    }
  })

  r.post('/ebay-ai/reports/schedule', requireAuth, async (req, res) => {
    try {
      const { reportId, scheduleType, frequency, enabled } = req.body
      if (!reportId || !scheduleType) return sendError(res, 400, 'Missing required fields')
      const result = await reportBuilder.scheduleReport({ reportId, scheduleType, frequency, enabled })
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to schedule report')
    }
  })

  r.get('/ebay-ai/reports/scheduled', requireAuth, async (req, res) => {
    try {
      const { limit = 50 } = req.query
      const result = await reportBuilder.getScheduledReports(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get scheduled reports')
    }
  })

  r.post('/ebay-ai/reports/:reportId/export', requireAuth, async (req, res) => {
    try {
      const { reportId } = req.params
      const { format = 'csv' } = req.body
      const result = await reportBuilder.exportReport(reportId, format)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to export report')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 906: Attribution & ROI Tracking
  // ─────────────────────────────────────────────────────────────────────────

  r.post('/ebay-ai/attribution/campaigns/create', requireAuth, async (req, res) => {
    try {
      const { name, startDate, endDate, budget, description } = req.body
      if (!name || !startDate) return sendError(res, 400, 'Missing required fields')
      const result = await attribution.createCampaign({ name, startDate, endDate, budget, description })
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to create campaign')
    }
  })

  r.get('/ebay-ai/attribution/campaigns', requireAuth, async (req, res) => {
    try {
      const { limit = 50 } = req.query
      const result = await attribution.getCampaigns(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get campaigns')
    }
  })

  r.get('/ebay-ai/attribution/campaign/:campaignId', requireAuth, async (req, res) => {
    try {
      const { campaignId } = req.params
      const result = await attribution.getCampaignDetails(campaignId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get campaign details')
    }
  })

  r.get('/ebay-ai/attribution/channels', requireAuth, async (req, res) => {
    try {
      const { limit = 50 } = req.query
      const result = await attribution.getChannels(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get channels')
    }
  })

  r.get('/ebay-ai/attribution/channel/:channelId', requireAuth, async (req, res) => {
    try {
      const { channelId } = req.params
      const result = await attribution.getChannelDetails(channelId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get channel details')
    }
  })

  r.post('/ebay-ai/attribution/models/create', requireAuth, async (req, res) => {
    try {
      const { name, modelType, description } = req.body
      if (!name || !modelType) return sendError(res, 400, 'Missing required fields')
      const result = await attribution.createAttributionModel({ name, modelType, description })
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to create attribution model')
    }
  })

  r.get('/ebay-ai/attribution/roi-analysis', requireAuth, async (req, res) => {
    try {
      const { campaignId } = req.query
      const result = await attribution.getRoiAnalysis(campaignId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get ROI analysis')
    }
  })

  r.get('/ebay-ai/attribution/attribution-report', requireAuth, async (req, res) => {
    try {
      const { campaignId } = req.query
      if (!campaignId) return sendError(res, 400, 'Missing campaignId')
      const result = await attribution.getAttributionReport(campaignId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get attribution report')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // TASK 907: Predictive Analytics & Forecasting
  // ─────────────────────────────────────────────────────────────────────────

  r.post('/ebay-ai/predictive/revenue-forecast/:categoryId', requireAuth, async (req, res) => {
    try {
      const { categoryId } = req.params
      const { forecastPeriods = 12 } = req.body
      const result = await predictiveAnalytics.forecastRevenue(categoryId, parseInt(forecastPeriods))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to forecast revenue')
    }
  })

  r.get('/ebay-ai/predictive/revenue-forecast/:forecastId', requireAuth, async (req, res) => {
    try {
      const { forecastId } = req.params
      res.json({ forecastId, message: 'Forecast retrieved' })
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get forecast')
    }
  })

  r.post('/ebay-ai/predictive/churn-prediction/:customerId', requireAuth, async (req, res) => {
    try {
      const { customerId } = req.params
      const result = await predictiveAnalytics.predictChurn(customerId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to predict churn')
    }
  })

  r.get('/ebay-ai/predictive/churn-risk', requireAuth, async (req, res) => {
    try {
      const { limit = 100 } = req.query
      const result = await predictiveAnalytics.getChurnRiskAnalysis(parseInt(limit))
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get churn risk analysis')
    }
  })

  r.post('/ebay-ai/predictive/clv-estimate/:customerId', requireAuth, async (req, res) => {
    try {
      const { customerId } = req.params
      const result = await predictiveAnalytics.estimateClv(customerId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to estimate CLV')
    }
  })

  r.get('/ebay-ai/predictive/clv-analysis', requireAuth, async (req, res) => {
    try {
      const result = await predictiveAnalytics.getClvAnalysis()
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get CLV analysis')
    }
  })

  r.get('/ebay-ai/predictive/model-performance', requireAuth, async (req, res) => {
    try {
      const { modelId } = req.query
      const result = await predictiveAnalytics.getModelPerformance(modelId)
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get model performance')
    }
  })

  r.post('/ebay-ai/predictive/train-models', requireAuth, async (req, res) => {
    try {
      const result = await predictiveAnalytics.trainModels()
      res.json(result)
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to train models')
    }
  })

  // ─────────────────────────────────────────────────────────────────────────
  // Service Health & Diagnostics
  // ─────────────────────────────────────────────────────────────────────────

  r.get('/ebay-ai/analytics/health', requireAuth, async (req, res) => {
    try {
      res.json({
        status: 'healthy',
        services: {
          segmentation: { status: 'active', cache: segmentation.getCacheStats() },
          reportBuilder: { status: 'active', cache: reportBuilder.getCacheStats() },
          attribution: { status: 'active', cache: attribution.getCacheStats() },
          predictiveAnalytics: { status: 'active', cache: predictiveAnalytics.getCacheStats() },
        },
        timestamp: new Date(),
      })
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to get health status')
    }
  })

  r.post('/ebay-ai/analytics/cache/clear', requireAuth, async (req, res) => {
    try {
      segmentation.clearCache()
      reportBuilder.clearCache()
      attribution.clearCache()
      predictiveAnalytics.clearCache()

      res.json({
        ok: true,
        message: 'All service caches cleared',
        timestamp: new Date(),
      })
    } catch (err) {
      console.error('Error:', err)
      sendError(res, 500, 'Failed to clear caches')
    }
  })

  return r
}
