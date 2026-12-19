/**
 * Recovery Service
 * Handles automated recovery and self-healing operations
 * 
 * Task 741: Automated Recovery and Self-Healing System
 * - Automatic process restart
 * - Database connection pool recovery
 * - Memory cleanup
 * - Automatic failover
 * - Recovery status tracking
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api'

/**
 * Recovery action types
 */
export const RECOVERY_ACTIONS = {
  RESTART_PROCESS: 'restart_process',
  RESTART_TERMINAL: 'restart_terminal',
  CLEAR_MEMORY: 'clear_memory',
  RESET_DB_POOL: 'reset_db_pool',
  FAILOVER: 'failover',
  GRACEFUL_SHUTDOWN: 'graceful_shutdown',
  HEALTH_CHECK: 'health_check'
}

/**
 * Recovery status
 */
export const RECOVERY_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  SUCCESS: 'success',
  FAILED: 'failed',
  PARTIAL: 'partial'
}

/**
 * Initiate automatic recovery for a terminal
 * @param {number} terminalId - Terminal ID
 * @param {string} action - Recovery action to perform
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Recovery operation result
 */
export const initiateRecovery = async (terminalId, action = RECOVERY_ACTIONS.RESTART_PROCESS, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        terminalId,
        action,
        options,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error initiating recovery:', error)
    throw error
  }
}

/**
 * Restart a specific process on a terminal
 * @param {number} terminalId - Terminal ID
 * @param {string} processName - Process name to restart
 * @param {Object} options - Restart options
 * @returns {Promise<Object>} Restart result
 */
export const restartProcess = async (terminalId, processName, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/restart-process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        terminalId,
        processName,
        options,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error restarting process:', error)
    throw error
  }
}

/**
 * Perform graceful shutdown with connection draining
 * @param {number} terminalId - Terminal ID
 * @param {number} drainTimeoutSeconds - Time to wait for connections to drain
 * @returns {Promise<Object>} Shutdown result
 */
export const gracefulShutdown = async (terminalId, drainTimeoutSeconds = 30) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/graceful-shutdown`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        terminalId,
        drainTimeoutSeconds,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error performing graceful shutdown:', error)
    throw error
  }
}

/**
 * Reset database connection pool
 * @param {number} terminalId - Terminal ID
 * @returns {Promise<Object>} Reset result
 */
export const resetDatabasePool = async (terminalId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/reset-db-pool`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        terminalId,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error resetting database pool:', error)
    throw error
  }
}

/**
 * Clear memory and perform garbage collection
 * @param {number} terminalId - Terminal ID
 * @param {Object} options - Cleanup options
 * @returns {Promise<Object>} Cleanup result
 */
export const clearMemory = async (terminalId, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/clear-memory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        terminalId,
        options,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error clearing memory:', error)
    throw error
  }
}

/**
 * Perform automatic failover to backup terminal
 * @param {number} terminalId - Terminal ID to failover from
 * @param {number} backupTerminalId - Backup terminal ID to failover to
 * @returns {Promise<Object>} Failover result
 */
export const performFailover = async (terminalId, backupTerminalId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/failover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        terminalId,
        backupTerminalId,
        timestamp: new Date().toISOString()
      })
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error performing failover:', error)
    throw error
  }
}

/**
 * Get recovery status for a terminal
 * @param {number} terminalId - Terminal ID
 * @returns {Promise<Object>} Recovery status
 */
export const getRecoveryStatus = async (terminalId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/status/${terminalId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching recovery status:', error)
    throw error
  }
}

/**
 * Get recovery history for a terminal
 * @param {number} terminalId - Terminal ID
 * @param {string} timeRange - Time range (1h, 24h, 7d, 30d)
 * @returns {Promise<Array>} Recovery history
 */
export const getRecoveryHistory = async (terminalId, timeRange = '24h') => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/recovery/history/${terminalId}?timeRange=${timeRange}`
    )
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching recovery history:', error)
    throw error
  }
}

/**
 * Get recovery policies for a site
 * @param {number} siteId - Site ID
 * @returns {Promise<Array>} Recovery policies
 */
export const fetchRecoveryPolicies = async (siteId = 3) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/policies?siteId=${siteId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching recovery policies:', error)
    throw error
  }
}

/**
 * Create a recovery policy
 * @param {Object} policyData - Policy data
 * @param {string} policyData.name - Policy name
 * @param {string} policyData.trigger - Trigger condition
 * @param {string} policyData.action - Recovery action
 * @param {number} policyData.siteId - Site ID
 * @returns {Promise<Object>} Created policy
 */
export const createRecoveryPolicy = async (policyData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/policies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(policyData)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error creating recovery policy:', error)
    throw error
  }
}

/**
 * Update a recovery policy
 * @param {number} policyId - Policy ID
 * @param {Object} updates - Updates to apply
 * @returns {Promise<Object>} Updated policy
 */
export const updateRecoveryPolicy = async (policyId, updates) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/policies/${policyId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error updating recovery policy:', error)
    throw error
  }
}

/**
 * Delete a recovery policy
 * @param {number} policyId - Policy ID
 * @returns {Promise<Object>} Delete result
 */
export const deleteRecoveryPolicy = async (policyId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/policies/${policyId}`, {
      method: 'DELETE'
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error deleting recovery policy:', error)
    throw error
  }
}

/**
 * Enable automatic recovery for a terminal
 * @param {number} terminalId - Terminal ID
 * @returns {Promise<Object>} Enable result
 */
export const enableAutoRecovery = async (terminalId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/auto-recovery/${terminalId}/enable`, {
      method: 'POST'
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error enabling auto recovery:', error)
    throw error
  }
}

/**
 * Disable automatic recovery for a terminal
 * @param {number} terminalId - Terminal ID
 * @returns {Promise<Object>} Disable result
 */
export const disableAutoRecovery = async (terminalId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/auto-recovery/${terminalId}/disable`, {
      method: 'POST'
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error disabling auto recovery:', error)
    throw error
  }
}

/**
 * Get auto recovery status for a terminal
 * @param {number} terminalId - Terminal ID
 * @returns {Promise<Object>} Auto recovery status
 */
export const getAutoRecoveryStatus = async (terminalId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/recovery/auto-recovery/${terminalId}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching auto recovery status:', error)
    throw error
  }
}

export default {
  RECOVERY_ACTIONS,
  RECOVERY_STATUS,
  initiateRecovery,
  restartProcess,
  gracefulShutdown,
  resetDatabasePool,
  clearMemory,
  performFailover,
  getRecoveryStatus,
  getRecoveryHistory,
  fetchRecoveryPolicies,
  createRecoveryPolicy,
  updateRecoveryPolicy,
  deleteRecoveryPolicy,
  enableAutoRecovery,
  disableAutoRecovery,
  getAutoRecoveryStatus
}
