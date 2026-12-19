/**
 * Demographics Service
 * 
 * Handles fetching, transforming, and analyzing victim demographic data
 * with support for statistical analysis and trend identification.
 */

export class DemographicsService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
  }

  /**
   * Get victim demographics overview
   */
  async getDemographicsOverview(filters = {}) {
    const cacheKey = `demographics-overview:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [overview] = await this.db.query(
        `SELECT 
          COUNT(*) as total_victims,
          AVG(age) as avg_age,
          MIN(age) as min_age,
          MAX(age) as max_age,
          COUNT(DISTINCT gender) as gender_types,
          COUNT(DISTINCT race) as race_types,
          COUNT(DISTINCT crime_type) as crime_types,
          MAX(year) as latest_year,
          MIN(year) as earliest_year
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}`,
        this.buildParams(filters)
      )

      const result = {
        totalVictims: overview[0].total_victims || 0,
        avgAge: parseFloat(overview[0].avg_age || 0).toFixed(1),
        minAge: overview[0].min_age || 0,
        maxAge: overview[0].max_age || 0,
        genderTypes: overview[0].gender_types || 0,
        raceTypes: overview[0].race_types || 0,
        crimeTypes: overview[0].crime_types || 0,
        latestYear: overview[0].latest_year || new Date().getFullYear(),
        earliestYear: overview[0].earliest_year || 2000,
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting demographics overview:', error.message)
      throw new Error(`Failed to get demographics overview: ${error.message}`)
    }
  }

  /**
   * Get victim demographics by age group
   */
  async getVictimsByAgeGroup(filters = {}) {
    const cacheKey = `demographics-age:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          CASE 
            WHEN age < 13 THEN 'Child (0-12)'
            WHEN age < 18 THEN 'Teen (13-17)'
            WHEN age < 25 THEN 'Young Adult (18-24)'
            WHEN age < 35 THEN 'Adult (25-34)'
            WHEN age < 50 THEN 'Middle Age (35-49)'
            WHEN age < 65 THEN 'Senior (50-64)'
            ELSE 'Elderly (65+)'
          END as age_group,
          COUNT(*) as count,
          AVG(age) as avg_age,
          COUNT(DISTINCT gender) as gender_types,
          COUNT(DISTINCT crime_type) as crime_types
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY age_group
        ORDER BY CASE 
          WHEN age_group = 'Child (0-12)' THEN 1
          WHEN age_group = 'Teen (13-17)' THEN 2
          WHEN age_group = 'Young Adult (18-24)' THEN 3
          WHEN age_group = 'Adult (25-34)' THEN 4
          WHEN age_group = 'Middle Age (35-49)' THEN 5
          WHEN age_group = 'Senior (50-64)' THEN 6
          ELSE 7
        END`,
        this.buildParams(filters)
      )

      const result = data.map(row => ({
        ageGroup: row.age_group,
        count: row.count,
        percentage: 0, // Will be calculated after
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
        genderTypes: row.gender_types,
        crimeTypes: row.crime_types,
      }))

      // Calculate percentages
      const total = result.reduce((sum, r) => sum + r.count, 0)
      result.forEach(r => {
        r.percentage = ((r.count / total) * 100).toFixed(1)
      })

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting victims by age group:', error.message)
      throw new Error(`Failed to get victims by age group: ${error.message}`)
    }
  }

  /**
   * Get victim demographics by gender
   */
  async getVictimsByGender(filters = {}) {
    const cacheKey = `demographics-gender:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          gender,
          COUNT(*) as count,
          AVG(age) as avg_age,
          MIN(age) as min_age,
          MAX(age) as max_age,
          COUNT(DISTINCT race) as race_types,
          COUNT(DISTINCT crime_type) as crime_types
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY gender
        ORDER BY count DESC`,
        this.buildParams(filters)
      )

      const total = data.reduce((sum, row) => sum + row.count, 0)

      const result = data.map(row => ({
        gender: row.gender || 'Unknown',
        count: row.count,
        percentage: ((row.count / total) * 100).toFixed(1),
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
        minAge: row.min_age,
        maxAge: row.max_age,
        raceTypes: row.race_types,
        crimeTypes: row.crime_types,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting victims by gender:', error.message)
      throw new Error(`Failed to get victims by gender: ${error.message}`)
    }
  }

  /**
   * Get victim demographics by race/ethnicity
   */
  async getVictimsByRace(filters = {}) {
    const cacheKey = `demographics-race:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          race,
          COUNT(*) as count,
          AVG(age) as avg_age,
          COUNT(DISTINCT gender) as gender_types,
          COUNT(DISTINCT crime_type) as crime_types,
          COUNT(DISTINCT state) as states
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY race
        ORDER BY count DESC`,
        this.buildParams(filters)
      )

      const total = data.reduce((sum, row) => sum + row.count, 0)

      const result = data.map(row => ({
        race: row.race || 'Unknown',
        count: row.count,
        percentage: ((row.count / total) * 100).toFixed(1),
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
        genderTypes: row.gender_types,
        crimeTypes: row.crime_types,
        states: row.states,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting victims by race:', error.message)
      throw new Error(`Failed to get victims by race: ${error.message}`)
    }
  }

  /**
   * Get victim demographics by crime type
   */
  async getVictimsByCrimeType(filters = {}) {
    const cacheKey = `demographics-crime-type:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          crime_type,
          COUNT(*) as count,
          AVG(age) as avg_age,
          COUNT(DISTINCT gender) as gender_types,
          COUNT(DISTINCT race) as race_types,
          COUNT(DISTINCT state) as states
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
        GROUP BY crime_type
        ORDER BY count DESC`,
        this.buildParams(filters, ['year', 'state'])
      )

      const total = data.reduce((sum, row) => sum + row.count, 0)

      const result = data.map(row => ({
        crimeType: row.crime_type,
        count: row.count,
        percentage: ((row.count / total) * 100).toFixed(1),
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
        genderTypes: row.gender_types,
        raceTypes: row.race_types,
        states: row.states,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting victims by crime type:', error.message)
      throw new Error(`Failed to get victims by crime type: ${error.message}`)
    }
  }

  /**
   * Get victim demographics by state
   */
  async getVictimsByState(filters = {}) {
    const cacheKey = `demographics-state:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          state,
          COUNT(*) as count,
          AVG(age) as avg_age,
          COUNT(DISTINCT gender) as gender_types,
          COUNT(DISTINCT race) as race_types,
          COUNT(DISTINCT crime_type) as crime_types
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY state
        ORDER BY count DESC`,
        this.buildParams(filters, ['year', 'crimeType'])
      )

      const result = data.map(row => ({
        state: row.state,
        count: row.count,
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
        genderTypes: row.gender_types,
        raceTypes: row.race_types,
        crimeTypes: row.crime_types,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting victims by state:', error.message)
      throw new Error(`Failed to get victims by state: ${error.message}`)
    }
  }

  /**
   * Get demographic trends over time
   */
  async getDemographicTrends(filters = {}) {
    const cacheKey = `demographics-trends:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [data] = await this.db.query(
        `SELECT 
          year,
          COUNT(*) as count,
          AVG(age) as avg_age,
          COUNT(DISTINCT gender) as gender_types,
          COUNT(DISTINCT race) as race_types
        FROM victim_demographics
        WHERE 1=1
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY year
        ORDER BY year ASC`,
        this.buildParams(filters, ['state', 'crimeType'])
      )

      const result = data.map(row => ({
        year: row.year,
        count: row.count,
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
        genderTypes: row.gender_types,
        raceTypes: row.race_types,
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting demographic trends:', error.message)
      throw new Error(`Failed to get demographic trends: ${error.message}`)
    }
  }

  /**
   * Get demographic cross-tabulation (e.g., age by gender)
   */
  async getDemographicCrosstab(dimension1, dimension2, filters = {}) {
    const cacheKey = `demographics-crosstab:${dimension1}-${dimension2}-${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const dimensionMap = {
        age_group: `CASE 
          WHEN age < 13 THEN 'Child (0-12)'
          WHEN age < 18 THEN 'Teen (13-17)'
          WHEN age < 25 THEN 'Young Adult (18-24)'
          WHEN age < 35 THEN 'Adult (25-34)'
          WHEN age < 50 THEN 'Middle Age (35-49)'
          WHEN age < 65 THEN 'Senior (50-64)'
          ELSE 'Elderly (65+)'
        END`,
        gender: 'gender',
        race: 'race',
        crime_type: 'crime_type',
        state: 'state',
      }

      const dim1 = dimensionMap[dimension1] || dimension1
      const dim2 = dimensionMap[dimension2] || dimension2

      const [data] = await this.db.query(
        `SELECT 
          ${dim1} as dimension1,
          ${dim2} as dimension2,
          COUNT(*) as count,
          AVG(age) as avg_age
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        GROUP BY dimension1, dimension2
        ORDER BY count DESC`,
        this.buildParams(filters)
      )

      const result = data.map(row => ({
        dimension1: row.dimension1 || 'Unknown',
        dimension2: row.dimension2 || 'Unknown',
        count: row.count,
        avgAge: parseFloat(row.avg_age || 0).toFixed(1),
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error getting demographic crosstab:', error.message)
      throw new Error(`Failed to get demographic crosstab: ${error.message}`)
    }
  }

  /**
   * Get available demographic filters
   */
  async getAvailableFilters() {
    const cacheKey = 'demographics-filters'
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [years] = await this.db.query(
        `SELECT DISTINCT year FROM victim_demographics ORDER BY year DESC`
      )

      const [states] = await this.db.query(
        `SELECT DISTINCT state FROM victim_demographics ORDER BY state ASC`
      )

      const [crimeTypes] = await this.db.query(
        `SELECT DISTINCT crime_type FROM victim_demographics ORDER BY crime_type ASC`
      )

      const [genders] = await this.db.query(
        `SELECT DISTINCT gender FROM victim_demographics WHERE gender IS NOT NULL ORDER BY gender ASC`
      )

      const [races] = await this.db.query(
        `SELECT DISTINCT race FROM victim_demographics WHERE race IS NOT NULL ORDER BY race ASC`
      )

      const result = {
        years: years.map(y => y.year),
        states: states.map(s => s.state),
        crimeTypes: crimeTypes.map(c => c.crime_type),
        genders: genders.map(g => g.gender),
        races: races.map(r => r.race),
      }

      this.setInCache(cacheKey, result, 86400000) // Cache for 24 hours
      return result
    } catch (error) {
      console.error('Error getting available filters:', error.message)
      throw new Error(`Failed to get available filters: ${error.message}`)
    }
  }

  /**
   * Export demographics data to CSV
   */
  async exportToCSV(filters = {}) {
    try {
      const [data] = await this.db.query(
        `SELECT 
          state,
          year,
          crime_type,
          age,
          gender,
          race,
          created_at
        FROM victim_demographics
        WHERE 1=1
          ${filters.year ? 'AND year = ?' : ''}
          ${filters.state ? 'AND state = ?' : ''}
          ${filters.crimeType ? 'AND crime_type = ?' : ''}
        ORDER BY state, year, crime_type`,
        this.buildParams(filters)
      )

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

export default DemographicsService
