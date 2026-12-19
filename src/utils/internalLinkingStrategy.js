/**
 * Internal Linking Strategy
 * Implements breadcrumb navigation and related content suggestions
 * Improves SEO through strategic internal linking
 */

/**
 * Site Structure for Breadcrumb Navigation
 * Defines parent-child relationships
 */
export const SITE_STRUCTURE = {
  '/': {
    label: 'Home',
    parent: null,
    children: ['mycards', 'learn', 'research', 'blog'],
  },
  '/mycards': {
    label: 'My Cards',
    parent: '/',
    children: ['mycards/summary', 'mycards/individual'],
    keywords: ['portfolio', 'collection', 'tracker'],
  },
  '/mycards/summary': {
    label: 'Collection Summary',
    parent: '/mycards',
    children: [],
    keywords: ['summary', 'overview', 'statistics'],
  },
  '/mycards/individual': {
    label: 'Individual Cards',
    parent: '/mycards',
    children: [],
    keywords: ['cards', 'inventory', 'details'],
  },
  '/learn': {
    label: 'Learn',
    parent: '/',
    children: ['learn/getting-started', 'learn/grading', 'learn/storage'],
    keywords: ['guide', 'tutorial', 'education'],
  },
  '/learn/getting-started': {
    label: 'Getting Started',
    parent: '/learn',
    children: [],
    keywords: ['beginner', 'start', 'basics'],
  },
  '/learn/grading': {
    label: 'Card Grading',
    parent: '/learn',
    children: [],
    keywords: ['grading', 'authentication', 'quality'],
  },
  '/learn/storage': {
    label: 'Storage & Protection',
    parent: '/learn',
    children: [],
    keywords: ['storage', 'protection', 'preservation'],
  },
  '/research': {
    label: 'Research',
    parent: '/',
    children: ['research/prices', 'research/trends'],
    keywords: ['research', 'data', 'analysis'],
  },
  '/research/prices': {
    label: 'Price Guide',
    parent: '/research',
    children: [],
    keywords: ['prices', 'values', 'market'],
  },
  '/research/trends': {
    label: 'Market Trends',
    parent: '/research',
    children: [],
    keywords: ['trends', 'analysis', 'forecast'],
  },
  '/blog': {
    label: 'Blog',
    parent: '/',
    children: [
      'blog/getting-started',
      'blog/grading-comparison',
      'blog/rookie-cards',
      'blog/storage-guide',
      'blog/where-to-buy',
      'blog/market-trends',
    ],
    keywords: ['blog', 'articles', 'news'],
  },
  '/blog/getting-started': {
    label: 'Getting Started with Sports Cards',
    parent: '/blog',
    children: [],
    keywords: ['beginner', 'guide', 'start'],
  },
  '/blog/grading-comparison': {
    label: 'Card Grading Companies Comparison',
    parent: '/blog',
    children: [],
    keywords: ['grading', 'comparison', 'PSA', 'BGS'],
  },
  '/blog/rookie-cards': {
    label: 'Rookie Cards Investment Guide',
    parent: '/blog',
    children: [],
    keywords: ['rookie', 'investment', 'value'],
  },
  '/blog/storage-guide': {
    label: 'How to Store Sports Cards',
    parent: '/blog',
    children: [],
    keywords: ['storage', 'protection', 'preservation'],
  },
  '/blog/where-to-buy': {
    label: 'Where to Buy Sports Cards',
    parent: '/blog',
    children: [],
    keywords: ['buy', 'purchase', 'retailers'],
  },
  '/blog/market-trends': {
    label: 'Sports Card Market Trends 2025',
    parent: '/blog',
    children: [],
    keywords: ['trends', 'market', 'analysis'],
  },
}

/**
 * Related Content Mapping
 * Suggests related pages for internal linking
 */
