/**
 * Crime Statistics Service
 * 
 * Handles fetching, transforming, and caching crime statistics data
 * from the Phase 1 API client and correlating with serial killer data.
 */

import { getAPIDataGovClient } from './apiDataGov.js'

export class CrimeStatisticsService {
  constructor(database, apiClient = null) {
    this.db = database
    // Allow passing in a mock API client for testing
    this.apiClient = apiClient || (process.env.API_DATAGOV_KEY ? getAPIDataGovClient() : null)
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
  }

  /**
   * Get dashboard overview statistics
   */
  async getDashboardOverview(filters = {}) {
    const cacheKey = `overview:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [stats] = await this.db.query(
        `SELECT 
          COUNT(*) as total_crimes,
          AVG(rate) as avg_rate,
          MAX(rate) as max_rate,
          MIN(rate) as min_rate,
          COUNT(DISTINCT state) as states_covered,
          COUNT(DISTINCT crime_type) as crime_types,
          MAX(year) as latest_year,
          MIN(year) as earliest_year
        FROM crime_statistics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}`,
        this.buildParams(filters)
      )

      const result = {
        totalCrimes: stats[0].total_crimes || 0,
        avgRate: parseFloat(stats[0].avg_rate || 0).toFixed(2),
        maxRate: parseFloat(stats[0].max_rate || 0).toFixed(2),
        minRate: parseFloat(stats[0].min_rate || 0).toFixed(2),
        statesCovered: stats[0].states_covered || 0,
        crimeTypes: stats[0].crime_types || 0,
        latestYear: stats[0].latest_year || new Date().getFullYear(),
        earliestYear: stats[0].earliest_year || 2000,
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting dashboard overview:', error.message)
      throw new Error(`Failed to get dashboard overview: ${error.message}`)
    }
  }

  /**
   * Get crime trends over time
   */
  async getCrimeTrends(filters = {}) {
    const cacheKey = `trends:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [trends] = await this.db.query(
        `SELECT 
          year,
          crime_type,
          COUNT(*) as count,
          AVG(rate) as avg_rate,
          SUM(count) as total_count
        FROM crime_statistics
        WHERE 1=1
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY year, crime_type
        ORDER BY year ASC, crime_type ASC`,
        this.buildParams(filters, ['state', 'crimeType'])
      )

