/**
 * User Journey Mapping and Optimization
 * Maps user journeys, identifies friction points, optimizes conversion funnels
 */

/**
 * User Journey Stages
 * Main stages in the user journey
 */
export const JOURNEY_STAGES = {
  awareness: {
    name: 'Awareness',
    description: 'User discovers CardSparky',
    touchpoints: ['Search', 'Social Media', 'Referral', 'Ads', 'Blog'],
    goals: ['Understand what CardSparky is', 'See value proposition'],
    metrics: ['Impressions', 'Clicks', 'Landing page views'],
  },
  consideration: {
    name: 'Consideration',
    description: 'User evaluates CardSparky',
    touchpoints: ['Landing page', 'Features page', 'Pricing page', 'Reviews', 'Demo'],
    goals: ['Learn features', 'Compare with competitors', 'Check pricing'],
    metrics: ['Time on page', 'Pages visited', 'Demo views'],
  },
  decision: {
    name: 'Decision',
    description: 'User decides to sign up',
    touchpoints: ['Sign up form', 'CTA button', 'Pricing page', 'Trust signals'],
    goals: ['Create account', 'Start free trial'],
    metrics: ['Sign-ups', 'Conversion rate', 'Form completion'],
  },
  onboarding: {
    name: 'Onboarding',
    description: 'User gets started with CardSparky',
    touchpoints: ['Welcome email', 'Tutorial', 'First card added', 'Dashboard'],
    goals: ['Add first card', 'Explore features', 'Understand value'],
    metrics: ['Tutorial completion', 'First action', 'Feature adoption'],
  },
  activation: {
    name: 'Activation',
    description: 'User experiences core value',
    touchpoints: ['Collection tracking', 'Price updates', 'Portfolio view', 'Insights'],
    goals: ['See collection value', 'Track prices', 'Get insights'],
    metrics: ['Active users', 'Feature usage', 'Engagement'],
  },
  retention: {
    name: 'Retention',
    description: 'User continues using CardSparky',
    touchpoints: ['Regular usage', 'Email updates', 'New features', 'Community'],
    goals: ['Regular engagement', 'Add more cards', 'Upgrade'],
    metrics: ['DAU', 'Retention rate', 'Churn rate'],
  },
  advocacy: {
    name: 'Advocacy',
    description: 'User recommends CardSparky',
    touchpoints: ['Referral program', 'Reviews', 'Social sharing', 'Community'],
    goals: ['Refer friends', 'Leave reviews', 'Share content'],
    metrics: ['Referrals', 'Reviews', 'Social mentions'],
  },
}

/**
 * User Personas
 * Different types of users
 */
export const USER_PERSONAS = [
  {
    id: 'persona-1',
    name: 'Casual Collector',
    description: 'Collects cards for fun, not serious about investment',
    goals: ['Organize collection', 'Track value', 'Find deals'],
    painPoints: ['Scattered collection', 'Don\'t know values', 'Hard to organize'],
    behaviors: ['Occasional purchases', 'Casual browsing', 'Social sharing'],
    devices: ['Mobile', 'Desktop'],
    frequency: 'Weekly',
  },
  {
    id: 'persona-2',
    name: 'Serious Collector',
    description: 'Dedicated collector with significant investment',
    goals: ['Manage portfolio', 'Track ROI', 'Find rare cards'],
    painPoints: ['Complex portfolio', 'Price tracking', 'Market analysis'],
    behaviors: ['Regular purchases', 'Research', 'Community engagement'],
    devices: ['Desktop', 'Mobile'],
    frequency: 'Daily',
  },
  {
    id: 'persona-3',
    name: 'Card Investor',
    description: 'Treats cards as investment vehicle',
    goals: ['Maximize ROI', 'Analyze trends', 'Diversify portfolio'],
    painPoints: ['Market volatility', 'Data analysis', 'Risk assessment'],
    behaviors: ['Data-driven decisions', 'Research', 'Trading'],
    devices: ['Desktop'],
    frequency: 'Daily',
  },
  {
    id: 'persona-4',
    name: 'Beginner',
    description: 'New to card collecting',
    goals: ['Learn basics', 'Start collection', 'Get advice'],
    painPoints: ['Overwhelmed', 'Don\'t know where to start', 'Afraid of mistakes'],
    behaviors: ['Learning', 'Asking questions', 'Slow purchases'],
    devices: ['Mobile', 'Desktop'],
    frequency: 'Few times per week',
  },
]

/**
 * Friction Points
 * Areas where users drop off or get frustrated
 */
