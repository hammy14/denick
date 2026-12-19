/**
 * Serial Killer Pattern Recognition & Profiling Service
 * 
 * Analyzes behavioral patterns, victim selection, geographic patterns,
 * temporal patterns, and generates behavioral profiles with risk assessment.
 * Includes similarity scoring and case clustering.
 */

export class SerialKillerPatternService {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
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
      ttl: this.cacheTTL,
      items: Array.from(this.cache.keys()),
    }
  }

  /**
   * Analyze behavioral patterns of serial killers
   */
  async analyzeBehavioralPatterns(killerId = null, filters = {}) {
    const cacheKey = `behavioral:${killerId}:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [patterns] = await this.db.query(
        `SELECT 
          sk.id,
          sk.name,
          sk.modus_operandi,
          sk.victim_selection,
          sk.disposal_method,
          sk.torture_indicators,
          sk.sexual_motivation,
          sk.organized_level,
          COUNT(v.id) as victim_count,
          AVG(v.age) as avg_victim_age,
          COUNT(DISTINCT v.gender) as gender_diversity
        FROM serial_killers sk
        LEFT JOIN victims v ON sk.id = v.killer_id
        WHERE 1=1
          ${killerId ? 'AND sk.id = ?' : ''}
        GROUP BY sk.id
        ORDER BY victim_count DESC`,
        killerId ? [killerId] : []
      )

      if (!patterns || patterns.length === 0) {
        return {
          patterns: [],
          message: 'No behavioral patterns found',
        }
      }

      const result = patterns.map(p => ({
        killerId: p.id,
        name: p.name,
        modusOperandi: p.modus_operandi,
        victimSelection: p.victim_selection,
        disposalMethod: p.disposal_method,
        tortureIndicators: p.torture_indicators,
        sexualMotivation: p.sexual_motivation === 1,
        organizedLevel: p.organized_level,
        victimCount: p.victim_count || 0,
        avgVictimAge: parseFloat((p.avg_victim_age || 0).toFixed(1)),
        genderDiversity: p.gender_diversity || 0,
        behavioralProfile: this.generateBehavioralProfile(p),
      }))

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error analyzing behavioral patterns:', error.message)
      throw new Error(`Failed to analyze behavioral patterns: ${error.message}`)
    }
  }

  /**
   * Identify victim selection patterns
   */
  async identifyVictimPatterns(killerId = null, filters = {}) {
    const cacheKey = `victim-patterns:${killerId}:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [victims] = await this.db.query(
        `SELECT 
          v.id,
          v.name,
          v.age,
          v.gender,
          v.race,
          v.occupation,
          v.location,
          v.date_found,
          v.cause_of_death,
          sk.name as killer_name
        FROM victims v
        JOIN serial_killers sk ON v.killer_id = sk.id
        WHERE 1=1
          ${killerId ? 'AND sk.id = ?' : ''}
        ORDER BY v.date_found ASC`,
        killerId ? [killerId] : []
      )

      if (!victims || victims.length === 0) {
        return {
          patterns: [],
          statistics: {},
          message: 'No victim data found',
        }
      }

      // Analyze patterns
      const ageGroups = this.groupByAge(victims)
      const genderDistribution = this.groupByProperty(victims, 'gender')
      const raceDistribution = this.groupByProperty(victims, 'race')
      const occupationDistribution = this.groupByProperty(victims, 'occupation')
      const locationDistribution = this.groupByProperty(victims, 'location')

      const result = {
        victims: victims.map(v => ({
          id: v.id,
          name: v.name,
          age: v.age,
          gender: v.gender,
          race: v.race,
          occupation: v.occupation,
          location: v.location,
          dateFound: v.date_found,
          causeOfDeath: v.cause_of_death,
        })),
        patterns: {
          ageGroups,
          genderDistribution,
          raceDistribution,
          occupationDistribution,
          locationDistribution,
        },
        statistics: {
          totalVictims: victims.length,
          avgAge: parseFloat((victims.reduce((sum, v) => sum + (v.age || 0), 0) / victims.length).toFixed(1)),
          ageRange: {
            min: Math.min(...victims.map(v => v.age || 0)),
            max: Math.max(...victims.map(v => v.age || 0)),
          },
          mostCommonGender: this.getMostCommon(genderDistribution),
          mostCommonRace: this.getMostCommon(raceDistribution),
          mostCommonLocation: this.getMostCommon(locationDistribution),
        },
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error identifying victim patterns:', error.message)
      throw new Error(`Failed to identify victim patterns: ${error.message}`)
    }
  }

  /**
   * Analyze geographic patterns
   */
  async analyzeGeographicPatterns(killerId = null, filters = {}) {
    const cacheKey = `geographic:${killerId}:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [locations] = await this.db.query(
        `SELECT 
          v.location,
          v.latitude,
          v.longitude,
          COUNT(*) as victim_count,
          sk.id as killer_id,
          sk.name as killer_name
        FROM victims v
        JOIN serial_killers sk ON v.killer_id = sk.id
        WHERE 1=1
          ${killerId ? 'AND sk.id = ?' : ''}
          AND v.latitude IS NOT NULL
          AND v.longitude IS NOT NULL
        GROUP BY v.location, v.latitude, v.longitude, sk.id
        ORDER BY victim_count DESC`,
        killerId ? [killerId] : []
      )

      if (!locations || locations.length === 0) {
        return {
          locations: [],
          heatmap: [],
          message: 'No geographic data found',
        }
      }

      // Calculate geographic center and radius
      const center = this.calculateGeographicCenter(locations)
      const radius = this.calculateGeographicRadius(locations, center)

      const result = {
        locations: locations.map(l => ({
          location: l.location,
          latitude: parseFloat(l.latitude),
          longitude: parseFloat(l.longitude),
          victimCount: l.victim_count,
          killerId: l.killer_id,
          killerName: l.killer_name,
        })),
        center,
        radius: parseFloat(radius.toFixed(2)),
        coverage: {
          totalLocations: locations.length,
          totalVictims: locations.reduce((sum, l) => sum + l.victim_count, 0),
          avgVictimsPerLocation: parseFloat((locations.reduce((sum, l) => sum + l.victim_count, 0) / locations.length).toFixed(2)),
        },
        heatmap: this.generateHeatmapData(locations),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error analyzing geographic patterns:', error.message)
      throw new Error(`Failed to analyze geographic patterns: ${error.message}`)
    }
  }

  /**
   * Detect temporal patterns
   */
  async detectTemporalPatterns(killerId = null, filters = {}) {
    const cacheKey = `temporal:${killerId}:${JSON.stringify(filters)}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      const [timeline] = await this.db.query(
        `SELECT 
          v.date_found,
          YEAR(v.date_found) as year,
          MONTH(v.date_found) as month,
          DAYOFWEEK(v.date_found) as day_of_week,
          COUNT(*) as victim_count,
          sk.id as killer_id,
          sk.name as killer_name
        FROM victims v
        JOIN serial_killers sk ON v.killer_id = sk.id
        WHERE 1=1
          ${killerId ? 'AND sk.id = ?' : ''}
          AND v.date_found IS NOT NULL
        GROUP BY YEAR(v.date_found), MONTH(v.date_found), DAYOFWEEK(v.date_found), sk.id
        ORDER BY v.date_found ASC`,
        killerId ? [killerId] : []
      )

      if (!timeline || timeline.length === 0) {
        return {
          timeline: [],
          patterns: {},
          message: 'No temporal data found',
        }
      }

      // Analyze temporal patterns
      const monthlyDistribution = this.groupByProperty(timeline, 'month')
      const dayOfWeekDistribution = this.groupByProperty(timeline, 'day_of_week')
      const yearlyDistribution = this.groupByProperty(timeline, 'year')

      // Calculate inter-event intervals
      const sortedTimeline = timeline.sort((a, b) => new Date(a.date_found) - new Date(b.date_found))
      const intervals = []
      for (let i = 1; i < sortedTimeline.length; i++) {
        const prev = new Date(sortedTimeline[i - 1].date_found)
        const curr = new Date(sortedTimeline[i].date_found)
        intervals.push({
          days: Math.floor((curr - prev) / (1000 * 60 * 60 * 24)),
          from: sortedTimeline[i - 1].date_found,
          to: sortedTimeline[i].date_found,
        })
      }

      const result = {
        timeline: timeline.map(t => ({
          dateFound: t.date_found,
          year: t.year,
          month: t.month,
          dayOfWeek: t.day_of_week,
          victimCount: t.victim_count,
        })),
        patterns: {
          monthlyDistribution,
          dayOfWeekDistribution,
          yearlyDistribution,
        },
        intervals: {
          data: intervals,
          avgDays: parseFloat((intervals.reduce((sum, i) => sum + i.days, 0) / intervals.length).toFixed(1)),
          minDays: Math.min(...intervals.map(i => i.days)),
          maxDays: Math.max(...intervals.map(i => i.days)),
        },
        activeYears: {
          start: Math.min(...yearlyDistribution.map(y => y.value)),
          end: Math.max(...yearlyDistribution.map(y => y.value)),
          duration: Math.max(...yearlyDistribution.map(y => y.value)) - Math.min(...yearlyDistribution.map(y => y.value)) + 1,
        },
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (error) {
      console.error('Error detecting temporal patterns:', error.message)
      throw new Error(`Failed to detect temporal patterns: ${error.message}`)
    }
  }

  /**
   * Calculate similarity score between cases
   */
  async calculateSimilarityScore(killerId1, killerId2) {
    try {
      const [killer1] = await this.db.query(
        'SELECT * FROM serial_killers WHERE id = ?',
        [killerId1]
      )
      const [killer2] = await this.db.query(
        'SELECT * FROM serial_killers WHERE id = ?',
        [killerId2]
      )

      if (!killer1 || !killer1[0] || !killer2 || !killer2[0]) {
        return { score: 0, message: 'One or both killers not found' }
      }

      const k1 = killer1[0]
      const k2 = killer2[0]

      let score = 0
      const factors = {}

      // Compare behavioral factors
      if (k1.modus_operandi === k2.modus_operandi) {
        score += 25
        factors.modusOperandi = 25
      }

      if (k1.victim_selection === k2.victim_selection) {
        score += 20
        factors.victimSelection = 20
      }

      if (k1.disposal_method === k2.disposal_method) {
        score += 20
        factors.disposalMethod = 20
      }

      if (k1.organized_level === k2.organized_level) {
        score += 15
        factors.organizedLevel = 15
      }

      if (k1.sexual_motivation === k2.sexual_motivation) {
        score += 10
        factors.sexualMotivation = 10
      }

      if (k1.torture_indicators === k2.torture_indicators) {
        score += 10
        factors.tortureIndicators = 10
      }

      return {
        score: parseFloat((score / 100).toFixed(3)),
        factors,
        killer1: { id: k1.id, name: k1.name },
        killer2: { id: k2.id, name: k2.name },
      }
    } catch (error) {
      console.error('Error calculating similarity score:', error.message)
      throw new Error(`Failed to calculate similarity score: ${error.message}`)
    }
  }

  /**
   * Find similar cases
   */
  async findSimilarCases(killerId, threshold = 0.6) {
    try {
      const [allKillers] = await this.db.query(
        'SELECT id FROM serial_killers WHERE id != ?',
        [killerId]
      )

      if (!allKillers || allKillers.length === 0) {
        return { similar: [], message: 'No other cases to compare' }
      }

      const similarities = []
      for (const killer of allKillers) {
        const sim = await this.calculateSimilarityScore(killerId, killer.id)
        if (sim.score >= threshold) {
          similarities.push(sim)
        }
      }

      return {
        similar: similarities.sort((a, b) => b.score - a.score),
        threshold,
        count: similarities.length,
      }
    } catch (error) {
      console.error('Error finding similar cases:', error.message)
      throw new Error(`Failed to find similar cases: ${error.message}`)
    }
  }

  /**
   * Generate behavioral profile
   */
  async generateBehavioralProfile(killerId) {
    try {
      const [killer] = await this.db.query(
        'SELECT * FROM serial_killers WHERE id = ?',
        [killerId]
      )

      if (!killer || !killer[0]) {
        return { message: 'Killer not found' }
      }

      const k = killer[0]
      const victimData = await this.identifyVictimPatterns(killerId)
      const geoData = await this.analyzeGeographicPatterns(killerId)
      const tempData = await this.detectTemporalPatterns(killerId)

      const profile = {
        killerId: k.id,
        name: k.name,
        demographics: {
          age: k.age,
          gender: k.gender,
          race: k.race,
          birthPlace: k.birth_place,
        },
        behavior: {
          modusOperandi: k.modus_operandi,
          victimSelection: k.victim_selection,
          disposalMethod: k.disposal_method,
          tortureIndicators: k.torture_indicators,
          sexualMotivation: k.sexual_motivation === 1,
          organizedLevel: k.organized_level,
        },
        victimProfile: victimData.statistics || {},
        geographicProfile: {
          center: geoData.center,
          radius: geoData.radius,
          coverage: geoData.coverage,
        },
        temporalProfile: {
          activeYears: tempData.activeYears,
          avgIntervalDays: tempData.intervals.avgDays,
        },
        psychologicalProfile: this.generatePsychologicalProfile(k),
      }

      return profile
    } catch (error) {
      console.error('Error generating behavioral profile:', error.message)
      throw new Error(`Failed to generate behavioral profile: ${error.message}`)
    }
  }

  /**
   * Assess risk level
   */
  async assessRiskLevel(killerId) {
    try {
      const profile = await this.generateBehavioralProfile(killerId)
      const victimData = await this.identifyVictimPatterns(killerId)

      let riskScore = 0
      const factors = {}

      // Victim count (0-25 points)
      const victimCount = victimData.statistics.totalVictims || 0
      if (victimCount > 20) {
        riskScore += 25
        factors.victimCount = { score: 25, reason: 'High victim count (>20)' }
      } else if (victimCount > 10) {
        riskScore += 20
        factors.victimCount = { score: 20, reason: 'Moderate victim count (10-20)' }
      } else if (victimCount > 5) {
        riskScore += 15
        factors.victimCount = { score: 15, reason: 'Low victim count (5-10)' }
      }

      // Organized level (0-20 points)
      if (profile.behavior.organizedLevel >= 8) {
        riskScore += 20
        factors.organized = { score: 20, reason: 'Highly organized' }
      } else if (profile.behavior.organizedLevel >= 5) {
        riskScore += 15
        factors.organized = { score: 15, reason: 'Moderately organized' }
      }

      // Sexual motivation (0-15 points)
      if (profile.behavior.sexualMotivation) {
        riskScore += 15
        factors.sexual = { score: 15, reason: 'Sexual motivation present' }
      }

      // Torture indicators (0-15 points)
      if (profile.behavior.tortureIndicators) {
        riskScore += 15
        factors.torture = { score: 15, reason: 'Torture indicators present' }
      }

      // Geographic range (0-15 points)
      if (profile.geographicProfile.radius > 100) {
        riskScore += 15
        factors.geographic = { score: 15, reason: 'Large geographic range' }
      } else if (profile.geographicProfile.radius > 50) {
        riskScore += 10
        factors.geographic = { score: 10, reason: 'Moderate geographic range' }
      }

      // Temporal pattern (0-10 points)
      if (profile.temporalProfile.avgIntervalDays < 30) {
        riskScore += 10
        factors.temporal = { score: 10, reason: 'Frequent killings' }
      }

      const riskLevel = riskScore >= 80 ? 'critical' : riskScore >= 60 ? 'high' : riskScore >= 40 ? 'moderate' : 'low'

      return {
        killerId,
        riskScore: parseFloat((riskScore / 100).toFixed(3)),
        riskLevel,
        factors,
        assessment: this.generateRiskAssessment(riskLevel, riskScore),
      }
    } catch (error) {
      console.error('Error assessing risk level:', error.message)
      throw new Error(`Failed to assess risk level: ${error.message}`)
    }
  }

  /**
   * Helper: Generate psychological profile
   */
  generatePsychologicalProfile(killer) {
    const profile = {
      psychopathyIndicators: [],
      motivationType: [],
      controlLevel: killer.organized_level || 5,
    }

    if (killer.sexual_motivation) {
      profile.motivationType.push('sexual')
    }
    if (killer.torture_indicators) {
      profile.psychopathyIndicators.push('sadism')
    }

    return profile
  }

  /**
   * Helper: Generate risk assessment text
   */
  generateRiskAssessment(level, score) {
    const assessments = {
      critical: 'Extremely dangerous. High victim count, organized approach, and multiple risk factors present.',
      high: 'Very dangerous. Significant victim count and organized behavior indicate serious threat.',
      moderate: 'Dangerous. Moderate victim count and some organized behavior.',
      low: 'Lower threat level. Limited victim count or disorganized approach.',
    }
    return assessments[level] || 'Unable to assess'
  }

  /**
   * Helper: Group by age
   */
  groupByAge(victims) {
    const groups = {
      '0-18': 0,
      '19-30': 0,
      '31-50': 0,
      '51+': 0,
    }

    victims.forEach(v => {
      const age = v.age || 0
      if (age <= 18) groups['0-18']++
      else if (age <= 30) groups['19-30']++
      else if (age <= 50) groups['31-50']++
      else groups['51+']++
    })

    return groups
  }

  /**
   * Helper: Group by property
   */
  groupByProperty(items, property) {
    const groups = {}
    items.forEach(item => {
      const value = item[property] || 'unknown'
      groups[value] = (groups[value] || 0) + item.victim_count || 1
    })

    return Object.entries(groups).map(([key, count]) => ({
      value: key,
      count,
      percentage: parseFloat(((count / items.length) * 100).toFixed(1)),
    }))
  }

  /**
   * Helper: Get most common
   */
  getMostCommon(distribution) {
    if (!distribution || distribution.length === 0) return null
    return distribution.reduce((max, item) => (item.count > max.count ? item : max)).value
  }

  /**
   * Helper: Calculate geographic center
   */
  calculateGeographicCenter(locations) {
    const avgLat = locations.reduce((sum, l) => sum + parseFloat(l.latitude), 0) / locations.length
    const avgLon = locations.reduce((sum, l) => sum + parseFloat(l.longitude), 0) / locations.length

    return {
      latitude: parseFloat(avgLat.toFixed(4)),
      longitude: parseFloat(avgLon.toFixed(4)),
    }
  }

  /**
   * Helper: Calculate geographic radius
   */
  calculateGeographicRadius(locations, center) {
    const distances = locations.map(l => {
      const lat1 = parseFloat(l.latitude)
      const lon1 = parseFloat(l.longitude)
      const lat2 = center.latitude
      const lon2 = center.longitude

      const R = 3959 // Earth radius in miles
      const dLat = ((lat2 - lat1) * Math.PI) / 180
      const dLon = ((lon2 - lon1) * Math.PI) / 180
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
      return R * c
    })

    return Math.max(...distances)
  }

  /**
   * Helper: Generate heatmap data
   */
  generateHeatmapData(locations) {
    return locations.map(l => ({
      latitude: parseFloat(l.latitude),
      longitude: parseFloat(l.longitude),
      intensity: Math.min(l.victim_count / 10, 1),
      victimCount: l.victim_count,
    }))
  }
}

export default SerialKillerPatternService
