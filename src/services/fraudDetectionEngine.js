/**
 * Fraud Detection Engine Service
 * 
 * Provides AI-powered anomaly detection for fraud prevention.
 * Includes transaction analysis, seller behavior monitoring, buyer pattern analysis,
 * and risk scoring for suspicious activities.
 */

export class FraudDetectionEngine {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 1800000 // 30 minutes
    this.riskThresholds = {
      low: 0.3,
      medium: 0.6,
      high: 0.8,
    }
    this.suspiciousPatterns = new Map()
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
   * Analyze transaction for fraud indicators
   */
  async analyzeTransaction(transactionId, transactionData) {
    try {
      const riskFactors = []
      let riskScore = 0

      // Check for unusual transaction amount
      const amountRisk = this.analyzeTransactionAmount(transactionData)
      if (amountRisk.risk > 0) {
        riskFactors.push(amountRisk)
        riskScore += amountRisk.risk * 0.2
      }

      // Check for velocity anomalies
      const velocityRisk = await this.analyzeTransactionVelocity(transactionData)
      if (velocityRisk.risk > 0) {
        riskFactors.push(velocityRisk)
        riskScore += velocityRisk.risk * 0.25
      }

      // Check for geographic anomalies
      const geoRisk = await this.analyzeGeographicAnomaly(transactionData)
      if (geoRisk.risk > 0) {
        riskFactors.push(geoRisk)
        riskScore += geoRisk.risk * 0.15
      }

      // Check for device/IP anomalies
      const deviceRisk = await this.analyzeDeviceAnomaly(transactionData)
      if (deviceRisk.risk > 0) {
        riskFactors.push(deviceRisk)
        riskScore += deviceRisk.risk * 0.2
      }

      // Check for payment method anomalies
      const paymentRisk = this.analyzePaymentMethodAnomaly(transactionData)
      if (paymentRisk.risk > 0) {
        riskFactors.push(paymentRisk)
        riskScore += paymentRisk.risk * 0.2
      }

      riskScore = Math.min(riskScore, 1)

      const result = {
        transactionId,
        riskScore,
        riskLevel: this.getRiskLevel(riskScore),
        riskFactors,
        flagged: riskScore > this.riskThresholds.medium,
        recommendation: this.getRecommendation(riskScore),
        analyzedAt: new Date(),
      }

      // Store analysis
      await this.storeTransactionAnalysis(transactionId, result)

      return result
    } catch (err) {
      console.error('Error analyzing transaction:', err)
      throw err
    }
  }

  /**
   * Analyze transaction amount for anomalies
   */
  analyzeTransactionAmount(transactionData) {
    const { amount, sellerId } = transactionData

    // Check if amount is unusually high or low
    const isHighAmount = amount > 10000
    const isLowAmount = amount < 1

    let risk = 0
    const reasons = []

    if (isHighAmount) {
      risk += 0.3
      reasons.push('Unusually high transaction amount')
    }

    if (isLowAmount) {
      risk += 0.2
      reasons.push('Unusually low transaction amount')
    }

    return {
      type: 'transaction_amount',
      risk: Math.min(risk, 1),
      reasons,
      details: { amount },
    }
  }

