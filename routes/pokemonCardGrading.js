import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Pokémon Card Grading Integration
 * Integrates with card grading services (PSA, BGS, CGC)
 */

export function createPokemonCardGradingRoutes(pools) {
  const router = Router()

  /**
   * POST /api/pokemon/grading/submission
   * Create grading submission
   */
  router.post('/submission', asyncHandler(async (req, res) => {
    const { cardId, gradingService, expectedGrade, notes } = req.body
    const userId = req.user?.id

    if (!cardId || !gradingService) {
      throw new ValidationError('Card ID and grading service are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_grading_submissions (user_id, card_id, grading_service, expected_grade, notes, status)
        VALUES (?, ?, ?, ?, ?, 'Pending')
      `, [userId, cardId, gradingService, expectedGrade || null, notes || null])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          cardId,
          gradingService,
          status: 'Pending'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/grading/submissions
   * Get user's grading submissions
   */
  router.get('/submissions', asyncHandler(async (req, res) => {
    const userId = req.user?.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [submissions] = await connection.execute(`
        SELECT 
          pgs.*,
          pc.name,
          pc.image_url,
          pc.rarity
        FROM pokemon_grading_submissions pgs
        JOIN pokemon_cards pc ON pgs.card_id = pc.id
        WHERE pgs.user_id = ?
        ORDER BY pgs.created_at DESC
        LIMIT ? OFFSET ?
      `, [userId, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM pokemon_grading_submissions WHERE user_id = ?',
        [userId]
      )

      res.json({
        success: true,
        data: submissions,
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
   * GET /api/pokemon/grading/submissions/:submissionId
   * Get grading submission details
   */
  router.get('/submissions/:submissionId', asyncHandler(async (req, res) => {
    const { submissionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [submissions] = await connection.execute(`
        SELECT 
          pgs.*,
          pc.name,
          pc.image_url,
          pc.rarity,
          pcp.usd_price
        FROM pokemon_grading_submissions pgs
        JOIN pokemon_cards pc ON pgs.card_id = pc.id
        LEFT JOIN pokemon_card_prices pcp ON pgs.card_id = pcp.card_id
        WHERE pgs.id = ?
      `, [submissionId])

      if (submissions.length === 0) {
        throw new NotFoundError('Submission not found')
      }

      res.json({
        success: true,
        data: submissions[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/pokemon/grading/submissions/:submissionId
   * Update grading submission
   */
  router.put('/submissions/:submissionId', asyncHandler(async (req, res) => {
    const { submissionId } = req.params
    const { status, grade, certificateNumber, notes } = req.body

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      await connection.execute(`
        UPDATE pokemon_grading_submissions
        SET status = ?, grade = ?, certificate_number = ?, notes = ?, updated_at = NOW()
        WHERE id = ?
      `, [status, grade || null, certificateNumber || null, notes || null, submissionId])

      res.json({
        success: true,
        message: 'Submission updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/grading/grades
   * Get grading statistics
   */
  router.get('/grades', asyncHandler(async (req, res) => {
    const userId = req.user?.id

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [gradeStats] = await connection.execute(`
        SELECT 
          grade,
          COUNT(*) as count,
          ROUND(AVG(pcp.usd_price), 2) as avg_price
        FROM pokemon_grading_submissions pgs
        LEFT JOIN pokemon_card_prices pcp ON pgs.card_id = pcp.card_id
        WHERE pgs.user_id = ? AND pgs.grade IS NOT NULL
        GROUP BY grade
        ORDER BY grade DESC
      `, [userId])

      const [serviceStats] = await connection.execute(`
        SELECT 
          grading_service,
          COUNT(*) as total_submissions,
          SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending
        FROM pokemon_grading_submissions
        WHERE user_id = ?
        GROUP BY grading_service
      `, [userId])

      res.json({
        success: true,
        data: {
          gradeDistribution: gradeStats,
          serviceStats: serviceStats
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/grading/services
   * Get supported grading services
   */
  router.get('/services', asyncHandler(async (req, res) => {
    const services = [
      {
        id: 'PSA',
        name: 'Professional Sports Authenticator',
        grades: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'],
        turnaround: '30-60 days',
        website: 'https://www.psacard.com'
      },
      {
        id: 'BGS',
        name: 'Beckett Grading Services',
        grades: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'],
        turnaround: '20-45 days',
        website: 'https://www.beckett.com'
      },
      {
        id: 'CGC',
        name: 'CGC Cards',
        grades: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'],
        turnaround: '15-30 days',
        website: 'https://www.cgccard.com'
      }
    ]

    res.json({
      success: true,
      data: services
    })
  }))

  /**
   * GET /api/pokemon/grading/price-impact/:grade
   * Get price impact by grade
   */
  router.get('/price-impact/:grade', asyncHandler(async (req, res) => {
    const { grade } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [priceData] = await connection.execute(`
        SELECT 
          pgs.grade,
          COUNT(*) as card_count,
          ROUND(AVG(pcp.usd_price), 2) as avg_price,
          MIN(pcp.usd_price) as min_price,
          MAX(pcp.usd_price) as max_price
        FROM pokemon_grading_submissions pgs
        LEFT JOIN pokemon_card_prices pcp ON pgs.card_id = pcp.card_id
        WHERE pgs.grade = ?
        GROUP BY pgs.grade
      `, [grade])

      if (priceData.length === 0) {
        throw new NotFoundError('No graded cards found for this grade')
      }

      res.json({
        success: true,
        data: priceData[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/grading/collection-grades/:collectionId
   * Get grading status for collection cards
   */
  router.get('/collection-grades/:collectionId', asyncHandler(async (req, res) => {
    const { collectionId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [grades] = await connection.execute(`
        SELECT 
          pcc.card_id,
          pc.name,
          pcc.quantity,
          pgs.grade,
          pgs.grading_service,
          pgs.status,
          pcp.usd_price
        FROM pokemon_collection_cards pcc
        JOIN pokemon_cards pc ON pcc.card_id = pc.id
        LEFT JOIN pokemon_grading_submissions pgs ON pcc.card_id = pgs.card_id
        LEFT JOIN pokemon_card_prices pcp ON pcc.card_id = pcp.card_id
        WHERE pcc.collection_id = ?
        ORDER BY pc.name
      `, [collectionId])

      const summary = {
        totalCards: grades.length,
        graded: grades.filter(g => g.grade).length,
        ungraded: grades.filter(g => !g.grade).length,
        pending: grades.filter(g => g.status === 'Pending').length
      }

      res.json({
        success: true,
        data: {
          cards: grades,
          summary
        }
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCardGradingRoutes
}
