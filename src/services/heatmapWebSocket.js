/**
 * Heatmap WebSocket Service
 * 
 * Manages real-time WebSocket connections for live heatmap data updates
 * with support for multiple subscriptions and automatic reconnection.
 */

export class HeatmapWebSocket {
  constructor(url = null) {
    this.url = url || this.getWebSocketURL()
    this.ws = null
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
    this.subscriptions = new Map()
    this.messageQueue = []
    this.heartbeatInterval = null
    this.heartbeatTimeout = null
    this.listeners = {
      connect: [],
      disconnect: [],
      error: [],
      message: [],
    }
  }

  /**
   * Get WebSocket URL from environment or construct from current location
   */
  getWebSocketURL() {
    if (typeof window === 'undefined') {
      return 'ws://localhost:3000/ws/heatmap'
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    return `${protocol}//${host}/ws/heatmap`
  }

  /**
   * Connect to WebSocket server
   */
  connect() {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url)

        this.ws.onopen = () => {
          console.log('[HeatmapWS] Connected')
          this.isConnected = true
          this.reconnectAttempts = 0
          this.startHeartbeat()
          this.flushMessageQueue()
          this.emit('connect')
          resolve()
        }

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data)
        }

        this.ws.onerror = (error) => {
          console.error('[HeatmapWS] Error:', error)
          this.emit('error', error)
          reject(error)
        }

        this.ws.onclose = () => {
          console.log('[HeatmapWS] Disconnected')
          this.isConnected = false
          this.stopHeartbeat()
          this.emit('disconnect')
          this.attemptReconnect()
        }
      } catch (error) {
        console.error('[HeatmapWS] Connection failed:', error)
        this.emit('error', error)
        reject(error)
      }
    })
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.stopHeartbeat()
    this.isConnected = false
  }

  /**
   * Subscribe to heatmap updates for a specific region
   */
  subscribe(region, callback) {
    const subscriptionId = `${region.state}-${region.county}-${Date.now()}`

    this.subscriptions.set(subscriptionId, {
      region,
      callback,
      active: true,
    })

    // Send subscription message
    this.send({
      type: 'subscribe',
      subscriptionId,
      region,
    })

    // Return unsubscribe function
    return () => this.unsubscribe(subscriptionId)
  }

  /**
   * Unsubscribe from heatmap updates
   */
  unsubscribe(subscriptionId) {
    const subscription = this.subscriptions.get(subscriptionId)
    if (subscription) {
      subscription.active = false
      this.subscriptions.delete(subscriptionId)

      // Send unsubscribe message
      this.send({
        type: 'unsubscribe',
        subscriptionId,
      })
    }
  }

  /**
   * Subscribe to multiple regions
   */
  subscribeMultiple(regions, callback) {
    const subscriptionIds = regions.map(region => {
      const subscriptionId = `${region.state}-${region.county}-${Date.now()}`
      this.subscriptions.set(subscriptionId, {
        region,
        callback,
        active: true,
      })
      return subscriptionId
    })

    // Send batch subscription
    this.send({
      type: 'subscribe-batch',
      subscriptionIds,
      regions,
    })

    // Return unsubscribe function
    return () => {
      subscriptionIds.forEach(id => this.unsubscribe(id))
    }
  }

  /**
   * Request real-time heatmap data
   */
  requestHeatmapData(filters = {}) {
    return new Promise((resolve, reject) => {
      const requestId = `req-${Date.now()}-${Math.random()}`

      const timeout = setTimeout(() => {
        reject(new Error('Heatmap data request timeout'))
      }, 30000)

      const listener = (data) => {
        if (data.requestId === requestId) {
          clearTimeout(timeout)
          this.listeners.message = this.listeners.message.filter(l => l !== listener)
          resolve(data.payload)
        }
      }

      this.listeners.message.push(listener)

      this.send({
        type: 'request-heatmap',
        requestId,
        filters,
      })
    })
  }

  /**
   * Request hotspots data
   */
  requestHotspots(filters = {}) {
    return new Promise((resolve, reject) => {
      const requestId = `hotspots-${Date.now()}-${Math.random()}`

      const timeout = setTimeout(() => {
        reject(new Error('Hotspots request timeout'))
      }, 30000)

      const listener = (data) => {
        if (data.requestId === requestId) {
          clearTimeout(timeout)
          this.listeners.message = this.listeners.message.filter(l => l !== listener)
          resolve(data.payload)
        }
      }

      this.listeners.message.push(listener)

      this.send({
        type: 'request-hotspots',
        requestId,
        filters,
      })
    })
  }

  /**
   * Request geographic clusters
   */
  requestClusters(filters = {}) {
    return new Promise((resolve, reject) => {
      const requestId = `clusters-${Date.now()}-${Math.random()}`

      const timeout = setTimeout(() => {
        reject(new Error('Clusters request timeout'))
      }, 30000)

      const listener = (data) => {
        if (data.requestId === requestId) {
          clearTimeout(timeout)
          this.listeners.message = this.listeners.message.filter(l => l !== listener)
          resolve(data.payload)
        }
      }

      this.listeners.message.push(listener)

      this.send({
        type: 'request-clusters',
        requestId,
        filters,
      })
    })
  }

  /**
   * Send message to server
   */
  send(message) {
    if (!this.isConnected) {
      this.messageQueue.push(message)
      return
    }

    try {
      this.ws.send(JSON.stringify(message))
    } catch (error) {
      console.error('[HeatmapWS] Send error:', error)
      this.messageQueue.push(message)
    }
  }

  /**
   * Handle incoming message
   */
  handleMessage(data) {
    try {
      const message = JSON.parse(data)

      // Handle different message types
      switch (message.type) {
        case 'heatmap-update':
          this.handleHeatmapUpdate(message)
          break
        case 'hotspot-alert':
          this.handleHotspotAlert(message)
          break
        case 'cluster-update':
          this.handleClusterUpdate(message)
          break
        case 'pong':
          this.handlePong()
          break
        default:
          this.emit('message', message)
      }
    } catch (error) {
      console.error('[HeatmapWS] Message parse error:', error)
    }
  }

  /**
   * Handle heatmap update
   */
  handleHeatmapUpdate(message) {
    const subscription = this.subscriptions.get(message.subscriptionId)
    if (subscription && subscription.active) {
      try {
        subscription.callback({
          type: 'update',
          data: message.data,
          timestamp: new Date(message.timestamp),
        })
      } catch (error) {
        console.error('[HeatmapWS] Callback error:', error)
      }
    }
  }

  /**
   * Handle hotspot alert
   */
  handleHotspotAlert(message) {
    this.emit('message', {
      type: 'hotspot-alert',
      alert: message.alert,
      timestamp: new Date(message.timestamp),
    })
  }

  /**
   * Handle cluster update
   */
  handleClusterUpdate(message) {
    this.emit('message', {
      type: 'cluster-update',
      clusters: message.clusters,
      timestamp: new Date(message.timestamp),
    })
  }

  /**
   * Handle pong response
   */
  handlePong() {
    clearTimeout(this.heartbeatTimeout)
  }

  /**
   * Start heartbeat
   */
  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        this.send({ type: 'ping' })

        this.heartbeatTimeout = setTimeout(() => {
          console.warn('[HeatmapWS] Heartbeat timeout, reconnecting...')
          this.disconnect()
          this.connect()
        }, 5000)
      }
    }, 30000)
  }

  /**
   * Stop heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout)
      this.heartbeatTimeout = null
    }
  }

  /**
   * Attempt to reconnect
   */
  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)
      console.log(`[HeatmapWS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`)

      setTimeout(() => {
        this.connect().catch(error => {
          console.error('[HeatmapWS] Reconnection failed:', error)
        })
      }, delay)
    } else {
      console.error('[HeatmapWS] Max reconnection attempts reached')
      this.emit('error', new Error('Max reconnection attempts reached'))
    }
  }

  /**
   * Flush queued messages
   */
  flushMessageQueue() {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift()
      this.send(message)
    }
  }

  /**
   * Add event listener
   */
  on(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback)
    }
  }

  /**
   * Remove event listener
   */
  off(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback)
    }
  }

  /**
   * Emit event
   */
  emit(event, data = null) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error(`[HeatmapWS] Event listener error (${event}):`, error)
        }
      })
    }
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      subscriptionCount: this.subscriptions.size,
      messageQueueLength: this.messageQueue.length,
      reconnectAttempts: this.reconnectAttempts,
    }
  }

  /**
   * Get subscriptions
   */
  getSubscriptions() {
    return Array.from(this.subscriptions.entries()).map(([id, sub]) => ({
      id,
      region: sub.region,
      active: sub.active,
    }))
  }
}

export default HeatmapWebSocket
