/**
 * AI Listing Optimization Engine Service
 * 
 * Uses AI to analyze successful listings and provide recommendations for
 * title, description, and category optimization. Includes keyword analysis
 * and SEO optimization.
 */

export class AIListingOptimizer {
  constructor(database) {
    this.db = database
    this.cache = new Map()
    this.cacheTTL = 3600000 // 1 hour
    this.keywordDatabase = new Map()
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
   * Optimize listing title
   */
  async optimizeTitle(currentTitle, categoryId, cardDetails = {}) {
    const cacheKey = `title:${currentTitle}:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Analyze current title
      const titleAnalysis = this.analyzeTitleQuality(currentTitle)

      // Get successful titles from category
      const successfulTitles = await this.getSuccessfulTitles(categoryId)

      // Generate optimized title
      const optimizedTitle = this.generateOptimizedTitle(
        currentTitle,
        cardDetails,
        successfulTitles
      )

      // Analyze keywords in optimized title
      const keywords = this.extractKeywords(optimizedTitle)

      const result = {
        currentTitle,
        optimizedTitle,
        improvements: {
          length: optimizedTitle.length,
          keywordCount: keywords.length,
          quality: this.analyzeTitleQuality(optimizedTitle),
        },
        keywords,
        reasoning: this.generateTitleReasoning(currentTitle, optimizedTitle),
        successRate: this.estimateSuccessRate(optimizedTitle, successfulTitles),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error optimizing title:', err)
      throw err
    }
  }

  /**
   * Enhance listing description
   */
  async enhanceDescription(currentDescription, cardDetails = {}, categoryId) {
    const cacheKey = `description:${currentDescription.substring(0, 50)}:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Analyze current description
      const descriptionAnalysis = this.analyzeDescriptionQuality(currentDescription)

      // Get successful descriptions
      const successfulDescriptions = await this.getSuccessfulDescriptions(categoryId)

      // Generate enhanced description
      const enhancedDescription = this.generateEnhancedDescription(
        currentDescription,
        cardDetails,
        successfulDescriptions
      )

      // Extract key points
      const keyPoints = this.extractKeyPoints(enhancedDescription)

      const result = {
        currentDescription,
        enhancedDescription,
        improvements: {
          length: enhancedDescription.length,
          readability: this.calculateReadability(enhancedDescription),
          keyPointCount: keyPoints.length,
          quality: this.analyzeDescriptionQuality(enhancedDescription),
        },
        keyPoints,
        reasoning: this.generateDescriptionReasoning(currentDescription, enhancedDescription),
        successRate: this.estimateSuccessRate(enhancedDescription, successfulDescriptions),
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error enhancing description:', err)
      throw err
    }
  }

  /**
   * Recommend category
   */
  async recommendCategory(cardDetails, currentCategory) {
    try {
      // Extract features from card details
      const features = this.extractCardFeatures(cardDetails)

      // Get all categories
      const [categories] = await this.db.query(
        `SELECT id, name, description FROM categories ORDER BY name ASC`
      )

      // Score each category
      const categoryScores = categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        score: this.calculateCategoryScore(features, cat),
      }))

      // Sort by score
      categoryScores.sort((a, b) => b.score - a.score)

      const result = {
        currentCategory,
        recommendations: categoryScores.slice(0, 5),
        topRecommendation: categoryScores[0],
        reasoning: this.generateCategoryReasoning(features, categoryScores[0]),
        generatedAt: new Date(),
      }

