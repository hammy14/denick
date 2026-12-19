/**
 * Keyword Research and Content Strategy
 * Comprehensive keyword mapping and content strategy for SEO
 */

/**
 * Primary Keywords by Category
 * High-volume, high-intent keywords
 */
export const PRIMARY_KEYWORDS = {
  'sports-cards': [
    'sports cards',
    'trading cards',
    'card collecting',
    'sports card prices',
    'card values',
    'sports card investment',
  ],
  'card-grading': [
    'card grading',
    'PSA grading',
    'BGS grading',
    'SGC grading',
    'card authentication',
    'grading companies',
  ],
  'card-collecting': [
    'how to collect cards',
    'card collecting guide',
    'rookie cards',
    'vintage cards',
    'card storage',
    'card protection',
  ],
  'market-analysis': [
    'sports card market',
    'card prices',
    'market trends',
    'card investment',
    'portfolio tracker',
    'price guide',
  ],
  'specific-sports': [
    'baseball cards',
    'basketball cards',
    'football cards',
    'soccer cards',
    'hockey cards',
    'pokemon cards',
  ],
}

/**
 * Long-tail Keywords
 * Lower volume, high-intent keywords
 */
export const LONG_TAIL_KEYWORDS = {
  'beginner-guides': [
    'how to start collecting sports cards',
    'sports card collecting for beginners',
    'best rookie cards to buy',
    'where to buy sports cards online',
    'how to store sports cards',
  ],
  'grading-guides': [
    'how much does PSA grading cost',
    'PSA vs BGS grading comparison',
    'how to grade sports cards',
    'best card grading company',
    'card grading turnaround time',
  ],
  'investment-guides': [
    'best sports cards to invest in',
    'rookie card investment strategy',
    'sports card portfolio management',
    'how to make money selling cards',
    'sports card market trends 2025',
  ],
  'specific-cards': [
    'Michael Jordan rookie card value',
    'LeBron James rookie card price',
    'Tom Brady rookie card worth',
    'Patrick Mahomes rookie card value',
    'Luka Doncic rookie card price',
  ],
}

/**
 * Keyword Mapping by Page
 * Maps keywords to specific pages/routes
 */
export const KEYWORD_MAPPING = {
  '/': {
    primary: ['sports cards', 'card collecting', 'portfolio tracker'],
    secondary: ['sports card prices', 'card values', 'trading cards'],
    intent: 'navigational',
    priority: 'high',
  },
  '/mycards': {
    primary: ['portfolio tracker', 'card collection management', 'sports card portfolio'],
    secondary: ['track card collection', 'card inventory', 'collection value'],
    intent: 'commercial',
    priority: 'high',
  },
  '/learn': {
    primary: ['card collecting guide', 'how to collect cards', 'sports card 101'],
    secondary: ['rookie cards', 'card storage', 'card protection'],
    intent: 'informational',
    priority: 'high',
  },
  '/research': {
    primary: ['sports card prices', 'price guide', 'card values'],
    secondary: ['market trends', 'card research', 'price lookup'],
    intent: 'commercial',
    priority: 'high',
  },
  '/blog': {
    primary: ['sports card blog', 'card collecting tips', 'investment strategies'],
    secondary: ['market analysis', 'grading guides', 'collecting guides'],
    intent: 'informational',
    priority: 'medium',
  },
  '/blog/getting-started': {
    primary: ['how to start collecting cards', 'card collecting for beginners', 'rookie cards'],
    secondary: ['where to buy cards', 'card storage', 'card types'],
    intent: 'informational',
    priority: 'high',
  },
  '/blog/grading-comparison': {
    primary: ['PSA vs BGS', 'card grading companies', 'grading comparison'],
    secondary: ['PSA grading cost', 'BGS grading', 'SGC grading'],
    intent: 'informational',
    priority: 'high',
  },
  '/blog/rookie-cards': {
    primary: ['rookie cards', 'rookie card investment', 'best rookie cards'],
    secondary: ['rookie card value', 'rookie card portfolio', 'rookie card prices'],
    intent: 'commercial',
    priority: 'high',
  },
  '/blog/storage-guide': {
    primary: ['card storage', 'card protection', 'how to store cards'],
    secondary: ['card preservation', 'storage supplies', 'climate control'],
    intent: 'informational',
    priority: 'medium',
  },
  '/blog/where-to-buy': {
    primary: ['where to buy sports cards', 'card retailers', 'online card shops'],
    secondary: ['card stores', 'card marketplaces', 'card shows'],
    intent: 'commercial',
    priority: 'medium',
  },
  '/blog/market-trends': {
    primary: ['sports card market trends', 'card market analysis', 'card prices 2025'],
    secondary: ['market predictions', 'investment trends', 'card values'],
    intent: 'informational',
    priority: 'medium',
  },
}

