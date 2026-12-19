/**
 * Link Building and Outreach Strategy
 * Develops linkable assets, resource pages, partnerships, and outreach strategy
 */

/**
 * Linkable Assets
 * Content that attracts backlinks
 */
export const LINKABLE_ASSETS = [
  {
    id: 'rookie-card-database',
    title: 'Comprehensive Rookie Card Database',
    description: 'Complete database of rookie cards with prices, grades, and market data',
    type: 'database',
    targetAudience: ['collectors', 'investors', 'media'],
    estimatedLinks: 50,
    effort: 'high',
    timeline: '4-6 weeks',
  },
  {
    id: 'grading-comparison-tool',
    title: 'Card Grading Companies Comparison Tool',
    description: 'Interactive tool comparing PSA, BGS, SGC grading costs and turnaround times',
    type: 'tool',
    targetAudience: ['collectors', 'sellers'],
    estimatedLinks: 30,
    effort: 'medium',
    timeline: '2-3 weeks',
  },
  {
    id: 'market-trends-report',
    title: 'Annual Sports Card Market Trends Report',
    description: 'Comprehensive report on market trends, prices, and investment opportunities',
    type: 'report',
    targetAudience: ['investors', 'media', 'enthusiasts'],
    estimatedLinks: 40,
    effort: 'high',
    timeline: '6-8 weeks',
  },
  {
    id: 'price-guide',
    title: 'Sports Card Price Guide',
    description: 'Detailed price guide for popular cards across all sports',
    type: 'guide',
    targetAudience: ['collectors', 'sellers', 'buyers'],
    estimatedLinks: 60,
    effort: 'high',
    timeline: '4-6 weeks',
  },
  {
    id: 'storage-guide',
    title: 'Ultimate Card Storage and Protection Guide',
    description: 'Comprehensive guide on storing and protecting sports cards',
    type: 'guide',
    targetAudience: ['collectors', 'beginners'],
    estimatedLinks: 25,
    effort: 'medium',
    timeline: '2-3 weeks',
  },
  {
    id: 'investment-calculator',
    title: 'Sports Card Investment ROI Calculator',
    description: 'Tool to calculate potential ROI on sports card investments',
    type: 'tool',
    targetAudience: ['investors', 'collectors'],
    estimatedLinks: 20,
    effort: 'medium',
    timeline: '2-3 weeks',
  },
  {
    id: 'authentication-guide',
    title: 'Card Authentication and Counterfeit Detection Guide',
    description: 'Guide on authenticating cards and detecting counterfeits',
    type: 'guide',
    targetAudience: ['collectors', 'sellers', 'buyers'],
    estimatedLinks: 35,
    effort: 'medium',
    timeline: '3-4 weeks',
  },
  {
    id: 'market-data-api',
    title: 'Sports Card Market Data API',
    description: 'Public API for accessing sports card prices and market data',
    type: 'api',
    targetAudience: ['developers', 'researchers'],
    estimatedLinks: 45,
    effort: 'high',
    timeline: '6-8 weeks',
  },
]

/**
 * Resource Pages
 * Pages designed to attract links
 */
export const RESOURCE_PAGES = [
  {
    path: '/resources/rookie-cards',
    title: 'Rookie Cards Resource Center',
    description: 'Comprehensive resource for rookie card collectors and investors',
    sections: [
      'What are Rookie Cards',
      'Most Valuable Rookie Cards',
      'Rookie Card Investment Guide',
      'Where to Buy Rookie Cards',
      'Grading Rookie Cards',
    ],
    internalLinks: ['/blog/rookie-cards', '/research/prices', '/learn/grading'],
  },
  {
    path: '/resources/grading',
    title: 'Card Grading Resource Center',
    description: 'Complete guide to card grading companies and processes',
    sections: [
      'Grading Companies Overview',
      'PSA vs BGS vs SGC',
      'Grading Process Explained',
      'Grading Costs and Turnaround',
      'Grading Impact on Value',
    ],
    internalLinks: ['/blog/grading-comparison', '/learn/grading', '/research/prices'],
  },
  {
    path: '/resources/market-data',
    title: 'Sports Card Market Data',
    description: 'Real-time market data, trends, and analysis',
    sections: [
      'Market Overview',
      'Price Trends',
      'Market Analysis',
      'Investment Opportunities',
      'Market Reports',
    ],
    internalLinks: ['/research/trends', '/research/prices', '/blog/market-trends'],
  },
  {
    path: '/resources/collecting-guide',
    title: 'Sports Card Collecting Guide',
    description: 'Complete guide for collectors of all levels',
    sections: [
      'Getting Started',
      'Building a Collection',
      'Storage and Protection',
      'Authentication',
      'Selling Your Cards',
    ],
    internalLinks: ['/learn', '/blog/getting-started', '/blog/storage-guide'],
  },
  {
    path: '/resources/investment-guide',
    title: 'Sports Card Investment Guide',
    description: 'Guide to investing in sports cards',
    sections: [
      'Investment Basics',
      'Rookie Card Investments',
      'Portfolio Management',
      'Risk Assessment',
      'Market Trends',
    ],
    internalLinks: ['/blog/rookie-cards', '/research/trends', '/blog/market-trends'],
  },
]

