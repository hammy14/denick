/**
 * Custom error class for API errors
 */
export class APIError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message)
    this.statusCode = statusCode
    this.details = details
    this.timestamp = new Date().toISOString()
  }
}

/**
 * Validation error
 */
export class ValidationError extends APIError {
  constructor(message, details = null) {
    super(message, 400, details)
    this.name = 'ValidationError'
  }
}

/**
 * Authentication error
 */
export class AuthenticationError extends APIError {
  constructor(message = 'Authentication failed') {
    super(message, 401)
    this.name = 'AuthenticationError'
  }
}

/**
 * Authorization error
 */
export class AuthorizationError extends APIError {
  constructor(message = 'Access denied') {
    super(message, 403)
    this.name = 'AuthorizationError'
  }
}

/**
 * Not found error
 */
export class NotFoundError extends APIError {
  constructor(message = 'Resource not found') {
    super(message, 404)
    this.name = 'NotFoundError'
  }
}

/**
 * Conflict error
 */
export class ConflictError extends APIError {
  constructor(message = 'Resource conflict') {
    super(message, 409)
    this.name = 'ConflictError'
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends APIError {
  constructor(message = 'Too many requests') {
    super(message, 429)
    this.name = 'RateLimitError'
  }
}

/**
 * Internal server error
 */
export class InternalServerError extends APIError {
  constructor(message = 'Internal server error', details = null) {
    super(message, 500, details)
    this.name = 'InternalServerError'
  }
}

/**
 * Format error response
 * @param {Error} error - Error object
 * @returns {object} Formatted error response
 */
export function formatErrorResponse(error) {
  if (error instanceof APIError) {
    return {
      error: error.message,
      statusCode: error.statusCode,
      name: error.name,
      details: error.details,
      timestamp: error.timestamp
    }
  }

  // Handle database errors
  if (error.code === 'ER_DUP_ENTRY') {
    return {
      error: 'Duplicate entry',
      statusCode: 409,
      name: 'ConflictError',
      details: error.message,
      timestamp: new Date().toISOString()
    }
  }

  if (error.code === 'ER_NO_REFERENCED_ROW') {
    return {
      error: 'Invalid reference',
      statusCode: 400,
      name: 'ValidationError',
      details: error.message,
      timestamp: new Date().toISOString()
    }
  }

  // Handle generic errors
  return {
    error: error.message || 'Internal server error',
    statusCode: error.statusCode || 500,
    name: error.name || 'Error',
    timestamp: new Date().toISOString()
  }
}

/**
 * Global error handler middleware
 * @param {Error} err - Error object
 * @param {object} req - Express request
 * @param {object} res - Express response
 * @param {function} next - Express next
 */
export function errorHandler(err, req, res, _next) {
  const errorResponse = formatErrorResponse(err)

  // Always log the full error server-side.
  console.error(`[${errorResponse.timestamp}] ${errorResponse.name}: ${errorResponse.error}`)
  if (errorResponse.details) {
    console.error(`Details: ${errorResponse.details}`)
  }

  // Client-facing body. In production, redact internals for 5xx so raw
  // messages/stack/DB details are never leaked; 4xx client errors keep their
  // (safe) messages.
  const isProd = process.env.NODE_ENV === 'production'
  const body = {
    error: errorResponse.error,
    name: errorResponse.name,
    statusCode: errorResponse.statusCode,
    timestamp: errorResponse.timestamp,
  }
  if (errorResponse.details && !isProd) body.details = errorResponse.details
  if (isProd && errorResponse.statusCode >= 500) {
    body.error = 'Internal server error'
    delete body.name
  }

  res.status(errorResponse.statusCode).json(body)
}

/**
 * Async error wrapper
 * @param {function} fn - Async function to wrap
 * @returns {function} Wrapped function
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export default {
  APIError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalServerError,
  formatErrorResponse,
  errorHandler,
  asyncHandler
}
