/**
 * Page Title and Meta Description Optimization
 * Generates SEO-optimized titles and descriptions
 * Best practices:
 * - Titles: 50-60 characters (optimal for search results)
 * - Meta Descriptions: 150-160 characters (optimal for search results)
 */

/**
 * Title Templates by Page Type
 * Includes primary keyword and brand name
 */
export const TITLE_TEMPLATES = {
  home: 'CardSparky - Sports Card Portfolio Tracker & Price Guide',
  mycards: 'My Cards - Track Your Sports Card Collection | CardSparky',
  learn: 'Learn - Sports Card Collecting Guide | CardSparky',
  research: 'Research - Sports Card Prices & Market Data | CardSparky',
  blog: 'Blog - Sports Card Tips & Collecting Guides | CardSparky',
  'blog-post': '{title} | CardSparky Blog',
  'card-detail': '{player} {year} Card - Price & Details | CardSparky',
  search: '{query} - Sports Cards | CardSparky',
  notfound: 'Page Not Found | CardSparky',
}

/**
 * Meta Description Templates by Page Type
 * Includes call-to-action and primary keyword
 */
export const META_DESCRIPTION_TEMPLATES = {
  home: 'Track your sports card collection, monitor prices, and discover investment opportunities. Free portfolio tracker for baseball, basketball, football, and more.',
  mycards: 'Manage your sports card portfolio with real-time price tracking. Monitor collection value, organize by sport, and track your investment performance.',
  learn: 'Learn sports card collecting from beginner to expert. Guides on grading, storage, authentication, and investment strategies for all collectors.',
  research: 'Research sports card prices and market trends. Compare values across grading companies and find the best deals on your favorite cards.',
  blog: 'Discover sports card collecting tips, investment strategies, and market analysis. Expert guides for beginners and experienced collectors.',
  'blog-post': '{excerpt}',
  'card-detail': '{player} {year} {card} - Current price: ${price}. View market trends, grading info, and similar cards on CardSparky.',
  search: 'Search results for "{query}" - Find sports cards, prices, and collecting information on CardSparky.',
  notfound: 'The page you\'re looking for doesn\'t exist. Explore our sports card tracker, guides, and research tools.',
}

/**
 * Generate optimized page title
 * @param {string} pageType - Type of page (home, mycards, blog-post, etc.)
 * @param {object} data - Data to interpolate into template
 * @returns {string} Optimized title (50-60 chars)
 */
export function generateTitle(pageType, data = {}) {
  let title = TITLE_TEMPLATES[pageType] || TITLE_TEMPLATES.home

  // Replace template variables
  Object.keys(data).forEach(key => {
    title = title.replace(`{${key}}`, data[key])
  })

  // Ensure title is within optimal length
  if (title.length > 60) {
    title = title.substring(0, 57) + '...'
  }

  return title
}

/**
 * Generate optimized meta description
 * @param {string} pageType - Type of page
 * @param {object} data - Data to interpolate into template
 * @returns {string} Optimized meta description (150-160 chars)
 */
export function generateMetaDescription(pageType, data = {}) {
  let description = META_DESCRIPTION_TEMPLATES[pageType] || META_DESCRIPTION_TEMPLATES.home

  // Replace template variables
  Object.keys(data).forEach(key => {
    description = description.replace(`{${key}}`, data[key])
  })

  // Ensure description is within optimal length
  if (description.length > 160) {
    description = description.substring(0, 157) + '...'
  } else if (description.length < 120) {
    // Warn if too short (less than 120 chars)
    console.warn(`Meta description is short (${description.length} chars): ${description}`)
  }

  return description
}

/**
 * Generate both title and meta description
 * @param {string} pageType - Type of page
 * @param {object} data - Data to interpolate
 * @returns {object} Object with title and description
 */
export function generatePageMeta(pageType, data = {}) {
  return {
    title: generateTitle(pageType, data),
    description: generateMetaDescription(pageType, data),
  }
}

/**
 * Optimize title for specific keywords
 * Ensures primary keyword appears in title
 * @param {string} title - Original title
 * @param {string} primaryKeyword - Primary keyword to include
 * @returns {string} Optimized title with keyword
 */