  /**
   * Analyze transaction velocity (frequency)
   */
  async analyzeTransactionVelocity(transactionData) {
    const { buyerId, sellerId } = transactionData

    try {
      // Get recent transactions for buyer
      const [buyerTransactions] = await this.db.query(
        `SELECT COUNT(*) as count, MAX(transaction_date) as last_transaction
        FROM transactions
        WHERE buyer_id = ? AND transaction_date > DATE_SUB(NOW(), INTERVAL 1 HOUR)`,
        [buyerId]
      )

      // Get recent transactions for seller
      const [sellerTransactions] = await this.db.query(
        `SELECT COUNT(*) as count, MAX(transaction_date) as last_transaction
        FROM transactions
        WHERE seller_id = ? AND transaction_date > DATE_SUB(NOW(), INTERVAL 1 HOUR)`,
        [sellerId]
      )

      let risk = 0
      const reasons = []

      // Check for unusual buyer velocity
      if (buyerTransactions[0]?.count > 10) {
        risk += 0.3
        reasons.push(`Buyer made ${buyerTransactions[0].count} transactions in 1 hour`)
      }

      // Check for unusual seller velocity
      if (sellerTransactions[0]?.count > 20) {
        risk += 0.2
        reasons.push(`Seller made ${sellerTransactions[0].count} transactions in 1 hour`)
      }

      return {
        type: 'transaction_velocity',
        risk: Math.min(risk, 1),
        reasons,
        details: {
          buyerRecentCount: buyerTransactions[0]?.count || 0,
          sellerRecentCount: sellerTransactions[0]?.count || 0,
        },
      }
    } catch (err) {
      console.error('Error analyzing velocity:', err)
      return { type: 'transaction_velocity', risk: 0, reasons: [], details: {} }
    }
  }

  /**
   * Analyze geographic anomalies
   */
  async analyzeGeographicAnomaly(transactionData) {
    const { buyerId, buyerLocation, transactionTime } = transactionData

    try {
      // Get buyer's typical location
      const [buyerHistory] = await this.db.query(
        `SELECT location, COUNT(*) as count
        FROM transactions
        WHERE buyer_id = ?
        GROUP BY location
        ORDER BY count DESC
        LIMIT 1`,
        [buyerId]
      )

      let risk = 0
      const reasons = []

      if (buyerHistory.length > 0) {
        const typicalLocation = buyerHistory[0].location
        if (typicalLocation !== buyerLocation) {
          risk += 0.2
          reasons.push(`Unusual location: ${buyerLocation} vs typical ${typicalLocation}`)
        }
      }

      return {
        type: 'geographic_anomaly',
        risk: Math.min(risk, 1),
        reasons,
        details: { buyerLocation },
      }
    } catch (err) {
      console.error('Error analyzing geographic anomaly:', err)
      return { type: 'geographic_anomaly', risk: 0, reasons: [], details: {} }
    }
  }

  /**
   * Analyze device/IP anomalies
   */
  async analyzeDeviceAnomaly(transactionData) {
    const { buyerId, deviceId, ipAddress } = transactionData

    try {
      // Get buyer's typical devices
      const [deviceHistory] = await this.db.query(
        `SELECT device_id, ip_address, COUNT(*) as count
        FROM transactions
        WHERE buyer_id = ?
        GROUP BY device_id, ip_address
        ORDER BY count DESC
        LIMIT 5`,
        [buyerId]
      )

      let risk = 0
      const reasons = []

      const knownDevices = deviceHistory.map(d => d.device_id)
      const knownIPs = deviceHistory.map(d => d.ip_address)

      if (!knownDevices.includes(deviceId) && deviceHistory.length > 0) {
        risk += 0.25
        reasons.push('New device detected')
      }

      if (!knownIPs.includes(ipAddress) && deviceHistory.length > 0) {
        risk += 0.15
        reasons.push('New IP address detected')
      }

      return {
        type: 'device_anomaly',
        risk: Math.min(risk, 1),
        reasons,
        details: { deviceId, ipAddress, knownDeviceCount: knownDevices.length },
      }
    } catch (err) {
      console.error('Error analyzing device anomaly:', err)
      return { type: 'device_anomaly', risk: 0, reasons: [], details: {} }
    }
  }