/**
 * Partnership Opportunities
 * Communities and organizations to partner with
 */
export const PARTNERSHIP_OPPORTUNITIES = [
  {
    name: 'PSA (Professional Sports Authenticator)',
    type: 'grading-company',
    relevance: 'high',
    linkOpportunity: 'Resource page, tool integration',
    contactMethod: 'partnerships@psacard.com',
    notes: 'Major grading company, high authority',
  },
  {
    name: 'Beckett Grading Services',
    type: 'grading-company',
    relevance: 'high',
    linkOpportunity: 'Resource page, comparison tool',
    contactMethod: 'partnerships@beckett.com',
    notes: 'Major grading company, high authority',
  },
  {
    name: 'SGC Trading Cards',
    type: 'grading-company',
    relevance: 'high',
    linkOpportunity: 'Resource page, comparison tool',
    contactMethod: 'partnerships@sgccard.com',
    notes: 'Major grading company, high authority',
  },
  {
    name: 'PriceCharting',
    type: 'price-guide',
    relevance: 'high',
    linkOpportunity: 'Data partnership, mutual links',
    contactMethod: 'partnerships@pricecharting.com',
    notes: 'Established price guide, high authority',
  },
  {
    name: 'COMC (Collectors Outlet)',
    type: 'marketplace',
    relevance: 'high',
    linkOpportunity: 'Marketplace integration, resource page',
    contactMethod: 'partnerships@comc.com',
    notes: 'Major card marketplace',
  },
  {
    name: 'TCGPlayer',
    type: 'marketplace',
    relevance: 'medium',
    linkOpportunity: 'Trading card data partnership',
    contactMethod: 'partnerships@tcgplayer.com',
    notes: 'Trading card marketplace',
  },
  {
    name: 'Sports Card Subreddit Communities',
    type: 'community',
    relevance: 'medium',
    linkOpportunity: 'Resource sharing, community engagement',
    contactMethod: 'Community moderators',
    notes: 'r/sportscards, r/baseballcards, etc.',
  },
  {
    name: 'Card Collecting Blogs',
    type: 'blog',
    relevance: 'medium',
    linkOpportunity: 'Guest posts, resource links',
    contactMethod: 'Individual blog owners',
    notes: 'Niche blogs in card collecting space',
  },
  {
    name: 'Sports Media Outlets',
    type: 'media',
    relevance: 'medium',
    linkOpportunity: 'Press releases, expert quotes',
    contactMethod: 'Editorial teams',
    notes: 'ESPN, Sports Illustrated, etc.',
  },
  {
    name: 'Investment Communities',
    type: 'community',
    relevance: 'medium',
    linkOpportunity: 'Investment guides, market data',
    contactMethod: 'Community managers',
    notes: 'Reddit, Discord, Facebook groups',
  },
]

/**
 * Outreach Strategy
 * Outreach templates and tactics
 */
