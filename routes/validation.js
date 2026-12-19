import DOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'

// Initialize DOMPurify with jsdom
const window = new JSDOM('').window
const purify = DOMPurify(window)

/**
 * Sanitize string input
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
export function sanitizeString(input) {
  if (typeof input !== 'string') return input
  return purify.sanitize(input, { ALLOWED_TAGS: [] })
}

/**
 * Sanitize HTML input
 * @param {string} input - HTML input to sanitize
 * @returns {string} Sanitized HTML
 */
export function sanitizeHTML(input) {
  if (typeof input !== 'string') return input
  return purify.sanitize(input, { ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'a', 'ul', 'ol', 'li'] })
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
export function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate URL format
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
export function validateURL(url) {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

/**
 * Validate required fields
 * @param {object} data - Data object to validate
 * @param {array} requiredFields - Array of required field names
 * @returns {object} { valid: boolean, errors: array }
 */
export function validateRequired(data, requiredFields) {
  const errors = []
  for (const field of requiredFields) {
    if (!data[field] || (typeof data[field] === 'string' && data[field].trim() === '')) {
      errors.push(`${field} is required`)
    }
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Validate field types
 * @param {object} data - Data object to validate
 * @param {object} schema - Schema defining expected types { fieldName: 'string|number|boolean|array|object' }
 * @returns {object} { valid: boolean, errors: array }
 */
export function validateTypes(data, schema) {
  const errors = []
  for (const [field, expectedType] of Object.entries(schema)) {
    if (field in data) {
      const actualType = Array.isArray(data[field]) ? 'array' : typeof data[field]
      if (actualType !== expectedType) {
        errors.push(`${field} must be of type ${expectedType}, got ${actualType}`)
      }
    }
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Validate field lengths
 * @param {object} data - Data object to validate
 * @param {object} limits - Limits defining min/max { fieldName: { min: number, max: number } }
 * @returns {object} { valid: boolean, errors: array }
 */
export function validateLengths(data, limits) {
  const errors = []
  for (const [field, { min, max }] of Object.entries(limits)) {
    if (field in data && typeof data[field] === 'string') {
      const length = data[field].length
      if (min && length < min) {
        errors.push(`${field} must be at least ${min} characters`)
      }
      if (max && length > max) {
        errors.push(`${field} must be at most ${max} characters`)
      }
    }
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Request validation middleware
 * @param {object} schema - Validation schema
 * @returns {function} Express middleware
 */
export function validationMiddleware(schema) {
  return (req, res, next) => {
    const data = req.body
    const errors = []

    // Validate required fields
    if (schema.required) {
      const { errors: requiredErrors } = validateRequired(data, schema.required)
      errors.push(...requiredErrors)
    }

    // Validate types
    if (schema.types) {
      const { errors: typeErrors } = validateTypes(data, schema.types)
      errors.push(...typeErrors)
    }

    // Validate lengths
    if (schema.lengths) {
      const { errors: lengthErrors } = validateLengths(data, schema.lengths)
      errors.push(...lengthErrors)
    }

    // Sanitize string fields
    if (schema.sanitize) {
      for (const field of schema.sanitize) {
        if (field in data && typeof data[field] === 'string') {
          data[field] = sanitizeString(data[field])
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', errors })
    }

    next()
  }
}

export default {
  sanitizeString,
  sanitizeHTML,
  validateEmail,
  validateURL,
  validateRequired,
  validateTypes,
  validateLengths,
  validationMiddleware
}