      return result
    } catch (err) {
      console.error('Error recommending category:', err)
      throw err
    }
  }

  /**
   * Analyze keywords
   */
  async analyzeKeywords(title, description = '', categoryId) {
    const cacheKey = `keywords:${title}:${categoryId}`
    const cached = this.getFromCache(cacheKey)
    if (cached) return cached

    try {
      // Extract keywords from title and description
      const titleKeywords = this.extractKeywords(title)
      const descriptionKeywords = this.extractKeywords(description)

      // Get trending keywords in category
      const trendingKeywords = await this.getTrendingKeywords(categoryId)

      // Analyze keyword coverage
      const coverage = this.analyzeKeywordCoverage(
        titleKeywords,
        descriptionKeywords,
        trendingKeywords
      )

      // Get keyword suggestions
      const suggestions = this.generateKeywordSuggestions(
        titleKeywords,
        trendingKeywords
      )

      const result = {
        titleKeywords,
        descriptionKeywords,
        trendingKeywords,
        coverage,
        suggestions,
        analysis: {
          totalKeywords: titleKeywords.length + descriptionKeywords.length,
          uniqueKeywords: new Set([...titleKeywords, ...descriptionKeywords]).size,
          trendingCoverage: coverage.trendingCoverage,
        },
        generatedAt: new Date(),
      }

      this.setInCache(cacheKey, result)
      return result
    } catch (err) {
      console.error('Error analyzing keywords:', err)
      throw err
    }
  }

  /**
   * Get SEO suggestions
   */
  async getSEOSuggestions(title, description = '', categoryId) {
    try {
      // Analyze current SEO
      const seoAnalysis = this.analyzeSEO(title, description)

      // Get SEO best practices for category
      const bestPractices = await this.getSEOBestPractices(categoryId)

      // Generate suggestions
      const suggestions = this.generateSEOSuggestions(seoAnalysis, bestPractices)

      const result = {
        currentAnalysis: seoAnalysis,
        suggestions,
        bestPractices,
        score: this.calculateSEOScore(seoAnalysis),
        recommendations: this.generateSEORecommendations(suggestions),
        generatedAt: new Date(),
      }

      return result
    } catch (err) {
      console.error('Error getting SEO suggestions:', err)
      throw err
    }
  }

  /**
   * Analyze title quality
   */
  analyzeTitleQuality(title) {
    let score = 0
    const issues = []

    // Check length (optimal: 50-80 characters)
    if (title.length < 20) {
      issues.push('Title too short')
    } else if (title.length > 80) {
      issues.push('Title too long')
    } else {
      score += 20
    }

    // Check for keywords
    const keywords = this.extractKeywords(title)
    if (keywords.length >= 3) {
      score += 20
    } else {
      issues.push('Insufficient keywords')
    }

    // Check for brand/model
    if (title.match(/\b(pokemon|magic|yugioh|sports|card)\b/i)) {
      score += 20
    }

    // Check for condition
    if (title.match(/\b(mint|nm|ex|vg|good|fair|poor)\b/i)) {
      score += 20
    }

    // Check for year/set
    if (title.match(/\d{4}|\b(set|edition|series)\b/i)) {
      score += 20
    }

    return {
      score: Math.min(score, 100),
      issues,
      quality: score >= 80 ? 'excellent' : score >= 60 ? 'good' : 'needs improvement',
    }
  }

  /**
   * Analyze description quality
   */
  analyzeDescriptionQuality(description) {
    let score = 0
    const issues = []

    // Check length
    if (description.length < 50) {
      issues.push('Description too short')
    } else if (description.length > 5000) {
      issues.push('Description too long')
    } else {
      score += 25
    }

    // Check for structure
    if (description.includes('\n') || description.includes('•')) {
      score += 25
    } else {
      issues.push('Poor formatting')
    }

    // Check for details
    const detailKeywords = ['condition', 'grade', 'year', 'set', 'edition', 'features']
    const detailCount = detailKeywords.filter(kw => description.toLowerCase().includes(kw)).length
    if (detailCount >= 3) {
      score += 25
    } else {
      issues.push('Missing key details')
    }

    // Check for clarity
    const sentences = description.split(/[.!?]/).length
    if (sentences >= 3) {
      score += 25
    }

    return {
      score: Math.min(score, 100),
      issues,
      quality: score >= 75 ? 'excellent' : score >= 50 ? 'good' : 'needs improvement',
    }
  }

  /**
   * Extract keywords from text
   */
  extractKeywords(text) {
    // Simple keyword extraction - remove common words
    const commonWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    ])

    const words = text.toLowerCase().split(/\s+/)
    return words.filter(w => w.length > 3 && !commonWords.has(w))
  }

  /**
   * Extract card features
   */
  extractCardFeatures(cardDetails) {
    return {
      type: cardDetails.type || 'unknown',
      brand: cardDetails.brand || 'unknown',
      year: cardDetails.year || null,
      condition: cardDetails.condition || 'unknown',
      rarity: cardDetails.rarity || 'unknown',
    }
  }

  /**
   * Calculate category score
   */
  calculateCategoryScore(features, category) {
    let score = 0

    // Match category name with features
    const categoryName = category.name.toLowerCase()
    if (categoryName.includes(features.brand?.toLowerCase())) score += 30
    if (categoryName.includes(features.type?.toLowerCase())) score += 30
    if (categoryName.includes(features.rarity?.toLowerCase())) score += 20
    if (categoryName.includes(features.year?.toString())) score += 20

    return Math.min(score, 100)
  }

  /**
   * Extract key points from description
   */
  extractKeyPoints(description) {
    const lines = description.split('\n').filter(l => l.trim().length > 0)
    return lines.slice(0, 5)
  }

  /**
   * Calculate readability score
   */
  calculateReadability(text) {
    const sentences = text.split(/[.!?]/).length
    const words = text.split(/\s+/).length
    const avgWordsPerSentence = words / sentences

    if (avgWordsPerSentence < 20) return 'excellent'
    if (avgWordsPerSentence < 30) return 'good'
    return 'needs improvement'
  }

  /**
   * Analyze SEO
   */
  analyzeSEO(title, description) {
    return {
      titleLength: title.length,
      descriptionLength: description.length,
      keywordDensity: this.calculateKeywordDensity(title, description),
      hasStructure: description.includes('\n'),
      readability: this.calculateReadability(description),
    }
  }

  /**
   * Calculate keyword density
   */
  calculateKeywordDensity(title, description) {
    const keywords = this.extractKeywords(title)
    const text = (title + ' ' + description).toLowerCase()
    const totalWords = text.split(/\s+/).length

    let density = 0
    keywords.forEach(kw => {
      const count = (text.match(new RegExp(kw, 'g')) || []).length
      density += (count / totalWords) * 100
    })

    return density.toFixed(2)
  }

  /**
   * Calculate SEO score
   */
  calculateSEOScore(analysis) {
    let score = 0

    if (analysis.titleLength >= 50 && analysis.titleLength <= 80) score += 25
    if (analysis.descriptionLength >= 100 && analysis.descriptionLength <= 5000) score += 25
    if (parseFloat(analysis.keywordDensity) >= 1 && parseFloat(analysis.keywordDensity) <= 5) score += 25
    if (analysis.hasStructure) score += 25

    return score
  }

  /**
   * Get successful titles from category
   */
  async getSuccessfulTitles(categoryId) {
    try {
      const [titles] = await this.db.query(
        `SELECT title, sales_count FROM listings
        WHERE category_id = ? AND status = 'sold'
        ORDER BY sales_count DESC
        LIMIT 10`,
        [categoryId]
      )
      return titles || []
    } catch (err) {
      console.error('Error getting successful titles:', err)
      return []
    }
  }

  /**
   * Get successful descriptions
   */
  async getSuccessfulDescriptions(categoryId) {
    try {
      const [descriptions] = await this.db.query(
        `SELECT description, sales_count FROM listings
        WHERE category_id = ? AND status = 'sold'
        ORDER BY sales_count DESC
        LIMIT 10`,
        [categoryId]
      )
      return descriptions || []
    } catch (err) {
      console.error('Error getting successful descriptions:', err)
      return []
    }
  }

  /**
   * Get trending keywords
   */
  async getTrendingKeywords(categoryId) {
    try {
      const [keywords] = await this.db.query(
        `SELECT keyword, search_count FROM trending_keywords
        WHERE category_id = ? AND date > DATE_SUB(NOW(), INTERVAL 7 DAY)
        ORDER BY search_count DESC
        LIMIT 20`,
        [categoryId]
      )
      return keywords || []
    } catch (err) {
      console.error('Error getting trending keywords:', err)
      return []
    }
  }

  /**
   * Get SEO best practices
   */
  async getSEOBestPractices(categoryId) {
    return {
      titleLength: '50-80 characters',
      descriptionLength: '100-5000 characters',
      keywordDensity: '1-5%',
      structure: 'Use bullet points or line breaks',
      keywords: 'Include 3-5 relevant keywords',
    }
  }

  /**
   * Generate optimized title
   */
  generateOptimizedTitle(currentTitle, cardDetails, successfulTitles) {
    // Simple optimization - add key details if missing
    let optimized = currentTitle

    if (cardDetails.year && !optimized.includes(cardDetails.year)) {
      optimized = `${cardDetails.year} ${optimized}`
    }

    if (cardDetails.condition && !optimized.toLowerCase().includes(cardDetails.condition)) {
      optimized = `${optimized} - ${cardDetails.condition}`
    }

    return optimized.substring(0, 80)
  }

  /**
   * Generate enhanced description
   */
  generateEnhancedDescription(currentDescription, cardDetails, successfulDescriptions) {
    let enhanced = currentDescription

    // Add structure if missing
    if (!enhanced.includes('\n')) {
      enhanced = enhanced.replace(/\. /g, '.\n')
    }

    // Add key details
    if (cardDetails.condition) {
      enhanced = `Condition: ${cardDetails.condition}\n\n${enhanced}`
    }

    return enhanced
  }

  /**
   * Generate title reasoning
   */
  generateTitleReasoning(current, optimized) {
    if (current === optimized) {
      return 'Current title is already well-optimized'
    }
    return `Optimized title includes key details for better searchability and conversion`
  }

  /**
   * Generate description reasoning
   */
  generateDescriptionReasoning(current, enhanced) {
    if (current === enhanced) {
      return 'Current description is already well-structured'
    }
    return 'Enhanced description improves readability and includes key details'
  }

  /**
   * Generate category reasoning
   */
  generateCategoryReasoning(features, recommendation) {
    return `Recommended category matches card type (${features.type}) and brand (${features.brand})`
  }

  /**
   * Analyze keyword coverage
   */
  analyzeKeywordCoverage(titleKeywords, descriptionKeywords, trendingKeywords) {
    const allKeywords = new Set([...titleKeywords, ...descriptionKeywords])
    const trendingSet = new Set(trendingKeywords.map(k => k.keyword?.toLowerCase()))

    const covered = Array.from(allKeywords).filter(k => trendingSet.has(k.toLowerCase())).length
    const coverage = trendingKeywords.length > 0 ? (covered / trendingKeywords.length) * 100 : 0

    return {
      trendingCoverage: coverage.toFixed(1),
      missingTrending: Array.from(trendingSet).slice(0, 5),
    }
  }

  /**
   * Generate keyword suggestions
   */
  generateKeywordSuggestions(currentKeywords, trendingKeywords) {
    const trending = trendingKeywords.map(k => k.keyword)
    const missing = trending.filter(k => !currentKeywords.includes(k))
    return missing.slice(0, 5)
  }

  /**
   * Generate SEO suggestions
   */
  generateSEOSuggestions(analysis, bestPractices) {
    const suggestions = []

    if (analysis.titleLength < 50 || analysis.titleLength > 80) {
      suggestions.push(`Adjust title length to ${bestPractices.titleLength}`)
    }

    if (analysis.descriptionLength < 100 || analysis.descriptionLength > 5000) {
      suggestions.push(`Adjust description length to ${bestPractices.descriptionLength}`)
    }

    if (!analysis.hasStructure) {
      suggestions.push('Add structure with bullet points or line breaks')
    }

    return suggestions
  }

  /**
   * Generate SEO recommendations
   */
  generateSEORecommendations(suggestions) {
    return suggestions.map((s, i) => ({
      priority: i === 0 ? 'high' : 'medium',
      suggestion: s,
    }))
  }

  /**
   * Estimate success rate
   */
  estimateSuccessRate(text, successfulExamples) {
    if (successfulExamples.length === 0) return 0.5

    // Simple similarity-based estimation
    const textKeywords = this.extractKeywords(text)
    const avgSimilarity = successfulExamples.reduce((sum, example) => {
      const exampleKeywords = this.extractKeywords(example.title || example.description || '')
      const common = textKeywords.filter(k => exampleKeywords.includes(k)).length
      return sum + (common / Math.max(textKeywords.length, exampleKeywords.length))
    }, 0) / successfulExamples.length

    return Math.min(avgSimilarity, 1)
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

export default AIListingOptimizer