export const OUTREACH_STRATEGY = {
  emailTemplates: {
    resourcePage: {
      subject: 'New Resource: {resourceTitle}',
      body: `Hi {contactName},

We've created a comprehensive resource on {topic} that we think your audience would find valuable.

{resourceDescription}

We'd love to get your feedback and would be happy to link to your content as well.

Check it out here: {resourceUrl}

Best regards,
CardSparky Team`,
    },
    partnership: {
      subject: 'Partnership Opportunity: {partnershipType}',
      body: `Hi {contactName},

We're reaching out to explore a partnership opportunity between CardSparky and {partnerName}.

We believe our audiences have significant overlap and could benefit from collaboration on:
- {opportunity1}
- {opportunity2}
- {opportunity3}

We'd love to discuss how we can work together.

Best regards,
CardSparky Team`,
    },
    guestPost: {
      subject: 'Guest Post Opportunity: {topicTitle}',
      body: `Hi {contactName},

I'd like to contribute a guest post to your blog on {topic}.

Proposed title: {postTitle}

This post would cover:
- {point1}
- {point2}
- {point3}

I believe this would provide great value to your readers.

Looking forward to hearing from you.

Best regards,
CardSparky Team`,
    },
  },
  tactics: [
    {
      name: 'Resource Page Outreach',
      description: 'Promote resource pages to relevant websites and communities',
      frequency: 'ongoing',
      effort: 'medium',
      expectedROI: 'high',
    },
    {
      name: 'Guest Posting',
      description: 'Write guest posts for relevant blogs and publications',
      frequency: 'monthly',
      effort: 'high',
      expectedROI: 'high',
    },
    {
      name: 'Broken Link Building',
      description: 'Find broken links and suggest our content as replacement',
      frequency: 'ongoing',
      effort: 'medium',
      expectedROI: 'medium',
    },
    {
      name: 'Skyscraper Technique',
      description: 'Find popular content and create better version',
      frequency: 'quarterly',
      effort: 'high',
      expectedROI: 'high',
    },
    {
      name: 'Community Engagement',
      description: 'Engage in relevant communities and share resources',
      frequency: 'daily',
      effort: 'low',
      expectedROI: 'medium',
    },
    {
      name: 'Press Releases',
      description: 'Distribute press releases for major announcements',
      frequency: 'quarterly',
      effort: 'medium',
      expectedROI: 'medium',
    },
    {
      name: 'Influencer Outreach',
      description: 'Partner with influencers in card collecting space',
      frequency: 'monthly',
      effort: 'high',
      expectedROI: 'high',
    },
    {
      name: 'Data-Driven Content',
      description: 'Create original research and data reports',
      frequency: 'quarterly',
      effort: 'high',
      expectedROI: 'very-high',
    },
  ],
}

/**
 * Link Prospects
 * Websites that might link to us
 */
export const LINK_PROSPECTS = [
  {
    domain: 'psacard.com',
    authority: 'very-high',
    relevance: 'very-high',
    linkType: 'resource',
    notes: 'Major grading company',
  },
  {
    domain: 'beckett.com',
    authority: 'very-high',
    relevance: 'very-high',
    linkType: 'resource',
    notes: 'Major grading company',
  },
  {
    domain: 'pricecharting.com',
    authority: 'high',
    relevance: 'very-high',
    linkType: 'partnership',
    notes: 'Established price guide',
  },
  {
    domain: 'reddit.com/r/sportscards',
    authority: 'high',
    relevance: 'high',
    linkType: 'community',
    notes: 'Large sports card community',
  },
  {
    domain: 'espn.com',
    authority: 'very-high',
    relevance: 'medium',
    linkType: 'media',
    notes: 'Major sports media outlet',
  },
  {
    domain: 'investopedia.com',
    authority: 'very-high',
    relevance: 'medium',
    linkType: 'resource',
    notes: 'Investment education site',
  },
  {
    domain: 'wikipedia.org',
    authority: 'very-high',
    relevance: 'medium',
    linkType: 'resource',
    notes: 'Trading card related articles',
  },
]

/**
 * Get linkable assets
 */
export function getLinkableAssets() {
  return LINKABLE_ASSETS
}

/**
 * Get resource pages
 */
export function getResourcePages() {
  return RESOURCE_PAGES
}

/**
 * Get partnership opportunities
 */
export function getPartnershipOpportunities() {
  return PARTNERSHIP_OPPORTUNITIES
}

/**
 * Get outreach tactics
 */
export function getOutreachTactics() {
  return OUTREACH_STRATEGY.tactics
}

/**
 * Get email template
 */
export function getEmailTemplate(templateType) {
  return OUTREACH_STRATEGY.emailTemplates[templateType] || null
}

/**
 * Get link prospects
 */
export function getLinkProspects() {
  return LINK_PROSPECTS
}

/**
 * Calculate link building potential
 */
export function calculateLinkBuildingPotential() {
  const totalEstimatedLinks = LINKABLE_ASSETS.reduce((sum, asset) => sum + asset.estimatedLinks, 0)
  const highEffortAssets = LINKABLE_ASSETS.filter(a => a.effort === 'high').length
  const mediumEffortAssets = LINKABLE_ASSETS.filter(a => a.effort === 'medium').length

  return {
    totalEstimatedLinks,
    highEffortAssets,
    mediumEffortAssets,
    averageLinksPerAsset: Math.round(totalEstimatedLinks / LINKABLE_ASSETS.length),
    totalPartnershipOpportunities: PARTNERSHIP_OPPORTUNITIES.length,
    highRelevancePartners: PARTNERSHIP_OPPORTUNITIES.filter(p => p.relevance === 'high').length,
  }
}

export default {
  LINKABLE_ASSETS,
  RESOURCE_PAGES,
  PARTNERSHIP_OPPORTUNITIES,
  OUTREACH_STRATEGY,
  LINK_PROSPECTS,
  getLinkableAssets,
  getResourcePages,
  getPartnershipOpportunities,
  getOutreachTactics,
  getEmailTemplate,
  getLinkProspects,
  calculateLinkBuildingPotential,
}
