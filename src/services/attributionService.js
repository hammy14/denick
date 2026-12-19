/**
 * Attribution & ROI Tracking Service
 * 
 * Provides attribution modeling, channel tracking, and ROI analysis
 * for marketing campaigns.
 */

export class AttributionService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
  }

  getFromCache(key) {
    const item = this.cache.get(key)
    if (!item) return null
    if (Date.now() - item.timestamp > this.cacheTTL) {
      this.cache.delete(key)
      return null
    }
    return item.data
  }

  setInCache(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() })
  }

  clearCache() {
    this.cache.clear()
  }

  /**
   * Create marketing campaign
   */
  async createCampaign(campaignData) {
    try {
      const { name, startDate, endDate, budget, description } = campaignData

      const [result] = await this.db.query(
        `INSERT INTO marketing_campaigns (name, start_date, end_date, budget, description, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())`,
        [name, startDate, endDate, budget, description]
      )

      return {
        id: result.insertId,
        name,
        startDate,
        endDate,
        budget,
        message: 'Campaign created successfully',
      }
    } catch (err) {
      console.error('Error creating campaign:', err)
      throw err
    }
  }

  /**
   * Get all campaigns
   */
  async getCampaigns(limit = 50) {
    const cacheKey = `campaigns:${limit}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [campaigns] = await this.db.query(
        `SELECT id, name, start_date, end_date, budget, created_at 
        FROM marketing_campaigns 
        ORDER BY created_at DESC 
        LIMIT ?`,
        [limit]
      )

      const result = {
        campaigns,
        count: campaigns.length,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting campaigns:', err)
      throw err
    }
  }

  /**
   * Get campaign details
   */
  async getCampaignDetails(campaignId) {
    try {
      const [campaign] = await this.db.query(
        `SELECT * FROM marketing_campaigns WHERE id = ?`,
        [campaignId]
      )

      if (!campaign || campaign.length === 0) {
        return { message: 'Campaign not found' }
      }

      const camp = campaign[0]

      // Get channels
      const [channels] = await this.db.query(
        `SELECT * FROM marketing_channels WHERE campaign_id = ?`,
        [campaignId]
      )

      // Get ROI data
      const [roi] = await this.db.query(
        `SELECT * FROM roi_tracking WHERE campaign_id = ? ORDER BY date DESC LIMIT 1`,
        [campaignId]
      )

      return {
        campaign: camp,
        channels,
        roi: roi[0] || {},
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting campaign details:', err)
      throw err
    }
  }

  /**
   * Get all channels
   */
  async getChannels(limit = 50) {
    const cacheKey = `channels:${limit}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [channels] = await this.db.query(
        `SELECT mc.*, COUNT(cp.id) as performance_count
        FROM marketing_channels mc
        LEFT JOIN channel_performance cp ON mc.id = cp.channel_id
        GROUP BY mc.id
        ORDER BY mc.created_at DESC
        LIMIT ?`,
        [limit]
      )

      const result = {
        channels,
        count: channels.length,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting channels:', err)
      throw err
    }
  }

  /**
   * Get channel details
   */
  async getChannelDetails(channelId) {
    try {
      const [channel] = await this.db.query(
        `SELECT * FROM marketing_channels WHERE id = ?`,
        [channelId]
      )

      if (!channel || channel.length === 0) {
        return { message: 'Channel not found' }
      }

      const chan = channel[0]

      // Get performance metrics
      const [performance] = await this.db.query(
        `SELECT metric_type, value, date FROM channel_performance 
        WHERE channel_id = ? 
        ORDER BY date DESC 
        LIMIT 30`,
        [channelId]
      )

      return {
        channel: chan,
        performance,
        analysis: this.analyzeChannelPerformance(performance),
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting channel details:', err)
      throw err
    }
  }

  /**
   * Create attribution model
   */
  async createAttributionModel(modelData) {
    try {
      const { name, modelType, description } = modelData

      const [result] = await this.db.query(
        `INSERT INTO attribution_models (name, model_type, description, created_at)
        VALUES (?, ?, ?, NOW())`,
        [name, modelType, description]
      )

      return {
        id: result.insertId,
        name,
        modelType,
        message: 'Attribution model created successfully',
      }
    } catch (err) {
      console.error('Error creating attribution model:', err)
      throw err
    }
  }

  /**
   * Get ROI analysis
   */
  async getRoiAnalysis(campaignId = null) {
    try {
      let query = `SELECT 
        campaign_id,
        SUM(revenue) as total_revenue,
        SUM(cost) as total_cost,
        AVG(roi) as avg_roi,
        MAX(roi) as max_roi,
        MIN(roi) as min_roi
      FROM roi_tracking`

      const params = []
      if (campaignId) {
        query += ` WHERE campaign_id = ?`
        params.push(campaignId)
      }

      query += ` GROUP BY campaign_id ORDER BY total_revenue DESC`

      const [roiData] = await this.db.query(query, params)

      return {
        roiAnalysis: roiData.map(r => ({
          campaignId: r.campaign_id,
          totalRevenue: r.total_revenue,
          totalCost: r.total_cost,
          avgRoi: (r.avg_roi || 0).toFixed(2),
          maxRoi: (r.max_roi || 0).toFixed(2),
          minRoi: (r.min_roi || 0).toFixed(2),
          profitability: r.total_revenue > r.total_cost ? 'profitable' : 'unprofitable',
        })),
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting ROI analysis:', err)
      throw err
    }
  }

  /**
   * Get attribution report
   */
  async getAttributionReport(campaignId) {
    try {
      const [attributions] = await this.db.query(
        `SELECT 
          channel_id,
          COUNT(*) as conversions,
          SUM(revenue) as attributed_revenue
        FROM roi_tracking
        WHERE campaign_id = ?
        GROUP BY channel_id
        ORDER BY attributed_revenue DESC`,
        [campaignId]
      )

      const totalRevenue = attributions.reduce((sum, a) => sum + (a.attributed_revenue || 0), 0)

      return {
        campaignId,
        attributions: attributions.map(a => ({
          channelId: a.channel_id,
          conversions: a.conversions,
          attributedRevenue: a.attributed_revenue,
          attributionShare: ((a.attributed_revenue / totalRevenue) * 100).toFixed(1),
        })),
        totalRevenue,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting attribution report:', err)
      throw err
    }
  }

  /**
   * Analyze channel performance
   */
  analyzeChannelPerformance(performance) {
    if (performance.length === 0) return {}

    const grouped = {}
    performance.forEach(p => {
      if (!grouped[p.metric_type]) grouped[p.metric_type] = []
      grouped[p.metric_type].push(p.value)
    })

    const analysis = {}
    Object.keys(grouped).forEach(type => {
      const values = grouped[type]
      analysis[type] = {
        current: values[0],
        average: (values.reduce((a, b) => a + b) / values.length).toFixed(2),
        trend: values[0] > values[values.length - 1] ? 'up' : 'down',
      }
    })

    return analysis
  }

  /**
   * Track channel spend
   */
  async trackChannelSpend(channelId, spend, date = new Date()) {
    try {
      await this.db.query(
        `INSERT INTO marketing_channels (id, spend, updated_at)
        VALUES (?, ?, NOW())
        ON DUPLICATE KEY UPDATE spend = VALUES(spend), updated_at = NOW()`,
        [channelId, spend]
      )

      return { success: true, message: 'Channel spend tracked' }
    } catch (err) {
      console.error('Error tracking channel spend:', err)
      throw err
    }
  }

  /**
   * Get channel comparison
   */
  async getChannelComparison(campaignId) {
    try {
      const [channels] = await this.db.query(
        `SELECT 
          mc.id,
          mc.channel_name,
          mc.spend,
          COUNT(rt.id) as conversions,
          SUM(rt.revenue) as revenue,
          (SUM(rt.revenue) / mc.spend) as roi
        FROM marketing_channels mc
        LEFT JOIN roi_tracking rt ON mc.id = rt.channel_id
        WHERE mc.campaign_id = ?
        GROUP BY mc.id
        ORDER BY roi DESC`,
        [campaignId]
      )

      return {
        campaignId,
        channels: channels.map(c => ({
          channelId: c.id,
          channelName: c.channel_name,
          spend: c.spend,
          conversions: c.conversions || 0,
          revenue: c.revenue || 0,
          roi: (c.roi || 0).toFixed(2),
          efficiency: c.roi > 2 ? 'high' : c.roi > 1 ? 'medium' : 'low',
        })),
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting channel comparison:', err)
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

export default AttributionService
