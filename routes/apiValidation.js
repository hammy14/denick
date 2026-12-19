import { ValidationError } from './errorHandler.js'
import { createLogger } from './logger.js'

const logger = createLogger('apiValidation')

/**
 * API Validation Service
 * Unified validation for all API endpoints
 */

/**
 * Validate pagination parameters
 */
export function validatePagination(page, pageSize, maxPageSize = 100) {
  const pageNum = parseInt(page) || 1
  const pageSizeNum = parseInt(pageSize) || 20

  if (pageNum < 1) {
    throw new ValidationError('Page must be greater than 0')
  }

  if (pageSizeNum < 1) {
    throw new ValidationError('Page size must be greater than 0')
  }

  if (pageSizeNum > maxPageSize) {
    throw new ValidationError(`Page size cannot exceed ${maxPageSize}`)
  }

  return { page: pageNum, pageSize: pageSizeNum }
}

/**
 * Validate search query
 */
export function validateSearchQuery(query, minLength = 1, maxLength = 100) {
  if (!query || typeof query !== 'string') {
    throw new ValidationError('Search query must be a string')
  }

  const trimmed = query.trim()

  if (trimmed.length < minLength) {
    throw new ValidationError(`Search query must be at least ${minLength} character(s)`)
  }

  if (trimmed.length > maxLength) {
    throw new ValidationError(`Search query cannot exceed ${maxLength} characters`)
  }

  return trimmed
}

/**
 * Validate ID parameter
 */
export function validateId(id, fieldName = 'ID') {
  if (!id || typeof id !== 'string') {
    throw new ValidationError(`${fieldName} must be a non-empty string`)
  }

  const trimmed = id.trim()

  if (trimmed.length === 0) {
    throw new ValidationError(`${fieldName} cannot be empty`)
  }

  if (trimmed.length > 100) {
    throw new ValidationError(`${fieldName} cannot exceed 100 characters`)
  }

  return trimmed
}

/**
 * Validate number range
 */
export function validateNumberRange(value, min, max, fieldName = 'Value') {
  const num = parseFloat(value)

  if (isNaN(num)) {
    throw new ValidationError(`${fieldName} must be a number`)
  }

  if (num < min) {
    throw new ValidationError(`${fieldName} must be at least ${min}`)
  }

  if (num > max) {
    throw new ValidationError(`${fieldName} cannot exceed ${max}`)
  }

  return num
}

/**
 * Validate enum value
 */
export function validateEnum(value, allowedValues, fieldName = 'Value') {
  if (!allowedValues.includes(value)) {
    throw new ValidationError(
      `${fieldName} must be one of: ${allowedValues.join(', ')}`
    )
  }

  return value
}

/**
 * Validate email
 */
export function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!email || !emailRegex.test(email)) {
    throw new ValidationError('Invalid email address')
  }

  return email.toLowerCase()
}

/**
 * Validate URL
 */
export function validateUrl(url) {
  try {
    new URL(url)
    return url
  } catch (error) {
    throw new ValidationError('Invalid URL')
  }
}

/**
 * Validate array
 */
export function validateArray(value, minLength = 0, maxLength = 1000, fieldName = 'Array') {
  if (!Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be an array`)
  }

  if (value.length < minLength) {
    throw new ValidationError(`${fieldName} must have at least ${minLength} item(s)`)
  }

  if (value.length > maxLength) {
    throw new ValidationError(`${fieldName} cannot exceed ${maxLength} items`)
  }

  return value
}

/**
 * Validate object
 */
export function validateObject(value, fieldName = 'Object') {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be an object`)
  }

  return value
}

/**
 * Validate string
 */
export function validateString(value, minLength = 0, maxLength = 1000, fieldName = 'String') {
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`)
  }

  if (value.length < minLength) {
    throw new ValidationError(`${fieldName} must be at least ${minLength} character(s)`)
  }

  if (value.length > maxLength) {
    throw new ValidationError(`${fieldName} cannot exceed ${maxLength} characters`)
  }

  return value
}

/**
 * Validate boolean
 */
export function validateBoolean(value, fieldName = 'Boolean') {
  if (typeof value !== 'boolean') {
    throw new ValidationError(`${fieldName} must be a boolean`)
  }

  return value
}

/**
 * Sanitize string (remove dangerous characters)
 */
export function sanitizeString(value) {
  if (typeof value !== 'string') return value

  return value
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/['"]/g, '') // Remove quotes
    .trim()
}

/**
 * Validate deck cards
 */
export function validateDeckCards(cards, minCards = 40, maxCards = 60) {
  validateArray(cards, 1, 1000, 'Cards')

  let totalCards = 0
  for (const card of cards) {
    validateObject(card, 'Card')

    if (!card.id) {
      throw new ValidationError('Each card must have an id')
    }

    if (!card.quantity || card.quantity < 1) {
      throw new ValidationError('Each card must have a quantity of at least 1')
    }

    if (card.quantity > 4) {
      throw new ValidationError('Card quantity cannot exceed 4')
    }

    totalCards += card.quantity
  }

  if (totalCards < minCards) {
    throw new ValidationError(`Deck must have at least ${minCards} cards`)
  }

  if (totalCards > maxCards) {
    throw new ValidationError(`Deck cannot exceed ${maxCards} cards`)
  }

  return { cards, totalCards }
}

/**
 * Validate timeframe
 */
export function validateTimeframe(timeframe, allowedTimeframes = ['day', 'week', 'month']) {
  return validateEnum(timeframe, allowedTimeframes, 'Timeframe')
}

/**
 * Validate limit
 */
export function validateLimit(limit, minLimit = 1, maxLimit = 100) {
  return validateNumberRange(limit, minLimit, maxLimit, 'Limit')
}

/**
 * Validate query parameters
 */
export function validateQueryParams(params, schema) {
  const validated = {}

  for (const [key, rules] of Object.entries(schema)) {
    const value = params[key]

    if (rules.required && !value) {
      throw new ValidationError(`${key} is required`)
    }

    if (value) {
      if (rules.type === 'string') {
        validated[key] = validateString(value, rules.minLength || 0, rules.maxLength || 1000, key)
      } else if (rules.type === 'number') {
        validated[key] = validateNumberRange(value, rules.min || 0, rules.max || Infinity, key)
      } else if (rules.type === 'enum') {
        validated[key] = validateEnum(value, rules.values, key)
      } else if (rules.type === 'email') {
        validated[key] = validateEmail(value)
      } else if (rules.type === 'url') {
        validated[key] = validateUrl(value)
      } else if (rules.type === 'boolean') {
        validated[key] = validateBoolean(value === 'true' || value === true, key)
      }
    } else if (rules.default !== undefined) {
      validated[key] = rules.default
    }
  }

  return validated
}

/**
 * Validate request body
 */
export function validateRequestBody(body, schema) {
  if (!body) {
    throw new ValidationError('Request body is required')
  }

  return validateQueryParams(body, schema)
}

logger.info('API Validation service initialized')

export default {
  validatePagination,
  validateSearchQuery,
  validateId,
  validateNumberRange,
  validateEnum,
  validateEmail,
  validateUrl,
  validateArray,
  validateObject,
  validateString,
  validateBoolean,
  sanitizeString,
  validateDeckCards,
  validateTimeframe,
  validateLimit,
  validateQueryParams,
  validateRequestBody
}
