/**
 * Landing Page and CTA Elements Optimization
 * Optimizes landing page copy, CTAs, forms, and trust signals
 */

/**
 * Landing Page Copy Templates
 * Optimized headlines and copy for conversion
 */
export const LANDING_PAGE_COPY = {
  home: {
    headline: 'Track Your Sports Card Collection & Monitor Prices in Real-Time',
    subheadline: 'Free portfolio tracker for serious collectors and investors',
    benefits: [
      'Real-time price tracking across all sports',
      'Organize and value your entire collection',
      'Monitor investment performance',
      'Get market insights and trends',
    ],
    cta: 'Start Tracking Free',
  },
  mycards: {
    headline: 'Manage Your Sports Card Portfolio Like a Pro',
    subheadline: 'Track collection value, organize by sport, and monitor your investment',
    benefits: [
      'Add unlimited cards to your collection',
      'Real-time price updates',
      'Organize by sport, player, or grade',
      'Track collection value over time',
    ],
    cta: 'View My Collection',
  },
  research: {
    headline: 'Research Sports Card Prices & Market Trends',
    subheadline: 'Find the best deals and make informed investment decisions',
    benefits: [
      'Compare prices across grading companies',
      'View historical price trends',
      'Analyze market data by sport',
      'Get investment recommendations',
    ],
    cta: 'Start Researching',
  },
  learn: {
    headline: 'Learn Sports Card Collecting from Experts',
    subheadline: 'Guides for beginners to advanced collectors',
    benefits: [
      'Getting started guides',
      'Card grading explained',
      'Storage and protection tips',
      'Investment strategies',
    ],
    cta: 'Learn Now',
  },
}

/**
 * CTA Button Variations
 * A/B testing variations for CTAs
 */
export const CTA_VARIATIONS = {
  primary: [
    {
      id: 'cta-1',
      text: 'Start Tracking Free',
      color: 'primary',
      size: 'large',
      icon: 'arrow-right',
      variant: 'solid',
    },
    {
      id: 'cta-2',
      text: 'Get Started Now',
      color: 'primary',
      size: 'large',
      icon: 'play',
      variant: 'solid',
    },
    {
      id: 'cta-3',
      text: 'Start Your Free Trial',
      color: 'primary',
      size: 'large',
      icon: 'star',
      variant: 'solid',
    },
    {
      id: 'cta-4',
      text: 'Join 10,000+ Collectors',
      color: 'primary',
      size: 'large',
      icon: 'users',
      variant: 'solid',
    },
  ],
  secondary: [
    {
      id: 'cta-5',
      text: 'Learn More',
      color: 'secondary',
      size: 'medium',
      icon: 'info',
      variant: 'outline',
    },
    {
      id: 'cta-6',
      text: 'View Demo',
      color: 'secondary',
      size: 'medium',
      icon: 'play',
      variant: 'outline',
    },
    {
      id: 'cta-7',
      text: 'See Pricing',
      color: 'secondary',
      size: 'medium',
      icon: 'dollar',
      variant: 'outline',
    },
  ],
}

/**
 * Form Field Optimization
 * Optimized form fields for conversion
 */