export const RELATED_CONTENT = {
  '/mycards': [
    { path: '/learn/getting-started', reason: 'Learn collecting basics' },
    { path: '/research/prices', reason: 'Check card prices' },
    { path: '/blog/storage-guide', reason: 'Learn storage tips' },
  ],
  '/mycards/summary': [
    { path: '/mycards/individual', reason: 'View individual cards' },
    { path: '/research/trends', reason: 'Analyze market trends' },
    { path: '/blog/market-trends', reason: 'Read market analysis' },
  ],
  '/mycards/individual': [
    { path: '/mycards/summary', reason: 'Back to collection summary' },
    { path: '/research/prices', reason: 'Compare prices' },
    { path: '/learn/grading', reason: 'Learn about grading' },
  ],
  '/learn': [
    { path: '/blog/getting-started', reason: 'Read beginner guide' },
    { path: '/blog/storage-guide', reason: 'Storage tips' },
    { path: '/mycards', reason: 'Start tracking your collection' },
  ],
  '/learn/getting-started': [
    { path: '/learn/grading', reason: 'Learn about grading' },
    { path: '/learn/storage', reason: 'Learn storage tips' },
    { path: '/blog/getting-started', reason: 'Read full guide' },
  ],
  '/learn/grading': [
    { path: '/learn/getting-started', reason: 'Back to basics' },
    { path: '/blog/grading-comparison', reason: 'Compare grading companies' },
    { path: '/research/prices', reason: 'Check graded card prices' },
  ],
  '/learn/storage': [
    { path: '/learn/getting-started', reason: 'Back to basics' },
    { path: '/blog/storage-guide', reason: 'Read detailed guide' },
    { path: '/mycards', reason: 'Organize your collection' },
  ],
  '/research': [
    { path: '/research/prices', reason: 'View price guide' },
    { path: '/research/trends', reason: 'Analyze trends' },
    { path: '/blog/market-trends', reason: 'Read market analysis' },
  ],
  '/research/prices': [
    { path: '/research/trends', reason: 'View market trends' },
    { path: '/mycards', reason: 'Track your collection' },
    { path: '/blog/where-to-buy', reason: 'Find where to buy' },
  ],
  '/research/trends': [
    { path: '/research/prices', reason: 'Check current prices' },
    { path: '/blog/market-trends', reason: 'Read detailed analysis' },
    { path: '/blog/rookie-cards', reason: 'Rookie card trends' },
  ],
  '/blog': [
    { path: '/blog/getting-started', reason: 'Getting started guide' },
    { path: '/blog/market-trends', reason: 'Latest market trends' },
    { path: '/mycards', reason: 'Start tracking cards' },
  ],
  '/blog/getting-started': [
    { path: '/learn/getting-started', reason: 'Detailed learning guide' },
    { path: '/blog/storage-guide', reason: 'Storage tips' },
    { path: '/mycards', reason: 'Start your collection' },
  ],
  '/blog/grading-comparison': [
    { path: '/learn/grading', reason: 'Learn about grading' },
    { path: '/research/prices', reason: 'Check graded prices' },
    { path: '/blog/getting-started', reason: 'Beginner guide' },
  ],
  '/blog/rookie-cards': [
    { path: '/blog/market-trends', reason: 'Market analysis' },
    { path: '/research/prices', reason: 'Check rookie prices' },
    { path: '/mycards', reason: 'Track rookie cards' },
  ],
  '/blog/storage-guide': [
    { path: '/learn/storage', reason: 'Detailed storage guide' },
    { path: '/blog/getting-started', reason: 'Beginner guide' },
    { path: '/mycards', reason: 'Organize collection' },
  ],
  '/blog/where-to-buy': [
    { path: '/research/prices', reason: 'Compare prices' },
    { path: '/blog/getting-started', reason: 'Beginner guide' },
    { path: '/mycards', reason: 'Track purchases' },
  ],
  '/blog/market-trends': [
    { path: '/research/trends', reason: 'Detailed trend analysis' },
    { path: '/blog/rookie-cards', reason: 'Rookie card trends' },
    { path: '/mycards', reason: 'Track your portfolio' },
  ],
}

/**
 * Generate breadcrumb navigation
 * @param {string} currentPath - Current page path
 * @returns {array} Array of breadcrumb items
 */
export function generateBreadcrumbs(currentPath) {
  const breadcrumbs = []
  const pathParts = currentPath.split('/').filter(Boolean)

  // Always add home
  breadcrumbs.push({
    label: 'Home',
    path: '/',
    isActive: currentPath === '/',
  })

  // Build breadcrumb trail
  let currentBuild = ''
  for (const part of pathParts) {
    currentBuild += `/${part}`
    const pageInfo = SITE_STRUCTURE[currentBuild]

    if (pageInfo) {
      breadcrumbs.push({
        label: pageInfo.label,
        path: currentBuild,
        isActive: currentBuild === currentPath,
      })
    }
  }

  return breadcrumbs
}

/**
 * Get related content for a page
 * @param {string} currentPath - Current page path
 * @param {number} limit - Maximum number of related items to return
 * @returns {array} Array of related content items
 */
export function getRelatedContent(currentPath, limit = 3) {
  const related = RELATED_CONTENT[currentPath] || []
  return related.slice(0, limit)
}

/**
 * Get contextual links for a page
 * Combines breadcrumbs and related content
 * @param {string} currentPath - Current page path
 * @returns {object} Object with breadcrumbs and related content
 */
export function getContextualLinks(currentPath) {
  return {
    breadcrumbs: generateBreadcrumbs(currentPath),
    relatedContent: getRelatedContent(currentPath),
    parentPath: SITE_STRUCTURE[currentPath]?.parent,
  }
}

/**
 * Get all internal links for a page
 * Useful for sitemap and link analysis
 * @param {string} currentPath - Current page path
 * @returns {array} Array of all relevant internal links
 */