      // Transform to time-series format
      const result = this.transformToTimeSeries(trends)

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting crime trends:', error.message)
      throw new Error(`Failed to get crime trends: ${error.message}`)
    }
  }

  /**
   * Get crime statistics by state
   */
  async getCrimeByState(filters = {}) {
    const cacheKey = `by-state:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [states] = await this.db.query(
        `SELECT 
          state,
          COUNT(*) as total_crimes,
          AVG(rate) as avg_rate,
          MAX(rate) as max_rate,
          COUNT(DISTINCT crime_type) as crime_types,
          MAX(year) as latest_year
        FROM crime_statistics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY state
        ORDER BY avg_rate DESC`,
        this.buildParams(filters, ['year', 'crimeType'])
      )

      const result = states.map(state => ({
        state: state.state,
        totalCrimes: state.total_crimes,
        avgRate: parseFloat(state.avg_rate || 0).toFixed(2),
        maxRate: parseFloat(state.max_rate || 0).toFixed(2),
        crimeTypes: state.crime_types,
        latestYear: state.latest_year,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting crime by state:', error.message)
      throw new Error(`Failed to get crime by state: ${error.message}`)
    }
  }

  /**
   * Get crime statistics by type
   */
  async getCrimeByType(filters = {}) {
    const cacheKey = `by-type:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [types] = await this.db.query(
        `SELECT 
          crime_type,
          COUNT(*) as total_crimes,
          AVG(rate) as avg_rate,
          MAX(rate) as max_rate,
          COUNT(DISTINCT state) as states,
          MAX(year) as latest_year
        FROM crime_statistics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
        GROUP BY crime_type
        ORDER BY total_crimes DESC`,
        this.buildParams(filters, ['year', 'state'])
      )

      const result = types.map(type => ({
        crimeType: type.crime_type,
        totalCrimes: type.total_crimes,
        avgRate: parseFloat(type.avg_rate || 0).toFixed(2),
        maxRate: parseFloat(type.max_rate || 0).toFixed(2),
        states: type.states,
        latestYear: type.latest_year,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting crime by type:', error.message)
      throw new Error(`Failed to get crime by type: ${error.message}`)
    }
  }

  /**
   * Get comparison data (serial killers vs general crime)
   */
  async getComparisonData(filters = {}) {
    const cacheKey = `comparison:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Get general crime statistics
      const [generalCrime] = await this.db.query(
        `SELECT 
          AVG(rate) as avg_rate,
          COUNT(*) as total_records
        FROM crime_statistics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}`,
        this.buildParams(filters, ['year', 'state'])
      )

      // Get serial killer data (from CaseCipher database)
      // Note: This table may not exist if CaseCipher module is not installed
      let serialKillerData = [{ total_victims: 0, avg_victim_age: 0 }]
      try {
        const [data] = await this.db.query(
          `SELECT 
            COUNT(*) as total_victims,
            AVG(victim_age) as avg_victim_age
          FROM serial_killer_victims
          WHERE 1=1
            ${filters.year ? 'AND YEAR(crime_date) = ?' : ''}
            ${filters.state ? 'AND state = ?' : ''}`,
          this.buildParams(filters, ['year', 'state'])
        )
        serialKillerData = data
      } catch (err) {
        // Table doesn't exist - use default values
        console.warn('serial_killer_victims table not found, using default values')
      }

      const result = {
        generalCrime: {
          avgRate: parseFloat(generalCrime[0]?.avg_rate || 0).toFixed(2),
          totalRecords: generalCrime[0]?.total_records || 0,
        },
        serialKillers: {
          totalVictims: serialKillerData[0]?.total_victims || 0,
          avgVictimAge: parseFloat(serialKillerData[0]?.avg_victim_age || 0).toFixed(1),
        },
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting comparison data:', error.message)
      throw new Error(`Failed to get comparison data: ${error.message}`)
    }
  }

  /**
   * Get available filters (years, states, crime types)
   */
  async getAvailableFilters() {
    const cacheKey = 'filters'
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [years] = await this.db.query(
        `SELECT DISTINCT year FROM crime_statistics ORDER BY year DESC`
      )

      const [states] = await this.db.query(
        `SELECT DISTINCT state FROM crime_statistics ORDER BY state ASC`
      )

      const [crimeTypes] = await this.db.query(
        `SELECT DISTINCT crime_type FROM crime_statistics ORDER BY crime_type ASC`
      )

      const result = {
        years: years.map(y => y.year),
        states: states.map(s => s.state),
        crimeTypes: crimeTypes.map(c => c.crime_type),
      }

      this.setInCache(cacheKey, result, 86400000) // Cache for 24 hours
      return result
    } catch (error) {
      console.error('Error getting available filters:', error.message)
      throw new Error(`Failed to get available filters: ${error.message}`)
    }
  }

  /**
   * Export data to CSV format
   */
  async exportToCSV(filters = {}) {
    try {
      const [data] = await this.db.query(
        `SELECT 
          state,
          year,
          crime_type,
          count,
          rate,
          source,
          created_at
        FROM crime_statistics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        ORDER BY state, year, crime_type`,
        this.buildParams(filters)
      )

      // Convert to CSV
      const csv = this.convertToCSV(data)
      return csv
    } catch (error) {
      console.error('Error exporting to CSV:', error.message)
      throw new Error(`Failed to export data: ${error.message}`)
    }
  }

  /**
   * Helper: Build query parameters
   */
  buildParams(filters, keys = ['year', 'state', 'crimeType']) {
    const params = []
    if (keys.includes('year') && filters.year) params.push(filters.year)
    if (keys.includes('state') && filters.state) params.push(filters.state)
    if (keys.includes('crimeType') && filters.crimeType) params.push(filters.crimeType)
    return params
  }

  /**
   * Helper: Transform data to time-series format
   */
  transformToTimeSeries(data) {
    const series = {}

    data.forEach(row => {
      if (!series[row.crime_type]) {
        series[row.crime_type] = []
      }
      series[row.crime_type].push({
        year: row.year,
        count: row.count,
        avgRate: parseFloat(row.avg_rate || 0).toFixed(2),
        totalCount: row.total_count,
      })
    })

    return Object.entries(series).map(([crimeType, data]) => ({
      crimeType,
      data,
    }))
  }

  /**
   * Helper: Convert data to CSV
   */
  convertToCSV(data) {
    if (!data || data.length === 0) return ''

    const headers = Object.keys(data[0])
    const csv = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[header]
          // Escape quotes and wrap in quotes if contains comma
          if (typeof value === 'string' && value.includes(',')) {
            return `"${value.replace(/"/g, '""')}"`
          }
          return value
        }).join(',')
      ),
    ].join('\n')

    return csv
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

export default CrimeStatisticsService