  /**
   * Analyze payment method anomalies
   */
  analyzePaymentMethodAnomaly(transactionData) {
    const { paymentMethod, cardBin, cardCountry } = transactionData

    let risk = 0
    const reasons = []

    // Check for high-risk payment methods
    const highRiskMethods = ['wire_transfer', 'cryptocurrency', 'gift_card']
    if (highRiskMethods.includes(paymentMethod)) {
      risk += 0.2
      reasons.push(`High-risk payment method: ${paymentMethod}`)
    }

    // Check for mismatched card country
    if (cardCountry && cardCountry !== 'US') {
      risk += 0.1
      reasons.push(`International card: ${cardCountry}`)
    }

    return {
      type: 'payment_method_anomaly',
      risk: Math.min(risk, 1),
      reasons,
      details: { paymentMethod, cardCountry },
    }
  }

  /**
   * Analyze seller behavior for fraud indicators
   */
  async analyzeSellerBehavior(sellerId) {
    const cacheKey = `seller-behavior:${sellerId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [sellerStats] = await this.db.query(
        `SELECT 
          COUNT(*) as total_sales,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_sales,
          SUM(CASE WHEN status = 'disputed' THEN 1 ELSE 0 END) as disputed_sales,
          SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) as refunded_sales,
          AVG(rating) as avg_rating,
          MIN(created_date) as account_age_date
        FROM transactions
        WHERE seller_id = ?`,
        [sellerId]
      )

      const stats = sellerStats[0] || {}
      const disputeRate = stats.total_sales > 0 ? stats.disputed_sales / stats.total_sales : 0
      const refundRate = stats.total_sales > 0 ? stats.refunded_sales / stats.total_sales : 0
      const completionRate = stats.total_sales > 0 ? stats.completed_sales / stats.total_sales : 0

      let riskScore = 0
      const redFlags = []

      if (disputeRate > 0.1) {
        riskScore += 0.3
        redFlags.push(`High dispute rate: ${(disputeRate * 100).toFixed(1)}%`)
      }

      if (refundRate > 0.15) {
        riskScore += 0.25
        redFlags.push(`High refund rate: ${(refundRate * 100).toFixed(1)}%`)
      }

      if (completionRate < 0.8) {
        riskScore += 0.2
        redFlags.push(`Low completion rate: ${(completionRate * 100).toFixed(1)}%`)
      }

      if (stats.avg_rating < 3.5) {
        riskScore += 0.15
        redFlags.push(`Low average rating: ${stats.avg_rating?.toFixed(1)}`)
      }

      const result = {
        sellerId,
        riskScore: Math.min(riskScore, 1),
        riskLevel: this.getRiskLevel(riskScore),
        stats: {
          totalSales: stats.total_sales,
          completedSales: stats.completed_sales,
          disputedSales: stats.disputed_sales,
          refundedSales: stats.refunded_sales,
          avgRating: stats.avg_rating,
          disputeRate: (disputeRate * 100).toFixed(1),
          refundRate: (refundRate * 100).toFixed(1),
          completionRate: (completionRate * 100).toFixed(1),
        },
        redFlags,
        analyzedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error analyzing seller behavior:', err)
      throw err
    }
  }

  /**
   * Analyze buyer behavior for fraud indicators
   */
  async analyzeBuyerBehavior(buyerId) {
    const cacheKey = `buyer-behavior:${buyerId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [buyerStats] = await this.db.query(
        `SELECT 
          COUNT(*) as total_purchases,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_purchases,
          SUM(CASE WHEN status = 'disputed' THEN 1 ELSE 0 END) as disputed_purchases,
          SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) as refunded_purchases,
          AVG(rating) as avg_rating,
          SUM(amount) as total_spent
        FROM transactions
        WHERE buyer_id = ?`,
        [buyerId]
      )

      const stats = buyerStats[0] || {}
      const chargebackRate = stats.total_purchases > 0 ? stats.disputed_purchases / stats.total_purchases : 0
      const refundRate = stats.total_purchases > 0 ? stats.refunded_purchases / stats.total_purchases : 0

      let riskScore = 0
      const redFlags = []

      if (chargebackRate > 0.2) {
        riskScore += 0.4
        redFlags.push(`High chargeback rate: ${(chargebackRate * 100).toFixed(1)}%`)
      }

      if (refundRate > 0.25) {
        riskScore += 0.3
        redFlags.push(`High refund rate: ${(refundRate * 100).toFixed(1)}%`)
      }

      if (stats.avg_rating < 2.5) {
        riskScore += 0.2
        redFlags.push(`Low average rating: ${stats.avg_rating?.toFixed(1)}`)
      }

      const result = {
        buyerId,
        riskScore: Math.min(riskScore, 1),
        riskLevel: this.getRiskLevel(riskScore),
        stats: {
          totalPurchases: stats.total_purchases,
          completedPurchases: stats.completed_purchases,
          disputedPurchases: stats.disputed_purchases,
          refundedPurchases: stats.refunded_purchases,
          avgRating: stats.avg_rating,
          totalSpent: stats.total_spent,
          chargebackRate: (chargebackRate * 100).toFixed(1),
          refundRate: (refundRate * 100).toFixed(1),
        },
        redFlags,
        analyzedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error analyzing buyer behavior:', err)
      throw err
    }
  }