export function getAllInternalLinks(currentPath) {
  const links = []
  const pageInfo = SITE_STRUCTURE[currentPath]

  // Add parent link
  if (pageInfo?.parent) {
    links.push({
      path: pageInfo.parent,
      type: 'parent',
      label: SITE_STRUCTURE[pageInfo.parent]?.label,
    })
  }

  // Add sibling links
  if (pageInfo?.parent) {
    const parentInfo = SITE_STRUCTURE[pageInfo.parent]
    if (parentInfo?.children) {
      parentInfo.children.forEach(childPath => {
        if (childPath !== currentPath) {
          links.push({
            path: `/${childPath}`,
            type: 'sibling',
            label: SITE_STRUCTURE[`/${childPath}`]?.label,
          })
        }
      })
    }
  }

  // Add child links
  if (pageInfo?.children) {
    pageInfo.children.forEach(childPath => {
      links.push({
        path: `/${childPath}`,
        type: 'child',
        label: SITE_STRUCTURE[`/${childPath}`]?.label,
      })
    })
  }

  // Add related content links
  const related = getRelatedContent(currentPath)
  related.forEach(item => {
    links.push({
      path: item.path,
      type: 'related',
      label: SITE_STRUCTURE[item.path]?.label,
      reason: item.reason,
    })
  })

  return links
}

/**
 * Generate internal link suggestions for content
 * Based on keywords and page relationships
 * @param {string} currentPath - Current page path
 * @param {array} keywords - Keywords in current content
 * @returns {array} Array of suggested internal links
 */
export function suggestInternalLinks(currentPath, keywords = []) {
  const suggestions = []
  const currentPageInfo = SITE_STRUCTURE[currentPath]

  // Get related content
  const related = getRelatedContent(currentPath, 5)
  related.forEach(item => {
    const targetPageInfo = SITE_STRUCTURE[item.path]
    if (targetPageInfo) {
      suggestions.push({
        path: item.path,
        label: targetPageInfo.label,
        reason: item.reason,
        priority: 'high',
      })
    }
  })

  // Find pages with matching keywords
  Object.entries(SITE_STRUCTURE).forEach(([path, info]) => {
    if (path === currentPath) return

    const pageKeywords = info.keywords || []
    const matchingKeywords = keywords.filter(kw =>
      pageKeywords.some(pk => pk.toLowerCase().includes(kw.toLowerCase()))
    )

    if (matchingKeywords.length > 0) {
      // Check if not already in suggestions
      if (!suggestions.find(s => s.path === path)) {
        suggestions.push({
          path,
          label: info.label,
          reason: `Related to: ${matchingKeywords.join(', ')}`,
          priority: 'medium',
        })
      }
    }
  })

  return suggestions
}

/**
 * Get navigation menu structure
 * For main navigation and footer links
 * @returns {array} Navigation menu items
 */
export function getNavigationMenu() {
  return [
    {
      label: 'My Cards',
      path: '/mycards',
      children: [
        { label: 'Summary', path: '/mycards/summary' },
        { label: 'Individual Cards', path: '/mycards/individual' },
      ],
    },
    {
      label: 'Learn',
      path: '/learn',
      children: [
        { label: 'Getting Started', path: '/learn/getting-started' },
        { label: 'Card Grading', path: '/learn/grading' },
        { label: 'Storage & Protection', path: '/learn/storage' },
      ],
    },
    {
      label: 'Research',
      path: '/research',
      children: [
        { label: 'Price Guide', path: '/research/prices' },
        { label: 'Market Trends', path: '/research/trends' },
      ],
    },
    {
      label: 'Blog',
      path: '/blog',
      children: [
        { label: 'Getting Started', path: '/blog/getting-started' },
        { label: 'Grading Comparison', path: '/blog/grading-comparison' },
        { label: 'Rookie Cards', path: '/blog/rookie-cards' },
        { label: 'Storage Guide', path: '/blog/storage-guide' },
        { label: 'Where to Buy', path: '/blog/where-to-buy' },
        { label: 'Market Trends', path: '/blog/market-trends' },
      ],
    },
  ]
}

/**
 * Get footer links
 * Organized by category
 * @returns {array} Footer link categories
 */
export function getFooterLinks() {
  return [
    {
      title: 'Product',
      links: [
        { label: 'My Cards', path: '/mycards' },
        { label: 'Research', path: '/research' },
        { label: 'Blog', path: '/blog' },
      ],
    },
    {
      title: 'Learn',
      links: [
        { label: 'Getting Started', path: '/learn/getting-started' },
        { label: 'Card Grading', path: '/learn/grading' },
        { label: 'Storage Tips', path: '/learn/storage' },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Price Guide', path: '/research/prices' },
        { label: 'Market Trends', path: '/research/trends' },
        { label: 'FAQ', path: '/faq' },
      ],
    },
  ]
}

export default {
  SITE_STRUCTURE,
  RELATED_CONTENT,
  generateBreadcrumbs,
  getRelatedContent,
  getContextualLinks,
  getAllInternalLinks,
  suggestInternalLinks,
  getNavigationMenu,
  getFooterLinks,
}
