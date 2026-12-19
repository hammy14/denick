/**
 * Custom Report Builder Service
 * 
 * Provides flexible report generation with custom metrics, dimensions,
 * templates, and scheduling capabilities.
 */

export class ReportBuilderService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 1800000 // 30 minutes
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
   * Create custom report
   */
  async createReport(reportData) {
    try {
      const { userId, name, description, metrics, dimensions, filters } = reportData

      const [result] = await this.db.query(
        `INSERT INTO custom_reports (user_id, name, description, report_config, created_at)
        VALUES (?, ?, ?, ?, NOW())`,
        [userId, name, description, JSON.stringify({ metrics, dimensions, filters })]
      )

      const reportId = result.insertId

      // Store metrics
      for (const metric of metrics) {
        await this.db.query(
          `INSERT INTO report_metrics (report_id, metric_name, metric_type)
          VALUES (?, ?, ?)`,
          [reportId, metric.name, metric.type]
        )
      }

      // Store dimensions
      for (const dimension of dimensions) {
        await this.db.query(
          `INSERT INTO report_dimensions (report_id, dimension_name, dimension_type)
          VALUES (?, ?, ?)`,
          [reportId, dimension.name, dimension.type]
        )
      }

      return {
        id: reportId,
        name,
        message: 'Report created successfully',
      }
    } catch (err) {
      console.error('Error creating report:', err)
      throw err
    }
  }

  /**
   * Get all reports
   */
  async getReports(userId = null, limit = 50) {
    const cacheKey = `reports:${userId}:${limit}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      let query = `SELECT id, name, description, created_at FROM custom_reports`
      const params = []

      if (userId) {
        query += ` WHERE user_id = ?`
        params.push(userId)
      }

      query += ` ORDER BY created_at DESC LIMIT ?`
      params.push(limit)

      const [reports] = await this.db.query(query, params)

      const result = {
        reports,
        count: reports.length,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting reports:', err)
      throw err
    }
  }

  /**
   * Get report details
   */
  async getReportDetails(reportId) {
    try {
      const [report] = await this.db.query(
        `SELECT * FROM custom_reports WHERE id = ?`,
        [reportId]
      )

      if (!report || report.length === 0) {
        return { message: 'Report not found' }
      }

      const rep = report[0]

      // Get metrics
      const [metrics] = await this.db.query(
        `SELECT metric_name, metric_type FROM report_metrics WHERE report_id = ?`,
        [reportId]
      )

      // Get dimensions
      const [dimensions] = await this.db.query(
        `SELECT dimension_name, dimension_type FROM report_dimensions WHERE report_id = ?`,
        [reportId]
      )

      return {
        report: rep,
        metrics,
        dimensions,
        config: JSON.parse(rep.report_config),
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting report details:', err)
      throw err
    }
  }

  /**
   * Execute report
   */
  async executeReport(reportId) {
    try {
      const reportDetails = await this.getReportDetails(reportId)

      if (reportDetails.message) {
        return reportDetails
      }

      // Generate report data
      const reportData = this.generateReportData(reportDetails)

      return {
        reportId,
        data: reportData,
        executedAt: new Date(),
        rowCount: reportData.length,
      }
    } catch (err) {
      console.error('Error executing report:', err)
      throw err
    }
  }

  /**
   * Get report templates
   */
  async getTemplates(limit = 20) {
    const cacheKey = `templates:${limit}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [templates] = await this.db.query(
        `SELECT id, name, description, template_config FROM report_templates 
        ORDER BY name ASC 
        LIMIT ?`,
        [limit]
      )

      const result = {
        templates: templates.map(t => ({
          id: t.id,
          name: t.name,
          description: t.description,
          config: JSON.parse(t.template_config),
        })),
        count: templates.length,
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error getting templates:', err)
      throw err
    }
  }

  /**
   * Schedule report
   */
  async scheduleReport(scheduleData) {
    try {
      const { reportId, scheduleType, frequency, enabled = true } = scheduleData

      const [result] = await this.db.query(
        `INSERT INTO report_schedules (report_id, schedule_type, frequency, enabled, created_at)
        VALUES (?, ?, ?, ?, NOW())`,
        [reportId, scheduleType, frequency, enabled]
      )

      return {
        id: result.insertId,
        reportId,
        scheduleType,
        frequency,
        enabled,
        message: 'Report scheduled successfully',
      }
    } catch (err) {
      console.error('Error scheduling report:', err)
      throw err
    }
  }

  /**
   * Get scheduled reports
   */
  async getScheduledReports(limit = 50) {
    try {
      const [schedules] = await this.db.query(
        `SELECT rs.*, cr.name as report_name 
        FROM report_schedules rs
        JOIN custom_reports cr ON rs.report_id = cr.id
        WHERE rs.enabled = TRUE
        ORDER BY rs.created_at DESC
        LIMIT ?`,
        [limit]
      )

      return {
        schedules,
        count: schedules.length,
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting scheduled reports:', err)
      throw err
    }
  }

  /**
   * Export report
   */
  async exportReport(reportId, format = 'csv') {
    try {
      const reportData = await this.executeReport(reportId)

      if (reportData.message) {
        return reportData
      }

      const exported = this.formatExport(reportData.data, format)

      return {
        reportId,
        format,
        data: exported,
        exportedAt: new Date(),
      }
    } catch (err) {
      console.error('Error exporting report:', err)
      throw err
    }
  }

  /**
   * Generate report data
   */
  generateReportData(reportDetails) {
    // Simulate report data generation
    const rows = []
    for (let i = 0; i < 100; i++) {
      const row = {}
      reportDetails.dimensions.forEach(d => {
        row[d.dimension_name] = `Value_${i}`
      })
      reportDetails.metrics.forEach(m => {
        row[m.metric_name] = Math.floor(Math.random() * 10000)
      })
      rows.push(row)
    }
    return rows
  }

  /**
   * Format export
   */
  formatExport(data, format) {
    if (format === 'csv') {
      if (data.length === 0) return ''

      const headers = Object.keys(data[0])
      const csv = [headers.join(',')]

      data.forEach(row => {
        const values = headers.map(h => row[h])
        csv.push(values.join(','))
      })

      return csv.join('\n')
    }

    return JSON.stringify(data, null, 2)
  }

  /**
   * Get available metrics
   */
  async getAvailableMetrics() {
    return {
      metrics: [
        { name: 'revenue', type: 'numeric', description: 'Total revenue' },
        { name: 'orders', type: 'numeric', description: 'Number of orders' },
        { name: 'customers', type: 'numeric', description: 'Number of customers' },
        { name: 'avg_order_value', type: 'numeric', description: 'Average order value' },
        { name: 'conversion_rate', type: 'percentage', description: 'Conversion rate' },
        { name: 'customer_satisfaction', type: 'numeric', description: 'Customer satisfaction score' },
      ],
    }
  }

  /**
   * Get available dimensions
   */
  async getAvailableDimensions() {
    return {
      dimensions: [
        { name: 'date', type: 'date', description: 'Date' },
        { name: 'category', type: 'string', description: 'Product category' },
        { name: 'region', type: 'string', description: 'Geographic region' },
        { name: 'seller', type: 'string', description: 'Seller name' },
        { name: 'channel', type: 'string', description: 'Sales channel' },
        { name: 'product', type: 'string', description: 'Product name' },
      ],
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

export default ReportBuilderService
