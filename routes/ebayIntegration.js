/**
 * eBay Integration Routes
 * Phase 9: Integration & Automation (Tasks 908-911)
 * 
 * Unified routes for:
 * - Task 908: Workflow Automation Engine
 * - Task 909: Shipping & Fulfillment Integration
 * - Task 910: Multi-Channel Selling Integration
 * - Task 911: Notification & Alert System
 */

import express from 'express'
import automationService from '../src/services/automationService.js'
import shippingService from '../src/services/shippingService.js'
import multiChannelService from '../src/services/multiChannelService.js'
import notificationService from '../src/services/notificationService.js'

const router = express.Router()

// ============================================================================
// TASK 908: Workflow Automation Engine
// ============================================================================

/**
 * POST /api/ebay-ai/automation/workflows/create
 * Create a new workflow
 */
router.post('/automation/workflows/create', async (req, res) => {
  try {
    const workflow = await automationService.createWorkflow(req.body)
    res.json({ success: true, workflow })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/automation/workflows
 * Get all workflows
 */
router.get('/automation/workflows', async (req, res) => {
  try {
    const workflows = await automationService.getWorkflows(req.query)
    res.json({ success: true, workflows })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/automation/workflow/:workflowId
 * Get workflow by ID
 */
router.get('/automation/workflow/:workflowId', async (req, res) => {
  try {
    const workflow = await automationService.getWorkflow(req.params.workflowId)
    res.json({ success: true, workflow })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/automation/workflow/:workflowId/execute
 * Execute workflow
 */
router.post('/automation/workflow/:workflowId/execute', async (req, res) => {
  try {
    const result = await automationService.executeWorkflow(req.params.workflowId, req.body)
    res.json({ success: true, result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/automation/workflow/:workflowId/update
 * Update workflow
 */
router.post('/automation/workflow/:workflowId/update', async (req, res) => {
  try {
    const workflow = await automationService.updateWorkflow(req.params.workflowId, req.body)
    res.json({ success: true, workflow })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * DELETE /api/ebay-ai/automation/workflow/:workflowId
 * Delete workflow
 */
router.delete('/automation/workflow/:workflowId', async (req, res) => {
  try {
    const result = await automationService.deleteWorkflow(req.params.workflowId)
    res.json({ success: true, result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/automation/workflow/:workflowId/executions
 * Get workflow executions
 */
router.get('/automation/workflow/:workflowId/executions', async (req, res) => {
  try {
    const executions = await automationService.getWorkflowExecutions(
      req.params.workflowId,
      req.query.limit
    )
    res.json({ success: true, executions })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/automation/workflow/:workflowId/logs
 * Get workflow logs
 */
router.get('/automation/workflow/:workflowId/logs', async (req, res) => {
  try {
    const logs = await automationService.getWorkflowLogs(req.params.workflowId)
    res.json({ success: true, logs })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

// ============================================================================
// TASK 909: Shipping & Fulfillment Integration
// ============================================================================

/**
 * POST /api/ebay-ai/shipping/providers/configure
 * Configure shipping provider
 */
router.post('/shipping/providers/configure', async (req, res) => {
  try {
    const provider = await shippingService.configureProvider(req.body)
    res.json({ success: true, provider })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/shipping/providers
 * Get all shipping providers
 */
router.get('/shipping/providers', async (req, res) => {
  try {
    const providers = await shippingService.getProviders(req.query)
    res.json({ success: true, providers })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/shipping/label/generate
 * Generate shipping label
 */
router.post('/shipping/label/generate', async (req, res) => {
  try {
    const label = await shippingService.generateLabel(req.body)
    res.json({ success: true, label })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/shipping/label/:labelId
 * Get shipping label
 */
router.get('/shipping/label/:labelId', async (req, res) => {
  try {
    const label = await shippingService.trackShipment(req.params.labelId)
    res.json({ success: true, label })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/shipping/track/:shipmentId
 * Track shipment
 */
router.post('/shipping/track/:shipmentId', async (req, res) => {
  try {
    const tracking = await shippingService.trackShipment(req.params.shipmentId)
    res.json({ success: true, tracking })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/shipping/rates
 * Get shipping rates
 */
router.get('/shipping/rates', async (req, res) => {
  try {
    const rates = await shippingService.getShippingRates(req.query)
    res.json({ success: true, rates })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/shipping/return/initiate
 * Initiate return
 */
router.post('/shipping/return/initiate', async (req, res) => {
  try {
    const returnResult = await shippingService.initiateReturn(req.body)
    res.json({ success: true, return: returnResult })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/shipping/fulfillment-centers
 * Get fulfillment centers
 */
router.get('/shipping/fulfillment-centers', async (req, res) => {
  try {
    const centers = await shippingService.getFulfillmentCenters(req.query)
    res.json({ success: true, centers })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

// ============================================================================
// TASK 910: Multi-Channel Selling Integration
// ============================================================================

/**
 * POST /api/ebay-ai/channels/configure
 * Configure marketplace channel
 */
router.post('/channels/configure', async (req, res) => {
  try {
    const channel = await multiChannelService.configureChannel(req.body)
    res.json({ success: true, channel })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/channels
 * Get all channels
 */
router.get('/channels', async (req, res) => {
  try {
    const channels = await multiChannelService.getChannels(req.query)
    res.json({ success: true, channels })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/channels/:channelId
 * Get channel by ID
 */
router.get('/channels/:channelId', async (req, res) => {
  try {
    const channel = await multiChannelService.getChannel(req.params.channelId)
    res.json({ success: true, channel })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/channels/:channelId/sync
 * Sync channel listings
 */
router.post('/channels/:channelId/sync', async (req, res) => {
  try {
    const result = await multiChannelService.syncListings(req.params.channelId, req.body.productIds)
    res.json({ success: true, result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/channels/inventory
 * Get channel inventory
 */
router.get('/channels/inventory', async (req, res) => {
  try {
    const inventory = await multiChannelService.getChannelInventory(req.query.channelId, req.query)
    res.json({ success: true, inventory })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/channels/orders
 * Get channel orders
 */
router.get('/channels/orders', async (req, res) => {
  try {
    const orders = await multiChannelService.getChannelOrders(req.query.channelId, req.query)
    res.json({ success: true, orders })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/channels/:channelId/pricing
 * Set channel pricing
 */
router.post('/channels/:channelId/pricing', async (req, res) => {
  try {
    const result = await multiChannelService.setChannelPricing(req.params.channelId, req.body.rules)
    res.json({ success: true, result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/channels/analytics
 * Get channel analytics
 */
router.get('/channels/analytics', async (req, res) => {
  try {
    const analytics = await multiChannelService.getChannelAnalytics(req.query.channelId, req.query)
    res.json({ success: true, analytics })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

// ============================================================================
// TASK 911: Notification & Alert System
// ============================================================================

/**
 * POST /api/ebay-ai/notifications/send
 * Send notification
 */
router.post('/notifications/send', async (req, res) => {
  try {
    const notification = await notificationService.sendNotification(req.body)
    res.json({ success: true, notification })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/notifications
 * Get notifications
 */
router.get('/notifications', async (req, res) => {
  try {
    const notifications = await notificationService.getNotifications(req.query.userId, req.query)
    res.json({ success: true, notifications })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/notifications/:notificationId
 * Get notification by ID
 */
router.get('/notifications/:notificationId', async (req, res) => {
  try {
    const notification = await notificationService.getNotification(req.params.notificationId)
    res.json({ success: true, notification })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/notifications/rules/create
 * Create notification rule
 */
router.post('/notifications/rules/create', async (req, res) => {
  try {
    const rule = await notificationService.createRule(req.body)
    res.json({ success: true, rule })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/notifications/rules
 * Get notification rules
 */
router.get('/notifications/rules', async (req, res) => {
  try {
    const rules = await notificationService.getRules(req.query.userId, req.query)
    res.json({ success: true, rules })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * POST /api/ebay-ai/notifications/preferences
 * Set notification preferences
 */
router.post('/notifications/preferences', async (req, res) => {
  try {
    const result = await notificationService.setPreferences(req.body.userId, req.body.preferences)
    res.json({ success: true, result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/notifications/preferences
 * Get notification preferences
 */
router.get('/notifications/preferences', async (req, res) => {
  try {
    const preferences = await notificationService.getPreferences(req.query.userId)
    res.json({ success: true, preferences })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

/**
 * GET /api/ebay-ai/notifications/history
 * Get notification history
 */
router.get('/notifications/history', async (req, res) => {
  try {
    const history = await notificationService.getHistory(req.query)
    res.json({ success: true, history })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

export default router
