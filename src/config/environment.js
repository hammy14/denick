/**
 * Environment-based configuration
 * Centralizes all environment-specific settings
 */

const ENV = process.env.NODE_ENV || 'development'
const API_URL = process.env.VITE_API_URL || 'http://localhost:3001'
const BASE_URL = process.env.BASE_URL || 'http://localhost:3001'

export const config = {
  // Environment
  env: ENV,
  isDev: ENV === 'development',
  isProd: ENV === 'production',
  isTest: ENV === 'test',

  // API Configuration
  api: {
    baseUrl: API_URL,
    timeout: 30000,
    retries: 3,
    retryDelay: 1000,
  },

  // Base URL for SEO and sitemap
  baseUrl: BASE_URL,

  // Feature Flags
  features: {
    analytics: true,
    socialMedia: true,
    projectTracker: true,
    contentManagement: true,
    seoTools: true,
    reddit: true,
    logging: true,
  },

  // Logging Configuration
  logging: {
    enabled: true,
    level: ENV === 'production' ? 'warn' : 'debug',
    console: true,
    file: ENV === 'production',
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5,
  },

  // Cache Configuration
  cache: {
    enabled: true,
    ttl: ENV === 'production' ? 3600 : 300, // 1 hour in prod, 5 min in dev
    maxSize: 100,
  },

  // Rate Limiting
  rateLimit: {
    enabled: true,
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: ENV === 'production' ? 100 : 1000,
  },

  // Security
  security: {
    corsEnabled: true,
    helmetEnabled: true,
    csrfProtection: ENV === 'production',
  },

  // UI Configuration
  ui: {
    theme: 'light',
    animationsEnabled: true,
    compactMode: false,
  },

  // Pagination
  pagination: {
    defaultPageSize: 50,
    maxPageSize: 500,
  },

  // Timeouts
  timeouts: {
    api: 30000,
    upload: 60000,
    download: 60000,
  },
}

/**
 * Get a configuration value with optional default
 * @param {string} path - Dot-notation path (e.g., 'api.baseUrl')
 * @param {*} defaultValue - Default value if not found
 * @returns {*} Configuration value
 */
export function getConfig(path, defaultValue = undefined) {
  const keys = path.split('.')
  let value = config

  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key]
    } else {
      return defaultValue
    }
  }

  return value
}

/**
 * Check if a feature is enabled
 * @param {string} featureName - Feature name
 * @returns {boolean} Whether feature is enabled
 */
export function isFeatureEnabled(featureName) {
  return config.features[featureName] ?? false
}

/**
 * Get environment-specific value
 * @param {*} devValue - Value for development
 * @param {*} prodValue - Value for production
 * @returns {*} Environment-specific value
 */
export function getEnvValue(devValue, prodValue) {
  return config.isDev ? devValue : prodValue
}

export default config
