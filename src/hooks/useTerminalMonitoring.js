/**
 * useTerminalMonitoring Hook
 * Provides real-time terminal monitoring with WebSocket support
 * 
 * Task 737, 747: Real-time health monitoring and infrastructure
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { fetchTerminalHealth, connectToMonitoringStream, disconnectFromMonitoringStream } from '../services/monitoringApi'

export const useTerminalMonitoring = (siteId = 3, options = {}) => {
  const {
    autoRefresh = true,
    refreshInterval = 5000,
    useWebSocket = false,
    onHealthUpdate = null,
    onError = null
  } = options

  const [terminals, setTerminals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdate, setLastUpdate] = useState(null)
  const wsRef = useRef(null)
  const refreshTimerRef = useRef(null)

  // Load terminal health data
  const loadHealth = useCallback(async () => {
    try {
      setLoading(true)
      const data = await fetchTerminalHealth(siteId)
      setTerminals(data)
      setLastUpdate(new Date())
      setError(null)
      if (onHealthUpdate) onHealthUpdate(data)
    } catch (err) {
      const errorMsg = err.message || 'Failed to load terminal health'
      setError(errorMsg)
      if (onError) onError(err)
    } finally {
      setLoading(false)
    }
  }, [siteId, onHealthUpdate, onError])

  // Setup WebSocket connection
  useEffect(() => {
    if (!useWebSocket) return

    wsRef.current = connectToMonitoringStream(
      siteId,
      (data) => {
        if (data.type === 'health_update') {
          setTerminals(prev =>
            prev.map(t => t.id === data.terminalId ? { ...t, ...data.metrics } : t)
          )
          setLastUpdate(new Date())
          if (onHealthUpdate) onHealthUpdate(data)
        }
      },
      (error) => {
        setError('WebSocket connection error')
        if (onError) onError(error)
      }
    )

    return () => {
      if (wsRef.current) {
        disconnectFromMonitoringStream(wsRef.current)
      }
    }
  }, [useWebSocket, siteId, onHealthUpdate, onError])

  // Setup auto-refresh polling
  useEffect(() => {
    if (!autoRefresh || useWebSocket) return

    loadHealth()
    refreshTimerRef.current = setInterval(loadHealth, refreshInterval)

    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
      }
    }
  }, [autoRefresh, refreshInterval, useWebSocket, loadHealth])

  // Initial load
  useEffect(() => {
    loadHealth()
  }, [siteId, loadHealth])

  return {
    terminals,
    loading,
    error,
    lastUpdate,
    refresh: loadHealth,
    setTerminals
  }
}

export default useTerminalMonitoring
