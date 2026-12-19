/**
 * Heatmap Service
 * 
 * Handles fetching, transforming, and caching geographic crime heatmap data
 * with support for real-time updates and spatial analysis.
 */

export class HeatmapService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 1800000 // 30 minutes for heatmap data
    this.spatialCache = new Map()
    this.heatmapUpdateListeners = []
  }

  /**
   * Get heatmap data for a geographic region
   * Returns data in format suitable for mapping libraries (Leaflet, Mapbox, etc.)
   */
  async getHeatmapData(filters = {}) {
    const cacheKey = `heatmap:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          state,
          county,
          latitude,
          longitude,
          crime_count,
          crime_rate,
          crime_type,
          year,
          population,
          SQRT(POWER(latitude - ?, 2) + POWER(longitude - ?, 2)) as distance
        FROM crime_heatmap_data
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
          ${filters.radius ? 'AND SQRT(POWER(latitude - ?, 2) + POWER(longitude - ?, 2)) <= ?' : ''}
        ORDER BY crime_rate DESC
        LIMIT 10000`,
        this.buildHeatmapParams(filters)
      )

      // Transform to heatmap format
      const heatmapPoints = data.map(row => ({
        lat: parseFloat(row.latitude),
        lng: parseFloat(row.longitude),
        intensity: this.calculateIntensity(row.crime_rate, row.crime_count),
        value: row.crime_count,
        rate: parseFloat(row.crime_rate || 0).toFixed(2),
        location: `${row.county}, ${row.state}`,
        crimeType: row.crime_type,
        year: row.year,
        population: row.population,
      }))

      const result = {
        points: heatmapPoints,
        bounds: this.calculateBounds(heatmapPoints),
        center: this.calculateCenter(heatmapPoints),
        stats: this.calculateHeatmapStats(heatmapPoints),
        timestamp: new Date().toISOString(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting heatmap data:', error.message)
      throw new Error(`Failed to get heatmap data: ${error.message}`)
    }
  }

  /**
   * Get heatmap data for a specific geographic region (bounding box)
   */
  async getHeatmapByBounds(bounds, filters = {}) {
    const cacheKey = `heatmap-bounds:${JSON.stringify({ bounds, filters })}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          state,
          county,
          latitude,
          longitude,
          crime_count,
          crime_rate,
          crime_type,
          year,
          population
        FROM crime_heatmap_data
        WHERE latitude BETWEEN ? AND ?
          AND longitude BETWEEN ? AND ?
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        ORDER BY crime_rate DESC`,
        this.buildBoundsParams(bounds, filters)
      )

      const heatmapPoints = data.map(row => ({
        lat: parseFloat(row.latitude),
        lng: parseFloat(row.longitude),
        intensity: this.calculateIntensity(row.crime_rate, row.crime_count),
        value: row.crime_count,
        rate: parseFloat(row.crime_rate || 0).toFixed(2),
        location: `${row.county}, ${row.state}`,
        crimeType: row.crime_type,
        year: row.year,
        population: row.population,
      }))

      const result = {
        points: heatmapPoints,
        bounds,
        stats: this.calculateHeatmapStats(heatmapPoints),
        timestamp: new Date().toISOString(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting heatmap by bounds:', error.message)
      throw new Error(`Failed to get heatmap by bounds: ${error.message}`)
    }
  }

  /**
   * Get hotspots (high-crime areas)
   */
  async getHotspots(filters = {}) {
    const cacheKey = `hotspots:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [hotspots] = await this.db.query(
        `SELECT 
          state,
          county,
          latitude,
          longitude,
          crime_count,
          crime_rate,
          crime_type,
          year,
          population,
          RANK() OVER (ORDER BY crime_rate DESC) as rank
        FROM crime_heatmap_data
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        HAVING RANK() <= 100
        ORDER BY crime_rate DESC`,
        this.buildHeatmapParams(filters, ['year', 'state', 'crimeType'])
      )

      const result = hotspots.map((spot, idx) => ({
        rank: idx + 1,
        location: `${spot.county}, ${spot.state}`,
        latitude: parseFloat(spot.latitude),
        longitude: parseFloat(spot.longitude),
        crimeCount: spot.crime_count,
        crimeRate: parseFloat(spot.crime_rate || 0).toFixed(2),
        crimeType: spot.crime_type,
        year: spot.year,
        population: spot.population,
        riskLevel: this.calculateRiskLevel(spot.crime_rate),
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting hotspots:', error.message)
      throw new Error(`Failed to get hotspots: ${error.message}`)
    }
  }

  /**
   * Get crime density by region
   */
  async getCrimeDensity(filters = {}) {
    const cacheKey = `density:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [density] = await this.db.query(
        `SELECT 
          state,
          county,
          COUNT(*) as incident_count,
          AVG(crime_rate) as avg_rate,
          MAX(crime_rate) as max_rate,
          MIN(crime_rate) as min_rate,
          SUM(crime_count) as total_crimes,
          AVG(population) as avg_population
        FROM crime_heatmap_data
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY state, county
        ORDER BY avg_rate DESC`,
        this.buildHeatmapParams(filters, ['year', 'state', 'crimeType'])
      )

      const result = density.map(row => ({
        state: row.state,
        county: row.county,
        incidentCount: row.incident_count,
        avgRate: parseFloat(row.avg_rate || 0).toFixed(2),
        maxRate: parseFloat(row.max_rate || 0).toFixed(2),
        minRate: parseFloat(row.min_rate || 0).toFixed(2),
        totalCrimes: row.total_crimes,
        avgPopulation: Math.round(row.avg_population || 0),
        densityLevel: this.calculateDensityLevel(row.avg_rate),
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting crime density:', error.message)
      throw new Error(`Failed to get crime density: ${error.message}`)
    }
  }

  /**
   * Get geographic clusters
   */
  async getGeographicClusters(filters = {}) {
    const cacheKey = `clusters:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Get all points
      const [points] = await this.db.query(
        `SELECT 
          latitude,
          longitude,
          crime_count,
          crime_rate,
          state,
          county
        FROM crime_heatmap_data
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}`,
        this.buildHeatmapParams(filters, ['year', 'state', 'crimeType'])
      )

      // Perform clustering using K-means algorithm
      const clusters = this.performKMeansClustering(points, 5)

      const result = clusters.map((cluster, idx) => ({
        clusterId: idx,
        center: cluster.center,
        points: cluster.points.length,
        avgCrimeRate: parseFloat(cluster.avgCrimeRate).toFixed(2),
        maxCrimeRate: parseFloat(cluster.maxCrimeRate).toFixed(2),
        locations: cluster.locations,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting geographic clusters:', error.message)
      throw new Error(`Failed to get geographic clusters: ${error.message}`)
    }
  }

  /**
   * Get heatmap statistics
   */
  async getHeatmapStats(filters = {}) {
    const cacheKey = `stats:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [stats] = await this.db.query(
        `SELECT 
          COUNT(*) as total_locations,
          AVG(crime_rate) as avg_rate,
          MAX(crime_rate) as max_rate,
          MIN(crime_rate) as min_rate,
          STDDEV(crime_rate) as std_dev,
          SUM(crime_count) as total_crimes,
          COUNT(DISTINCT state) as states,
          COUNT(DISTINCT county) as counties
        FROM crime_heatmap_data
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}`,
        this.buildHeatmapParams(filters, ['year', 'state', 'crimeType'])
      )

      const result = {
        totalLocations: stats[0].total_locations || 0,
        avgRate: parseFloat(stats[0].avg_rate || 0).toFixed(2),
        maxRate: parseFloat(stats[0].max_rate || 0).toFixed(2),
        minRate: parseFloat(stats[0].min_rate || 0).toFixed(2),
        stdDev: parseFloat(stats[0].std_dev || 0).toFixed(2),
        totalCrimes: stats[0].total_crimes || 0,
        states: stats[0].states || 0,
        counties: stats[0].counties || 0,
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting heatmap stats:', error.message)
      throw new Error(`Failed to get heatmap stats: ${error.message}`)
    }
  }

  /**
   * Get available geographic filters
   */
  async getGeographicFilters() {
    const cacheKey = 'geo-filters'
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [years] = await this.db.query(
        `SELECT DISTINCT year FROM crime_heatmap_data ORDER BY year DESC`
      )

      const [states] = await this.db.query(
        `SELECT DISTINCT state FROM crime_heatmap_data ORDER BY state ASC`
      )

      const [crimeTypes] = await this.db.query(
        `SELECT DISTINCT crime_type FROM crime_heatmap_data ORDER BY crime_type ASC`
      )

      const result = {
        years: years.map(y => y.year),
        states: states.map(s => s.state),
        crimeTypes: crimeTypes.map(c => c.crime_type),
      }

      this.setInCache(cacheKey, result, 86400000) // Cache for 24 hours
      return result
    } catch (error) {
      console.error('Error getting geographic filters:', error.message)
      throw new Error(`Failed to get geographic filters: ${error.message}`)
    }
  }

  /**
   * Export heatmap data to GeoJSON format
   */
  async exportToGeoJSON(filters = {}) {
    try {
      const heatmapData = await this.getHeatmapData(filters)

      const features = heatmapData.points.map(point => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [point.lng, point.lat],
        },
        properties: {
          intensity: point.intensity,
          value: point.value,
          rate: point.rate,
          location: point.location,
          crimeType: point.crimeType,
          year: point.year,
          population: point.population,
        },
      }))

      const geojson = {
        type: 'FeatureCollection',
        features,
      }

      return JSON.stringify(geojson, null, 2)
    } catch (error) {
      console.error('Error exporting to GeoJSON:', error.message)
      throw new Error(`Failed to export to GeoJSON: ${error.message}`)
    }
  }

  /**
   * Subscribe to heatmap updates
   */
  subscribeToUpdates(callback) {
    this.heatmapUpdateListeners.push(callback)
    return () => {
      this.heatmapUpdateListeners = this.heatmapUpdateListeners.filter(cb => cb !== callback)
    }
  }

  /**
   * Notify subscribers of updates
   */
  notifyUpdates(data) {
    this.heatmapUpdateListeners.forEach(callback => {
      try {
        callback(data)
      } catch (error) {
        console.error('Error in heatmap update callback:', error)
      }
    })
  }

  /**
   * Helper: Calculate intensity for heatmap visualization
   */
  calculateIntensity(crimeRate, crimeCount) {
    // Normalize to 0-1 range
    const rateNormalized = Math.min(crimeRate / 1000, 1)
    const countNormalized = Math.min(crimeCount / 10000, 1)
    return (rateNormalized * 0.6 + countNormalized * 0.4).toFixed(2)
  }

  /**
   * Helper: Calculate risk level
   */
  calculateRiskLevel(crimeRate) {
    if (crimeRate > 500) return 'Critical'
    if (crimeRate > 300) return 'High'
    if (crimeRate > 150) return 'Medium'
    if (crimeRate > 50) return 'Low'
    return 'Minimal'
  }

  /**
   * Helper: Calculate density level
   */
  calculateDensityLevel(avgRate) {
    if (avgRate > 400) return 'Very High'
    if (avgRate > 250) return 'High'
    if (avgRate > 100) return 'Medium'
    if (avgRate > 30) return 'Low'
    return 'Very Low'
  }

  /**
   * Helper: Calculate bounds from points
   */
  calculateBounds(points) {
    if (points.length === 0) return null

    const lats = points.map(p => p.lat)
    const lngs = points.map(p => p.lng)

    return {
      north: Math.max(...lats),
      south: Math.min(...lats),
      east: Math.max(...lngs),
      west: Math.min(...lngs),
    }
  }

  /**
   * Helper: Calculate center from points
   */
  calculateCenter(points) {
    if (points.length === 0) return null

    const avgLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length
    const avgLng = points.reduce((sum, p) => sum + p.lng, 0) / points.length

    return { lat: avgLat, lng: avgLng }
  }

  /**
   * Helper: Calculate heatmap statistics
   */
  calculateHeatmapStats(points) {
    if (points.length === 0) return {}

    const intensities = points.map(p => parseFloat(p.intensity))
    const rates = points.map(p => parseFloat(p.rate))

    return {
      pointCount: points.length,
      avgIntensity: (intensities.reduce((a, b) => a + b, 0) / intensities.length).toFixed(2),
      maxIntensity: Math.max(...intensities).toFixed(2),
      minIntensity: Math.min(...intensities).toFixed(2),
      avgRate: (rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2),
      maxRate: Math.max(...rates).toFixed(2),
      minRate: Math.min(...rates).toFixed(2),
    }
  }

  /**
   * Helper: Perform K-means clustering
   */
  performKMeansClustering(points, k = 5) {
    if (points.length === 0) return []

    // Initialize centroids randomly
    let centroids = []
    for (let i = 0; i < k; i++) {
      const randomPoint = points[Math.floor(Math.random() * points.length)]
      centroids.push({
        lat: randomPoint.latitude,
        lng: randomPoint.longitude,
      })
    }

    // K-means iterations
    for (let iteration = 0; iteration < 10; iteration++) {
      // Assign points to nearest centroid
      const clusters = centroids.map(() => [])
      points.forEach(point => {
        let minDist = Infinity
        let nearestCluster = 0
        centroids.forEach((centroid, idx) => {
          const dist = Math.sqrt(
            Math.pow(point.latitude - centroid.lat, 2) +
            Math.pow(point.longitude - centroid.lng, 2)
          )
          if (dist < minDist) {
            minDist = dist
            nearestCluster = idx
          }
        })
        clusters[nearestCluster].push(point)
      })

      // Update centroids
      centroids = clusters.map(cluster => {
        if (cluster.length === 0) return centroids[0]
        const avgLat = cluster.reduce((sum, p) => sum + p.latitude, 0) / cluster.length
        const avgLng = cluster.reduce((sum, p) => sum + p.longitude, 0) / cluster.length
        return { lat: avgLat, lng: avgLng }
      })
    }

    // Final assignment
    const clusters = centroids.map(() => [])
    points.forEach(point => {
      let minDist = Infinity
      let nearestCluster = 0
      centroids.forEach((centroid, idx) => {
        const dist = Math.sqrt(
          Math.pow(point.latitude - centroid.lat, 2) +
          Math.pow(point.longitude - centroid.lng, 2)
        )
        if (dist < minDist) {
          minDist = dist
          nearestCluster = idx
        }
      })
      clusters[nearestCluster].push(point)
    })

    return clusters.map((cluster, idx) => ({
      center: centroids[idx],
      points: cluster,
      avgCrimeRate: cluster.reduce((sum, p) => sum + p.crime_rate, 0) / cluster.length,
      maxCrimeRate: Math.max(...cluster.map(p => p.crime_rate)),
      locations: cluster.map(p => `${p.county}, ${p.state}`).slice(0, 5),
    }))
  }

  /**
   * Helper: Build heatmap query parameters
   */
  buildHeatmapParams(filters, keys = ['year', 'state', 'crimeType']) {
    const params = []
    if (keys.includes('year') && filters.year) params.push(filters.year)
    if (keys.includes('state') && filters.state) params.push(filters.state)
    if (keys.includes('crimeType') && filters.crimeType) params.push(filters.crimeType)
    return params
  }

  /**
   * Helper: Build bounds query parameters
   */
  buildBoundsParams(bounds, filters) {
    const params = [
      bounds.south,
      bounds.north,
      bounds.west,
      bounds.east,
    ]
    if (filters.year) params.push(filters.year)
    if (filters.state) params.push(filters.state)
    if (filters.crimeType) params.push(filters.crimeType)
    return params
  }

  /**
   * Helper: Get from cache
   */
  getFromCache(key) {
    const item = this.cache.get(key)
    if (!item) return null
    if (item.expiresAt < Date.now()) {
      this.cache.delete(key)
      return null
    }
    return item.data
  }

  /**
   * Helper: Set in cache
   */
  setInCache(key, data, ttl = this.cacheTTL) {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttl,
    })
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear()
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      items: Array.from(this.cache.keys()),
    }
  }
}

export default HeatmapService