export const FRICTION_POINTS = [
  {
    stage: 'awareness',
    point: 'Unclear value proposition',
    impact: 'high',
    solution: 'Improve headline and messaging',
    priority: 'high',
  },
  {
    stage: 'consideration',
    point: 'Too many features to understand',
    impact: 'high',
    solution: 'Simplify feature presentation',
    priority: 'high',
  },
  {
    stage: 'decision',
    point: 'Complex sign-up form',
    impact: 'high',
    solution: 'Reduce form fields',
    priority: 'high',
  },
  {
    stage: 'onboarding',
    point: 'Unclear how to add first card',
    impact: 'high',
    solution: 'Improve onboarding tutorial',
    priority: 'high',
  },
  {
    stage: 'activation',
    point: 'Slow price updates',
    impact: 'medium',
    solution: 'Optimize data refresh',
    priority: 'medium',
  },
  {
    stage: 'retention',
    point: 'Lack of new features',
    impact: 'medium',
    solution: 'Regular feature updates',
    priority: 'medium',
  },
  {
    stage: 'advocacy',
    point: 'No referral incentive',
    impact: 'low',
    solution: 'Create referral program',
    priority: 'low',
  },
]

/**
 * Conversion Funnel
 * Stages and conversion rates
 */
export const CONVERSION_FUNNEL = [
  {
    stage: 'Visitors',
    count: 10000,
    conversionRate: null,
  },
  {
    stage: 'Sign-ups',
    count: 500,
    conversionRate: 0.05,
  },
  {
    stage: 'First Card Added',
    count: 350,
    conversionRate: 0.70,
  },
  {
    stage: 'Active Users (7 days)',
    count: 250,
    conversionRate: 0.71,
  },
  {
    stage: 'Retained Users (30 days)',
    count: 150,
    conversionRate: 0.60,
  },
  {
    stage: 'Premium Users',
    count: 30,
    conversionRate: 0.20,
  },
]

/**
 * Exit-Intent Popup Strategies
 * Popups to reduce bounce rate
 */
export const EXIT_INTENT_POPUPS = [
  {
    id: 'popup-1',
    trigger: 'exit-intent',
    headline: 'Wait! Get 20% Off Your First Month',
    description: 'Sign up now and get exclusive access to premium features',
    cta: 'Claim Offer',
    offer: '20% off first month',
    targetPages: ['landing', 'pricing'],
  },
  {
    id: 'popup-2',
    trigger: 'exit-intent',
    headline: 'Don\'t Miss Out on Price Updates',
    description: 'Subscribe to our newsletter for market insights and deals',
    cta: 'Subscribe Now',
    offer: 'Weekly market updates',
    targetPages: ['blog', 'research'],
  },
  {
    id: 'popup-3',
    trigger: 'exit-intent',
    headline: 'See How Other Collectors Track Their Cards',
    description: 'Watch a 2-minute demo of CardSparky in action',
    cta: 'Watch Demo',
    offer: 'Free demo video',
    targetPages: ['landing', 'features'],
  },
  {
    id: 'popup-4',
    trigger: 'time-based',
    headline: 'Questions? We\'re Here to Help',
    description: 'Chat with our support team or schedule a demo',
    cta: 'Start Chat',
    offer: 'Live support',
    targetPages: ['all'],
    delay: 30000, // 30 seconds
  },
]

/**
 * Retargeting Pixel Strategy
 * Pixels for retargeting campaigns
 */
export const RETARGETING_PIXELS = [
  {
    id: 'pixel-1',
    name: 'All Visitors',
    description: 'Track all website visitors',
    platforms: ['Facebook', 'Google', 'LinkedIn'],
    audience: 'all',
  },
  {
    id: 'pixel-2',
    name: 'Landing Page Visitors',
    description: 'Visitors who viewed landing page',
    platforms: ['Facebook', 'Google'],
    audience: 'landing-page',
  },
  {
    id: 'pixel-3',
    name: 'Sign-up Page Visitors',
    description: 'Visitors who viewed sign-up page',
    platforms: ['Facebook', 'Google'],
    audience: 'sign-up-page',
  },
  {
    id: 'pixel-4',
    name: 'Pricing Page Visitors',
    description: 'Visitors who viewed pricing page',
    platforms: ['Facebook', 'Google'],
    audience: 'pricing-page',
  },
  {
    id: 'pixel-5',
    name: 'Sign-ups',
    description: 'Users who signed up',
    platforms: ['Facebook', 'Google'],
    audience: 'sign-ups',
  },
  {
    id: 'pixel-6',
    name: 'Inactive Users',
    description: 'Users who haven\'t logged in for 7 days',
    platforms: ['Facebook', 'Google'],
    audience: 'inactive-users',
  },
]

/**
 * Retargeting Campaign Ideas
 */
export const RETARGETING_CAMPAIGNS = [
  {
    id: 'campaign-1',
    name: 'Sign-up Incentive',
    audience: 'landing-page-visitors',
    message: 'Get 20% off your first month',
    cta: 'Sign Up Now',
    budget: 'medium',
  },
  {
    id: 'campaign-2',
    name: 'Feature Showcase',
    audience: 'sign-up-page-visitors',
    message: 'See how CardSparky helps collectors',
    cta: 'Watch Demo',
    budget: 'low',
  },
  {
    id: 'campaign-3',
    name: 'Pricing Reminder',
    audience: 'pricing-page-visitors',
    message: 'Start tracking your collection today',
    cta: 'Get Started',
    budget: 'medium',
  },
  {
    id: 'campaign-4',
    name: 'Win-back Campaign',
    audience: 'inactive-users',
    message: 'We miss you! Come back and see what\'s new',
    cta: 'Log In',
    budget: 'low',
  },
  {
    id: 'campaign-5',
    name: 'Upgrade Campaign',
    audience: 'active-free-users',
    message: 'Unlock premium features and insights',
    cta: 'Upgrade Now',
    budget: 'medium',
  },
]