  /**
   * Get risk level based on score
   */
  getRiskLevel(score) {
    if (score >= this.riskThresholds.high) return 'high'
    if (score >= this.riskThresholds.medium) return 'medium'
    if (score >= this.riskThresholds.low) return 'low'
    return 'minimal'
  }

  /**
   * Get recommendation based on risk score
   */
  getRecommendation(riskScore) {
    if (riskScore >= this.riskThresholds.high) {
      return 'Block transaction and investigate'
    }
    if (riskScore >= this.riskThresholds.medium) {
      return 'Request additional verification'
    }
    if (riskScore >= this.riskThresholds.low) {
      return 'Monitor transaction'
    }
    return 'Approve transaction'
  }

  /**
   * Store transaction analysis
   */
  async storeTransactionAnalysis(transactionId, analysis) {
    try {
      await this.db.query(
        `INSERT INTO fraud_analysis (transaction_id, risk_score, risk_level, analysis_data, created_at)
        VALUES (?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
        risk_score = VALUES(risk_score),
        risk_level = VALUES(risk_level),
        analysis_data = VALUES(analysis_data),
        updated_at = NOW()`,
        [transactionId, analysis.riskScore, analysis.riskLevel, JSON.stringify(analysis)]
      )
    } catch (err) {
      console.error('Error storing transaction analysis:', err)
    }
  }

  /**
   * Get fraud statistics
   */
  async getFraudStatistics(timeRange = '30days') {
    try {
      const dateFilter = this.getDateFilter(timeRange)

      const [stats] = await this.db.query(
        `SELECT 
          COUNT(*) as total_transactions,
          SUM(CASE WHEN risk_level = 'high' THEN 1 ELSE 0 END) as high_risk_count,
          SUM(CASE WHEN risk_level = 'medium' THEN 1 ELSE 0 END) as medium_risk_count,
          AVG(risk_score) as avg_risk_score,
          MAX(risk_score) as max_risk_score
        FROM fraud_analysis
        WHERE created_at > ${dateFilter}`,
        []
      )

      return {
        timeRange,
        statistics: stats[0] || {},
        generatedAt: new Date(),
      }
    } catch (err) {
      console.error('Error getting fraud statistics:', err)
      throw err
    }
  }

  /**
   * Get date filter for time range
   */
  getDateFilter(timeRange) {
    const ranges = {
      '7days': "DATE_SUB(NOW(), INTERVAL 7 DAY)",
      '30days': "DATE_SUB(NOW(), INTERVAL 30 DAY)",
      '90days': "DATE_SUB(NOW(), INTERVAL 90 DAY)",
      '1year': "DATE_SUB(NOW(), INTERVAL 1 YEAR)",
    }
    return ranges[timeRange] || ranges['30days']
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

export default FraudDetectionEngine