export const FORM_OPTIMIZATION = {
  signupForm: {
    fields: [
      {
        name: 'email',
        label: 'Email Address',
        type: 'email',
        placeholder: 'you@example.com',
        required: true,
        validation: 'email',
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        placeholder: 'Create a password',
        required: true,
        validation: 'password',
        hint: 'At least 8 characters',
      },
      {
        name: 'favoriteTeam',
        label: 'Favorite Team (Optional)',
        type: 'select',
        placeholder: 'Select a team',
        required: false,
        options: ['MLB', 'NBA', 'NFL', 'NHL', 'Soccer'],
      },
    ],
    submitText: 'Create Account',
    successMessage: 'Welcome! Your account has been created.',
    errorMessage: 'Please check your information and try again.',
  },
  contactForm: {
    fields: [
      {
        name: 'name',
        label: 'Full Name',
        type: 'text',
        placeholder: 'John Doe',
        required: true,
      },
      {
        name: 'email',
        label: 'Email Address',
        type: 'email',
        placeholder: 'you@example.com',
        required: true,
      },
      {
        name: 'subject',
        label: 'Subject',
        type: 'select',
        placeholder: 'Select a subject',
        required: true,
        options: ['Support', 'Feedback', 'Partnership', 'Other'],
      },
      {
        name: 'message',
        label: 'Message',
        type: 'textarea',
        placeholder: 'Tell us what you think...',
        required: true,
        rows: 5,
      },
    ],
    submitText: 'Send Message',
    successMessage: 'Thank you! We\'ll get back to you soon.',
  },
  newsletterForm: {
    fields: [
      {
        name: 'email',
        label: 'Email Address',
        type: 'email',
        placeholder: 'Enter your email',
        required: true,
      },
    ],
    submitText: 'Subscribe',
    successMessage: 'Thanks for subscribing!',
  },
}

/**
 * Trust Signals
 * Elements that build trust and credibility
 */
export const TRUST_SIGNALS = [
  {
    type: 'social-proof',
    title: 'User Count',
    content: '10,000+ Active Users',
    icon: 'users',
    position: 'hero',
  },
  {
    type: 'social-proof',
    title: 'Cards Tracked',
    content: '500,000+ Cards Tracked',
    icon: 'chart',
    position: 'hero',
  },
  {
    type: 'social-proof',
    title: 'Portfolio Value',
    content: '$50M+ Portfolio Value Tracked',
    icon: 'dollar',
    position: 'hero',
  },
  {
    type: 'testimonial',
    quote: 'CardSparky has completely changed how I manage my collection. Highly recommended!',
    author: 'John Collector',
    role: 'Serious Collector',
    rating: 5,
  },
  {
    type: 'testimonial',
    quote: 'The best tool for tracking sports card investments. Worth every penny!',
    author: 'Jane Investor',
    role: 'Card Investor',
    rating: 5,
  },
  {
    type: 'security',
    title: 'Secure & Private',
    content: 'Your data is encrypted and secure',
    icon: 'lock',
  },
  {
    type: 'security',
    title: 'No Credit Card Required',
    content: 'Start free, upgrade anytime',
    icon: 'credit-card',
  },
  {
    type: 'badge',
    title: 'Industry Leader',
    content: 'Trusted by collectors worldwide',
    icon: 'award',
  },
]

/**
 * A/B Testing Variations
 * Different versions to test
 */
export const AB_TEST_VARIATIONS = {
  headline: [
    {
      id: 'h1',
      text: 'Track Your Sports Card Collection & Monitor Prices in Real-Time',
      focus: 'features',
    },
    {
      id: 'h2',
      text: 'Manage Your Sports Card Portfolio Like a Pro',
      focus: 'benefit',
    },
    {
      id: 'h3',
      text: 'The #1 Sports Card Portfolio Tracker',
      focus: 'authority',
    },
    {
      id: 'h4',
      text: 'Turn Your Card Collection Into an Investment Portfolio',
      focus: 'transformation',
    },
  ],
  cta: [
    {
      id: 'cta-a',
      text: 'Start Tracking Free',
      urgency: 'low',
    },
    {
      id: 'cta-b',
      text: 'Get Started Now',
      urgency: 'medium',
    },
    {
      id: 'cta-c',
      text: 'Start Your Free Trial Today',
      urgency: 'high',
    },
    {
      id: 'cta-d',
      text: 'Join 10,000+ Collectors',
      urgency: 'social-proof',
    },
  ],
  layout: [
    {
      id: 'layout-a',
      name: 'Hero with Image',
      description: 'Large hero section with background image',
    },
    {
      id: 'layout-b',
      name: 'Hero with Video',
      description: 'Large hero section with background video',
    },
    {
      id: 'layout-c',
      name: 'Minimal Hero',
      description: 'Clean, minimal hero section',
    },
  ],
}