/**
 * Content Strategy by Topic
 * Recommended content types and formats
 */
export const CONTENT_STRATEGY = {
  'beginner-content': {
    topics: ['Getting Started', 'Card Types', 'Where to Buy', 'Storage'],
    formats: ['Guides', 'Tutorials', 'Checklists', 'FAQs'],
    priority: 'high',
    targetAudience: 'New collectors',
  },
  'grading-content': {
    topics: ['Grading Companies', 'Grading Process', 'Costs', 'Turnaround Times'],
    formats: ['Comparisons', 'Guides', 'Case Studies', 'Videos'],
    priority: 'high',
    targetAudience: 'Serious collectors',
  },
  'investment-content': {
    topics: ['Rookie Cards', 'Market Trends', 'Portfolio Management', 'ROI'],
    formats: ['Analysis', 'Case Studies', 'Guides', 'Tools'],
    priority: 'high',
    targetAudience: 'Investors',
  },
  'market-content': {
    topics: ['Price Trends', 'Market Analysis', 'Predictions', 'Comparisons'],
    formats: ['Reports', 'Charts', 'Analysis', 'News'],
    priority: 'medium',
    targetAudience: 'All collectors',
  },
  'product-content': {
    topics: ['Card Listings', 'Price Comparisons', 'Availability', 'Reviews'],
    formats: ['Product Pages', 'Comparisons', 'Reviews', 'Listings'],
    priority: 'high',
    targetAudience: 'Buyers',
  },
}

/**
 * Competitor Keywords
 * Keywords competitors are targeting
 */
export const COMPETITOR_KEYWORDS = {
  'PriceCharting': [
    'sports card prices',
    'price guide',
    'card values',
    'market prices',
  ],
  'Beckett': [
    'card grading',
    'PSA grading',
    'card authentication',
    'grading services',
  ],
  'COMC': [
    'sell sports cards',
    'card marketplace',
    'consignment',
    'card sales',
  ],
  'TCGPlayer': [
    'trading cards',
    'card marketplace',
    'gaming cards',
    'card prices',
  ],
}

/**
 * Content Gap Analysis
 * Topics we should create content for
 */
export const CONTENT_GAPS = [
  {
    topic: 'Card Grading ROI Calculator',
    difficulty: 'medium',
    priority: 'high',
    estimatedTraffic: 'medium',
  },
  {
    topic: 'Vintage Card Price Trends',
    difficulty: 'medium',
    priority: 'high',
    estimatedTraffic: 'high',
  },
  {
    topic: 'Card Authentication Guide',
    difficulty: 'high',
    priority: 'medium',
    estimatedTraffic: 'medium',
  },
  {
    topic: 'Sports Card Tax Guide',
    difficulty: 'high',
    priority: 'medium',
    estimatedTraffic: 'low',
  },
  {
    topic: 'Card Collection Insurance',
    difficulty: 'medium',
    priority: 'medium',
    estimatedTraffic: 'low',
  },
]

/**
 * Seasonal Keywords
 * Keywords that spike during certain times
 */
export const SEASONAL_KEYWORDS = {
  'spring': ['new releases', 'rookie cards', 'draft cards'],
  'summer': ['card shows', 'vintage cards', 'summer deals'],
  'fall': ['back to school cards', 'new season cards', 'rookie season'],
  'winter': ['holiday gifts', 'gift guides', 'year-end sales'],
}

/**
 * Get keywords for a specific page
 */
export function getPageKeywords(path) {
  return KEYWORD_MAPPING[path] || null
}

/**
 * Get content strategy for a topic
 */
export function getContentStrategy(topic) {
  return CONTENT_STRATEGY[topic] || null
}

/**
 * Get competitor keywords for a competitor
 */
export function getCompetitorKeywords(competitor) {
  return COMPETITOR_KEYWORDS[competitor] || []
}

/**
 * Get seasonal keywords for a season
 */
export function getSeasonalKeywords(season) {
  return SEASONAL_KEYWORDS[season] || []
}

export default {
  PRIMARY_KEYWORDS,
  LONG_TAIL_KEYWORDS,
  KEYWORD_MAPPING,
  CONTENT_STRATEGY,
  COMPETITOR_KEYWORDS,
  CONTENT_GAPS,
  SEASONAL_KEYWORDS,
  getPageKeywords,
  getContentStrategy,
  getCompetitorKeywords,
  getSeasonalKeywords,
}
