import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! Set Reviews
 * Manages set reviews and ratings
 */

export function createYugiohSetReviewsRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/sets/:setId/reviews
   * Get reviews for a set
   */
  router.get('/:setId/reviews', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [reviews] = await connection.execute(`
        SELECT 
          id,
          title,
          content,
          rating,
          author,
          published_at
        FROM yugioh_set_reviews
        WHERE set_id = ?
        ORDER BY published_at DESC
        LIMIT ? OFFSET ?
      `, [setId, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM yugioh_set_reviews WHERE set_id = ?',
        [setId]
      )

      res.json({
        success: true,
        data: reviews,
        pagination: {
          page,
          limit,
          total: countResult[0].total,
          pages: Math.ceil(countResult[0].total / limit)
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/sets/:setId/reviews/:reviewId
   * Get specific review
   */
  router.get('/:setId/reviews/:reviewId', asyncHandler(async (req, res) => {
    const { setId, reviewId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [reviews] = await connection.execute(`
        SELECT * FROM yugioh_set_reviews
        WHERE id = ? AND set_id = ?
      `, [reviewId, setId])

      if (reviews.length === 0) {
        throw new NotFoundError('Review not found')
      }

      res.json({
        success: true,
        data: reviews[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/yugioh/sets/:setId/reviews
   * Create a new review
   */
  router.post('/:setId/reviews', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const { title, content, rating, author } = req.body

    if (!title || !content || !rating) {
      throw new ValidationError('Missing required fields: title, content, rating')
    }

    if (rating < 1 || rating > 10) {
      throw new ValidationError('Rating must be between 1 and 10')
    }

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      // Verify set exists
      const [sets] = await connection.execute(
        'SELECT id FROM yugioh_sets WHERE id = ?',
        [setId]
      )

      if (sets.length === 0) {
        throw new NotFoundError('Set not found')
      }

      const [result] = await connection.execute(`
        INSERT INTO yugioh_set_reviews (set_id, title, content, rating, author)
        VALUES (?, ?, ?, ?, ?)
      `, [setId, title, content, rating, author || 'Anonymous'])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          setId,
          title,
          rating,
          author: author || 'Anonymous'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/yugioh/sets/:setId/reviews/:reviewId
   * Update review
   */
  router.put('/:setId/reviews/:reviewId', asyncHandler(async (req, res) => {
    const { setId, reviewId } = req.params
    const { title, content, rating } = req.body

    if (rating && (rating < 1 || rating > 10)) {
      throw new ValidationError('Rating must be between 1 and 10')
    }

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      await connection.execute(`
        UPDATE yugioh_set_reviews
        SET title = ?, content = ?, rating = ?, updated_at = NOW()
        WHERE id = ? AND set_id = ?
      `, [title, content, rating, reviewId, setId])

      res.json({
        success: true,
        message: 'Review updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * DELETE /api/yugioh/sets/:setId/reviews/:reviewId
   * Delete review
   */
  router.delete('/:setId/reviews/:reviewId', asyncHandler(async (req, res) => {
    const { setId, reviewId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      await connection.execute(
        'DELETE FROM yugioh_set_reviews WHERE id = ? AND set_id = ?',
        [reviewId, setId]
      )

      res.json({
        success: true,
        message: 'Review deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/sets/:setId/reviews/rating/average
   * Get average rating for set
   */
  router.get('/:setId/reviews/rating/average', asyncHandler(async (req, res) => {
    const { setId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [stats] = await connection.execute(`
        SELECT 
          COUNT(*) as total_reviews,
          ROUND(AVG(rating), 2) as average_rating,
          MIN(rating) as min_rating,
          MAX(rating) as max_rating
        FROM yugioh_set_reviews
        WHERE set_id = ?
      `, [setId])

      res.json({
        success: true,
        data: stats[0],
        setId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/reviews/top-rated
   * Get top-rated sets
   */
  router.get('/top-rated', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 10

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [topSets] = await connection.execute(`
        SELECT 
          ys.id,
          ys.name,
          ys.code,
          ROUND(AVG(ysr.rating), 2) as average_rating,
          COUNT(ysr.id) as review_count
        FROM yugioh_set_reviews ysr
        JOIN yugioh_sets ys ON ysr.set_id = ys.id
        GROUP BY ys.id, ys.name, ys.code
        ORDER BY average_rating DESC
        LIMIT ?
      `, [limit])

      res.json({
        success: true,
        data: topSets
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createYugiohSetReviewsRoutes
}
