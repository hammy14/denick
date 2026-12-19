/**
 * Monitoring API Service
 * Handles all monitoring-related API calls for terminal health, metrics, and data collection
 * 
 * Task 747: Monitoring Infrastructure and Data Collection
 * - Metrics collection agents
 * - Time-series database integration
 * - Monitoring API endpoints
 * - Data retention policies
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api'

/**
 * Fetch real-time health metrics for all terminals on a site
 * @param {number} siteId - The site ID
 * @returns {Promise<Array>} Array of terminal health data
 */
export const fetchTerminalHealth = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/monitoring/health?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching terminal health:', error)
    throw error
  }
}

/**
 * Fetch performance metrics for a specific terminal
 * @param {number} terminalId - The terminal ID
 * @param {string} timeRange - Time range (1h, 24h, 7d, 30d)
 * @returns {Promise<Object>} Performance metrics data
 */
export const fetchTerminalMetrics = async (terminalId, timeRange = '24h') => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/monitoring/metrics/${terminalId}?timeRange=${timeRange}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching terminal metrics:', error)
    throw error
  }
}

/**
 * Fetch historical performance data for charting
 * @param {number} terminalId - The terminal ID
 * @param {string} metric - Metric type (cpu, memory, disk, responseTime, etc.)
 * @param {string} timeRange - Time range (1h, 24h, 7d, 30d)
 * @returns {Promise<Array>} Array of metric data points with timestamps
 */
export const fetchMetricHistory = async (terminalId, metric, timeRange = '24h') => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/monitoring/history/${terminalId}/${metric}?timeRange=${timeRange}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching metric history:', error)
    throw error
  }
}

/**
 * Fetch aggregated metrics for a site
 * @param {number} siteId - The site ID
 * @param {string} timeRange - Time range (1h, 24h, 7d, 30d)
 * @returns {Promise<Object>} Aggregated metrics for the site
 */
export const fetchSiteMetrics = async (siteId = 3, timeRange = '24h') => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/monitoring/site-metrics/${siteId}?timeRange=${timeRange}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching site metrics:', error)
    throw error
  }
}

/**
 * Fetch logs from a terminal
 * @param {number} terminalId - The terminal ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of log entries
 */
export const fetchTerminalLogs = async (terminalId, options = {}) => {
  const {
    level = 'all',
    search = '',
    startDate = null,
    endDate = null,
    limit = 100,
    offset = 0
  } = options

  try {
    const params = new URLSearchParams({
      level,
      search,
      limit,
      offset
    })
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)

    const response = await fetch(
      `${API_BASE_URL}/monitoring/logs/${terminalId}?${params.toString()}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching terminal logs:', error)
    throw error
  }
}

/**
 * Fetch active alerts for a site
 * @param {number} siteId - The site ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of active alerts
 */
export const fetchAlerts = async (siteId = 3, options = {}) => {
  const {
    severity = 'all',
    status = 'active',
    limit = 50,
    offset = 0
  } = options

  try {
    const params = new URLSearchParams({
      severity,
      status,
      limit,
      offset
    })

    const response = await fetch(
      `${API_BASE_URL}/monitoring/alerts?siteId=${siteId}&${params.toString()}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching alerts:', error)
    throw error
  }
}

/**
 * Fetch alert history for a terminal
 * @param {number} terminalId - The terminal ID
 * @param {string} timeRange - Time range (1h, 24h, 7d, 30d)
 * @returns {Promise<Array>} Array of historical alerts
 */
export const fetchAlertHistory = async (terminalId, timeRange = '24h') => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/monitoring/alert-history/${terminalId}?timeRange=${timeRange}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching alert history:', error)
    throw error
  }
}

/**
 * Fetch backup status and history
 * @param {number} siteId - The site ID
 * @returns {Promise<Object>} Backup status and history
 */
export const fetchBackupStatus = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/monitoring/backups?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching backup status:', error)
    throw error
  }
}

/**
 * Fetch monitoring configuration
 * @param {number} siteId - The site ID
 * @returns {Promise<Object>} Monitoring configuration
 */
export const fetchMonitoringConfig = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/monitoring/config?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching monitoring config:', error)
    throw error
  }
}

/**
 * Update monitoring configuration
 * @param {number} siteId - The site ID
 * @param {Object} config - Configuration updates
 * @returns {Promise<Object>} Updated configuration
 */
export const updateMonitoringConfig = async (siteId = 3, config) => {
  try {
    const response = await fetch(`${API_BASE_URL}/monitoring/config?siteId=${siteId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error updating monitoring config:', error)
    throw error
  }
}

/**
 * Acknowledge an alert
 * @param {number} alertId - The alert ID
 * @param {string} acknowledgedBy - User who acknowledged
 * @param {string} notes - Optional notes
 * @returns {Promise<Object>} Updated alert
 */
export const acknowledgeAlert = async (alertId, acknowledgedBy, notes = '') => {
  try {
    const response = await fetch(`${API_BASE_URL}/monitoring/alerts/${alertId}/acknowledge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acknowledgedBy, notes })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error acknowledging alert:', error)
    throw error
  }
}

/**
 * Resolve an alert
 * @param {number} alertId - The alert ID
 * @param {string} resolvedBy - User who resolved
 * @param {string} resolution - Resolution details
 * @returns {Promise<Object>} Updated alert
 */
export const resolveAlert = async (alertId, resolvedBy, resolution = '') => {
  try {
    const response = await fetch(`${API_BASE_URL}/monitoring/alerts/${alertId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolvedBy, resolution })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error resolving alert:', error)
    throw error
  }
}

/**
 * Get WebSocket connection for real-time updates
 * @param {number} siteId - The site ID
 * @param {Function} onMessage - Callback for messages
 * @param {Function} onError - Callback for errors
 * @returns {WebSocket} WebSocket connection
 */
export const connectToMonitoringStream = (siteId = 3, onMessage, onError) => {
  const wsUrl = (process.env.REACT_APP_WS_URL || 'ws://localhost:3000/ws')
    .replace('http', 'ws')
  
  const ws = new WebSocket(`${wsUrl}/monitoring?siteId=${siteId}`)
  
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      onMessage(data)
    } catch (error) {
      console.error('Error parsing WebSocket message:', error)
    }
  }
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error)
    if (onError) onError(error)
  }
  
  return ws
}

/**
 * Disconnect from monitoring stream
 * @param {WebSocket} ws - WebSocket connection
 */
export const disconnectFromMonitoringStream = (ws) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.close()
  }
}

export default {
  fetchTerminalHealth,
  fetchTerminalMetrics,
  fetchMetricHistory,
  fetchSiteMetrics,
  fetchTerminalLogs,
  fetchAlerts,
  fetchAlertHistory,
  fetchBackupStatus,
  fetchMonitoringConfig,
  updateMonitoringConfig,
  acknowledgeAlert,
  resolveAlert,
  connectToMonitoringStream,
  disconnectFromMonitoringStream
}