export function optimizeTitleWithKeyword(title, primaryKeyword) {
  // If keyword already in title, return as-is
  if (title.toLowerCase().includes(primaryKeyword.toLowerCase())) {
    return title
  }

  // Add keyword at the beginning if space allows
  const newTitle = `${primaryKeyword} - ${title}`
  if (newTitle.length <= 60) {
    return newTitle
  }

  // Otherwise, replace generic terms with keyword
  const genericTerms = ['Guide', 'Tips', 'Info', 'Help', 'Learn']
  for (const term of genericTerms) {
    if (title.includes(term)) {
      return title.replace(term, primaryKeyword)
    }
  }

  return title
}

/**
 * Optimize description for specific keywords
 * Ensures primary keyword appears in description
 * @param {string} description - Original description
 * @param {string} primaryKeyword - Primary keyword to include
 * @returns {string} Optimized description with keyword
 */
export function optimizeDescriptionWithKeyword(description, primaryKeyword) {
  // If keyword already in description, return as-is
  if (description.toLowerCase().includes(primaryKeyword.toLowerCase())) {
    return description
  }

  // Add keyword at the beginning
  const newDescription = `${primaryKeyword}: ${description}`
  if (newDescription.length <= 160) {
    return newDescription
  }

  // Otherwise, truncate and add keyword
  const truncated = description.substring(0, 140)
  return `${primaryKeyword}: ${truncated}...`
}

/**
 * Validate title and description
 * Returns warnings if not optimal
 * @param {string} title - Title to validate
 * @param {string} description - Description to validate
 * @returns {object} Validation results with warnings
 */
export function validateMeta(title, description) {
  const warnings = []

  // Title validation
  if (title.length < 30) {
    warnings.push('Title is too short (< 30 chars). Aim for 50-60 chars.')
  } else if (title.length > 60) {
    warnings.push('Title is too long (> 60 chars). Will be truncated in search results.')
  }

  // Description validation
  if (description.length < 120) {
    warnings.push('Meta description is too short (< 120 chars). Aim for 150-160 chars.')
  } else if (description.length > 160) {
    warnings.push('Meta description is too long (> 160 chars). Will be truncated in search results.')
  }

  // Check for keyword presence
  if (!title.includes('Card') && !title.includes('card')) {
    warnings.push('Title should include primary keyword (e.g., "Card", "Sports Card")')
  }

  if (!description.includes('Card') && !description.includes('card')) {
    warnings.push('Description should include primary keyword (e.g., "Card", "Sports Card")')
  }

  return {
    isValid: warnings.length === 0,
    warnings,
    titleLength: title.length,
    descriptionLength: description.length,
  }
}

/**
 * Get SEO score for title and description
 * Returns score 0-100
 * @param {string} title - Title to score
 * @param {string} description - Description to score
 * @returns {number} SEO score
 */
export function calculateSEOScore(title, description) {
  let score = 100
  const validation = validateMeta(title, description)

  // Deduct points for warnings
  score -= validation.warnings.length * 10

  // Bonus for optimal length
  if (title.length >= 50 && title.length <= 60) {
    score += 5
  }
  if (description.length >= 150 && description.length <= 160) {
    score += 5
  }

  return Math.max(0, Math.min(100, score))
}

/**
 * Generate meta tags object for React Helmet
 * @param {string} pageType - Type of page
 * @param {object} data - Data to interpolate
 * @returns {object} Meta tags object
 */
export function generateMetaTags(pageType, data = {}) {
  const meta = generatePageMeta(pageType, data)
  return {
    title: meta.title,
    meta: [
      {
        name: 'description',
        content: meta.description,
      },
      {
        name: 'og:title',
        content: meta.title,
      },
      {
        name: 'og:description',
        content: meta.description,
      },
      {
        name: 'twitter:title',
        content: meta.title,
      },
      {
        name: 'twitter:description',
        content: meta.description,
      },
    ],
  }
}

export default {
  TITLE_TEMPLATES,
  META_DESCRIPTION_TEMPLATES,
  generateTitle,
  generateMetaDescription,
  generatePageMeta,
  optimizeTitleWithKeyword,
  optimizeDescriptionWithKeyword,
  validateMeta,
  calculateSEOScore,
  generateMetaTags,
}