/**
 * Get journey stage
 */
export function getJourneyStage(stageName) {
  return JOURNEY_STAGES[stageName] || null
}

/**
 * Get user persona
 */
export function getUserPersona(personaId) {
  return USER_PERSONAS.find(p => p.id === personaId) || null
}

/**
 * Get friction points for stage
 */
export function getFrictionPointsForStage(stage) {
  return FRICTION_POINTS.filter(fp => fp.stage === stage)
}

/**
 * Get conversion rate for stage
 */
export function getConversionRateForStage(stageIndex) {
  if (stageIndex < CONVERSION_FUNNEL.length) {
    return CONVERSION_FUNNEL[stageIndex].conversionRate
  }
  return null
}

/**
 * Calculate funnel drop-off
 */
export function calculateFunnelDropOff() {
  const dropOffs = []
  for (let i = 1; i < CONVERSION_FUNNEL.length; i++) {
    const current = CONVERSION_FUNNEL[i]
    const previous = CONVERSION_FUNNEL[i - 1]
    const dropOff = ((previous.count - current.count) / previous.count) * 100

    dropOffs.push({
      from: previous.stage,
      to: current.stage,
      dropOff: dropOff.toFixed(2),
      count: previous.count - current.count,
    })
  }
  return dropOffs
}

/**
 * Get exit-intent popup for page
 */
export function getExitIntentPopup(pageName) {
  return EXIT_INTENT_POPUPS.find(
    p => p.targetPages.includes(pageName) || p.targetPages.includes('all')
  ) || null
}

/**
 * Get retargeting pixels
 */
export function getRetargetingPixels() {
  return RETARGETING_PIXELS
}

/**
 * Get retargeting campaigns
 */
export function getRetargetingCampaigns() {
  return RETARGETING_CAMPAIGNS
}

/**
 * Calculate user journey metrics
 */
export function calculateJourneyMetrics() {
  const totalVisitors = CONVERSION_FUNNEL[0].count
  const totalSignUps = CONVERSION_FUNNEL[1].count
  const totalActive = CONVERSION_FUNNEL[2].count
  const totalRetained = CONVERSION_FUNNEL[4].count
  const totalPremium = CONVERSION_FUNNEL[5].count

  return {
    signUpRate: ((totalSignUps / totalVisitors) * 100).toFixed(2),
    activationRate: ((totalActive / totalSignUps) * 100).toFixed(2),
    retentionRate: ((totalRetained / totalActive) * 100).toFixed(2),
    premiumConversionRate: ((totalPremium / totalRetained) * 100).toFixed(2),
    overallConversionRate: ((totalPremium / totalVisitors) * 100).toFixed(2),
  }
}

/**
 * Get optimization recommendations
 */
export function getOptimizationRecommendations() {
  const recommendations = []
  const dropOffs = calculateFunnelDropOff()

  // Find highest drop-off
  const highestDropOff = dropOffs.reduce((max, current) =>
    parseFloat(current.dropOff) > parseFloat(max.dropOff) ? current : max
  )

  recommendations.push({
    priority: 'high',
    stage: highestDropOff.from,
    issue: `High drop-off from ${highestDropOff.from} to ${highestDropOff.to} (${highestDropOff.dropOff}%)`,
    solution: `Focus on reducing friction in the ${highestDropOff.from} stage`,
  })

  // Check for low activation rate
  const activationRate = parseFloat(calculateJourneyMetrics().activationRate)
  if (activationRate < 70) {
    recommendations.push({
      priority: 'high',
      stage: 'onboarding',
      issue: 'Low activation rate - users not experiencing core value',
      solution: 'Improve onboarding experience and first-time user value',
    })
  }

  // Check for low retention rate
  const retentionRate = parseFloat(calculateJourneyMetrics().retentionRate)
  if (retentionRate < 60) {
    recommendations.push({
      priority: 'high',
      stage: 'retention',
      issue: 'Low retention rate - users churning after activation',
      solution: 'Implement engagement campaigns and feature updates',
    })
  }

  return recommendations
}

export default {
  JOURNEY_STAGES,
  USER_PERSONAS,
  FRICTION_POINTS,
  CONVERSION_FUNNEL,
  EXIT_INTENT_POPUPS,
  RETARGETING_PIXELS,
  RETARGETING_CAMPAIGNS,
  getJourneyStage,
  getUserPersona,
  getFrictionPointsForStage,
  getConversionRateForStage,
  calculateFunnelDropOff,
  getExitIntentPopup,
  getRetargetingPixels,
  getRetargetingCampaigns,
  calculateJourneyMetrics,
  getOptimizationRecommendations,
}
