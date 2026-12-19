/**
 * Performance Optimization Utilities
 * Helps achieve Core Web Vitals targets:
 * - LCP (Largest Contentful Paint) < 2.5s
 * - FID (First Input Delay) < 100ms
 * - CLS (Cumulative Layout Shift) < 0.1
 */

/**
 * Image Optimization Helper
 * Generates responsive image srcset and sizes
 */
export function generateImageSrcSet(imagePath, sizes = [320, 640, 1024, 1280]) {
  return sizes.map(size => `${imagePath}?w=${size} ${size}w`).join(', ')
}

/**
 * Lazy Loading Configuration
 * For images and components
 */
export const LAZY_LOAD_CONFIG = {
  threshold: 0.1,
  rootMargin: '50px',
}

/**
 * Code Splitting Recommendations
 * Routes that should be code-split
 */
export const CODE_SPLIT_ROUTES = [
  { path: '/mycards', name: 'MyCards' },
  { path: '/learn', name: 'Learn' },
  { path: '/research', name: 'Research' },
  { path: '/blog', name: 'Blog' },
  { path: '/analytics', name: 'Analytics' },
]

/**
 * Cache Strategy Configuration
 */
export const CACHE_STRATEGY = {
  // Static assets - cache for 1 year
  static: {
    maxAge: 31536000,
    immutable: true,
  },
  // HTML - no cache, revalidate
  html: {
    maxAge: 0,
    mustRevalidate: true,
  },
  // API responses - cache for 5 minutes
  api: {
    maxAge: 300,
    sMaxAge: 300,
  },
  // Images - cache for 30 days
  images: {
    maxAge: 2592000,
    sMaxAge: 2592000,
  },
}

/**
 * Web Vitals Monitoring
 * Tracks Core Web Vitals metrics
 */
export function initWebVitalsMonitoring() {
  if (typeof window === 'undefined') return

  // Largest Contentful Paint (LCP)
  if ('PerformanceObserver' in window) {
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1]
        console.log('LCP:', lastEntry.renderTime || lastEntry.loadTime)
      })
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] })
    } catch (e) {
      console.warn('LCP monitoring not supported')
    }
  }

  // First Input Delay (FID)
  if ('PerformanceObserver' in window) {
    try {
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        entries.forEach((entry) => {
          console.log('FID:', entry.processingDuration)
        })
      })
      fidObserver.observe({ entryTypes: ['first-input'] })
    } catch (e) {
      console.warn('FID monitoring not supported')
    }
  }

  // Cumulative Layout Shift (CLS)
  if ('PerformanceObserver' in window) {
    try {
      let clsValue = 0
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value
            console.log('CLS:', clsValue)
          }
        }
      })
      clsObserver.observe({ entryTypes: ['layout-shift'] })
    } catch (e) {
      console.warn('CLS monitoring not supported')
    }
  }
}

/**
 * Performance Metrics Helper
 * Measures page load performance
 */
export function measurePagePerformance() {
  if (typeof window === 'undefined') return null

  const perfData = window.performance.timing
  const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart
  const connectTime = perfData.responseEnd - perfData.requestStart
  const renderTime = perfData.domComplete - perfData.domLoading
  const domReadyTime = perfData.domContentLoadedEventEnd - perfData.navigationStart

  return {
    pageLoadTime,
    connectTime,
    renderTime,
    domReadyTime,
  }
}

/**
 * Resource Hints
 * Preload, prefetch, preconnect directives
 */
export const RESOURCE_HINTS = {
  preconnect: [
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
    'https://cdn.jsdelivr.net',
  ],
  prefetch: [
    '/api/mycards/summary',
    '/api/research/popular',
  ],
  preload: [
    { href: '/fonts/main.woff2', as: 'font', type: 'font/woff2', crossOrigin: true },
  ],
}

/**
 * Debounce Helper
 * Reduces function call frequency for better performance
 */
export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle Helper
 * Limits function call frequency
 */
export function throttle(func, limit) {
  let inThrottle
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Request Idle Callback Polyfill
 * Schedules work during idle time
 */
export function scheduleIdleTask(callback) {
  if ('requestIdleCallback' in window) {
    return window.requestIdleCallback(callback)
  } else {
    return setTimeout(callback, 1)
  }
}

/**
 * Intersection Observer Helper
 * For lazy loading and visibility detection
 */
export function observeElement(element, callback, options = LAZY_LOAD_CONFIG) {
  if (!('IntersectionObserver' in window)) {
    callback(element)
    return
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        callback(entry.target)
        observer.unobserve(entry.target)
      }
    })
  }, options)

  observer.observe(element)
  return observer
}

export default {
  generateImageSrcSet,
  LAZY_LOAD_CONFIG,
  CODE_SPLIT_ROUTES,
  CACHE_STRATEGY,
  initWebVitalsMonitoring,
  measurePagePerformance,
  RESOURCE_HINTS,
  debounce,
  throttle,
  scheduleIdleTask,
  observeElement,
}
