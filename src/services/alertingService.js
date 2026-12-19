/**
 * Alerting Service
 * Handles multi-channel alerting (Email, SMS, Slack)
 * 
 * Task 738: Multi-Channel Alerting System
 * - Email notifications
 * - SMS notifications
 * - Slack notifications
 * - Alert severity levels
 * - Deduplication
 * - Escalation rules
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api'

/**
 * Alert severity levels
 */
export const ALERT_SEVERITY = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'critical',
  EMERGENCY: 'emergency'
}

/**
 * Alert channels
 */
export const ALERT_CHANNELS = {
  EMAIL: 'email',
  SMS: 'sms',
  SLACK: 'slack',
  IN_APP: 'in_app'
}

/**
 * Send an alert through specified channels
 * @param {Object} alertData - Alert data
 * @param {string} alertData.title - Alert title
 * @param {string} alertData.message - Alert message
 * @param {string} alertData.severity - Alert severity (info, warning, critical, emergency)
 * @param {number} alertData.terminalId - Terminal ID
 * @param {number} alertData.siteId - Site ID
 * @param {Array<string>} channels - Channels to send to (email, sms, slack, in_app)
 * @param {Object} recipients - Recipients for each channel
 * @returns {Promise<Object>} Alert send result
 */
export const sendAlert = async (alertData, channels = ['in_app'], recipients = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...alertData,
        channels,
        recipients,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error sending alert:', error)
    throw error
  }
}

/**
 * Send email alert
 * @param {Object} emailData - Email data
 * @param {string} emailData.to - Recipient email
 * @param {string} emailData.subject - Email subject
 * @param {string} emailData.body - Email body
 * @param {string} emailData.severity - Alert severity
 * @param {number} emailData.terminalId - Terminal ID
 * @returns {Promise<Object>} Send result
 */
export const sendEmailAlert = async (emailData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...emailData,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error sending email alert:', error)
    throw error
  }
}

/**
 * Send SMS alert
 * @param {Object} smsData - SMS data
 * @param {string} smsData.phoneNumber - Recipient phone number
 * @param {string} smsData.message - SMS message
 * @param {string} smsData.severity - Alert severity
 * @param {number} smsData.terminalId - Terminal ID
 * @returns {Promise<Object>} Send result
 */
export const sendSmsAlert = async (smsData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...smsData,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error sending SMS alert:', error)
    throw error
  }
}

/**
 * Send Slack alert
 * @param {Object} slackData - Slack data
 * @param {string} slackData.channel - Slack channel
 * @param {string} slackData.message - Slack message
 * @param {string} slackData.severity - Alert severity
 * @param {number} slackData.terminalId - Terminal ID
 * @param {Object} slackData.metadata - Additional metadata
 * @returns {Promise<Object>} Send result
 */
export const sendSlackAlert = async (slackData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/slack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...slackData,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error sending Slack alert:', error)
    throw error
  }
}

/**
 * Get alert rules for a site
 * @param {number} siteId - Site ID
 * @returns {Promise<Array>} Array of alert rules
 */
export const fetchAlertRules = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/rules?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching alert rules:', error)
    throw error
  }
}

/**
 * Create an alert rule
 * @param {Object} ruleData - Rule data
 * @param {string} ruleData.name - Rule name
 * @param {string} ruleData.condition - Condition (e.g., "cpu > 80")
 * @param {string} ruleData.severity - Alert severity
 * @param {Array<string>} ruleData.channels - Channels to notify
 * @param {number} ruleData.siteId - Site ID
 * @returns {Promise<Object>} Created rule
 */
export const createAlertRule = async (ruleData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ruleData)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error creating alert rule:', error)
    throw error
  }
}

/**
 * Update an alert rule
 * @param {number} ruleId - Rule ID
 * @param {Object} updates - Updates to apply
 * @returns {Promise<Object>} Updated rule
 */
export const updateAlertRule = async (ruleId, updates) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/rules/${ruleId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error updating alert rule:', error)
    throw error
  }
}

/**
 * Delete an alert rule
 * @param {number} ruleId - Rule ID
 * @returns {Promise<Object>} Delete result
 */
export const deleteAlertRule = async (ruleId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/rules/${ruleId}`, {
      method: 'DELETE'
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error deleting alert rule:', error)
    throw error
  }
}

/**
 * Get escalation policies
 * @param {number} siteId - Site ID
 * @returns {Promise<Array>} Array of escalation policies
 */
export const fetchEscalationPolicies = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/escalation-policies?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching escalation policies:', error)
    throw error
  }
}

/**
 * Create an escalation policy
 * @param {Object} policyData - Policy data
 * @param {string} policyData.name - Policy name
 * @param {Array<Object>} policyData.levels - Escalation levels
 * @param {number} policyData.siteId - Site ID
 * @returns {Promise<Object>} Created policy
 */
export const createEscalationPolicy = async (policyData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/escalation-policies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(policyData)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error creating escalation policy:', error)
    throw error
  }
}

/**
 * Get alert deduplication settings
 * @param {number} siteId - Site ID
 * @returns {Promise<Object>} Deduplication settings
 */
export const fetchDeduplicationSettings = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/deduplication?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching deduplication settings:', error)
    throw error
  }
}

/**
 * Update deduplication settings
 * @param {number} siteId - Site ID
 * @param {Object} settings - Deduplication settings
 * @returns {Promise<Object>} Updated settings
 */
export const updateDeduplicationSettings = async (siteId = 3, settings) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/deduplication?siteId=${siteId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error updating deduplication settings:', error)
    throw error
  }
}

/**
 * Get alert notification preferences for a user
 * @param {number} userId - User ID
 * @returns {Promise<Object>} Notification preferences
 */
export const fetchNotificationPreferences = async (userId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/preferences/${userId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching notification preferences:', error)
    throw error
  }
}

/**
 * Update notification preferences
 * @param {number} userId - User ID
 * @param {Object} preferences - Preferences to update
 * @returns {Promise<Object>} Updated preferences
 */
export const updateNotificationPreferences = async (userId, preferences) => {
  try {
    const response = await fetch(`${API_BASE_URL}/alerting/preferences/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error updating notification preferences:', error)
    throw error
  }
}

export default {
  ALERT_SEVERITY,
  ALERT_CHANNELS,
  sendAlert,
  sendEmailAlert,
  sendSmsAlert,
  sendSlackAlert,
  fetchAlertRules,
  createAlertRule,
  updateAlertRule,
  deleteAlertRule,
  fetchEscalationPolicies,
  createEscalationPolicy,
  fetchDeduplicationSettings,
  updateDeduplicationSettings,
  fetchNotificationPreferences,
  updateNotificationPreferences
}