/**
 * Conversion Optimization Checklist
 */
export const CONVERSION_CHECKLIST = [
  {
    category: 'Headlines',
    items: [
      'Clear value proposition',
      'Benefit-focused',
      'Action-oriented',
      'Keyword-rich',
    ],
  },
  {
    category: 'CTA Buttons',
    items: [
      'Contrasting color',
      'Clear action text',
      'Prominent placement',
      'Mobile-friendly size',
    ],
  },
  {
    category: 'Forms',
    items: [
      'Minimal required fields',
      'Clear labels',
      'Helpful placeholders',
      'Error messages',
    ],
  },
  {
    category: 'Trust Signals',
    items: [
      'User testimonials',
      'Social proof numbers',
      'Security badges',
      'Industry awards',
    ],
  },
  {
    category: 'Page Speed',
    items: [
      'Fast load time',
      'Optimized images',
      'Lazy loading',
      'Minified CSS/JS',
    ],
  },
  {
    category: 'Mobile Optimization',
    items: [
      'Responsive design',
      'Touch-friendly buttons',
      'Fast mobile load',
      'Mobile-optimized forms',
    ],
  },
]

/**
 * Get landing page copy
 */
export function getLandingPageCopy(pageType) {
  return LANDING_PAGE_COPY[pageType] || LANDING_PAGE_COPY.home
}

/**
 * Get CTA variations
 */
export function getCTAVariations(type = 'primary') {
  return CTA_VARIATIONS[type] || []
}

/**
 * Get form configuration
 */
export function getFormConfig(formType) {
  return FORM_OPTIMIZATION[formType] || null
}

/**
 * Get trust signals
 */
export function getTrustSignals(type = null) {
  if (type) {
    return TRUST_SIGNALS.filter(signal => signal.type === type)
  }
  return TRUST_SIGNALS
}

/**
 * Get A/B test variations
 */
export function getABTestVariations(testType) {
  return AB_TEST_VARIATIONS[testType] || []
}

/**
 * Calculate conversion optimization score
 */
export function calculateConversionScore(metrics) {
  let score = 0

  // Headline score
  if (metrics.headlineClarity) score += 15
  if (metrics.headlineBenefit) score += 15

  // CTA score
  if (metrics.ctaContrast) score += 10
  if (metrics.ctaPlacement) score += 10
  if (metrics.ctaText) score += 10

  // Form score
  if (metrics.formFields <= 3) score += 10
  if (metrics.formLabels) score += 5

  // Trust signals
  if (metrics.testimonials) score += 10
  if (metrics.socialProof) score += 5

  // Page performance
  if (metrics.pageLoadTime < 2) score += 10

  return Math.min(100, score)
}

/**
 * Get conversion optimization recommendations
 */
export function getOptimizationRecommendations(metrics) {
  const recommendations = []

  if (!metrics.headlineClarity) {
    recommendations.push('Improve headline clarity and value proposition')
  }
  if (!metrics.ctaContrast) {
    recommendations.push('Increase CTA button contrast and visibility')
  }
  if (metrics.formFields > 5) {
    recommendations.push('Reduce form fields to improve completion rate')
  }
  if (!metrics.testimonials) {
    recommendations.push('Add customer testimonials for social proof')
  }
  if (metrics.pageLoadTime > 3) {
    recommendations.push('Optimize page load time for better conversion')
  }
  if (!metrics.mobileOptimized) {
    recommendations.push('Ensure mobile optimization for all devices')
  }

  return recommendations
}

export default {
  LANDING_PAGE_COPY,
  CTA_VARIATIONS,
  FORM_OPTIMIZATION,
  TRUST_SIGNALS,
  AB_TEST_VARIATIONS,
  CONVERSION_CHECKLIST,
  getLandingPageCopy,
  getCTAVariations,
  getFormConfig,
  getTrustSignals,
  getABTestVariations,
  calculateConversionScore,
  getOptimizationRecommendations,
}
