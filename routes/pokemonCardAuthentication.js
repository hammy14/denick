import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'
import crypto from 'crypto'

/**
 * Pokémon Card Authentication System
 * Implements card authentication and verification
 */

export function createPokemonCardAuthenticationRoutes(pools) {
  const router = Router()

  /**
   * POST /api/pokemon/authentication/verify
   * Verify card authenticity
   */
  router.post('/verify', asyncHandler(async (req, res) => {
    const { cardId, serialNumber, images } = req.body
    const userId = req.user?.id

    if (!cardId || !serialNumber) {
      throw new ValidationError('Card ID and serial number are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      // Generate authentication token
      const authToken = crypto.randomBytes(32).toString('hex')
      const verificationHash = crypto.createHash('sha256').update(`${cardId}${serialNumber}${Date.now()}`).digest('hex')

      const [result] = await connection.execute(`
        INSERT INTO pokemon_card_authentication (user_id, card_id, serial_number, auth_token, verification_hash, status, images)
        VALUES (?, ?, ?, ?, ?, 'Pending', ?)
      `, [userId, cardId, serialNumber, authToken, verificationHash, images ? JSON.stringify(images) : null])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          authToken,
          verificationHash,
          status: 'Pending'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/authentication/verify/:authToken
   * Check verification status
   */
  router.get('/verify/:authToken', asyncHandler(async (req, res) => {
    const { authToken } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [records] = await connection.execute(`
        SELECT 
          pca.*,
          pc.name,
          pc.image_url,
          pc.rarity
        FROM pokemon_card_authentication pca
        JOIN pokemon_cards pc ON pca.card_id = pc.id
        WHERE pca.auth_token = ?
      `, [authToken])

      if (records.length === 0) {
        throw new NotFoundError('Authentication record not found')
      }

      res.json({
        success: true,
        data: records[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/authentication/submit-evidence
   * Submit authentication evidence
   */
  router.post('/submit-evidence', asyncHandler(async (req, res) => {
    const { authId, evidenceType, evidenceData, notes } = req.body
    const userId = req.user?.id

    if (!authId || !evidenceType) {
      throw new ValidationError('Authentication ID and evidence type are required')
    }

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [result] = await connection.execute(`
        INSERT INTO pokemon_authentication_evidence (auth_id, evidence_type, evidence_data, notes, submitted_by)
        VALUES (?, ?, ?, ?, ?)
      `, [authId, evidenceType, evidenceData || null, notes || null, userId])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          authId,
          evidenceType,
          status: 'Submitted'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/authentication/:authId/evidence
   * Get authentication evidence
   */
  router.get('/:authId/evidence', asyncHandler(async (req, res) => {
    const { authId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [evidence] = await connection.execute(`
        SELECT * FROM pokemon_authentication_evidence
        WHERE auth_id = ?
        ORDER BY created_at DESC
      `, [authId])

      res.json({
        success: true,
        data: evidence
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * POST /api/pokemon/authentication/:authId/verify
   * Verify authentication (admin only)
   */
  router.post('/:authId/verify', asyncHandler(async (req, res) => {
    const { authId } = req.params
    const { isAuthentic, notes, verifiedBy } = req.body

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const status = isAuthentic ? 'Verified' : 'Counterfeit'

      await connection.execute(`
        UPDATE pokemon_card_authentication
        SET status = ?, verification_notes = ?, verified_by = ?, verified_at = NOW()
        WHERE id = ?
      `, [status, notes || null, verifiedBy || null, authId])

      res.json({
        success: true,
        message: `Card marked as ${status}`,
        data: {
          authId,
          status
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/authentication/card/:cardId
   * Get authentication history for card
   */
  router.get('/card/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [records] = await connection.execute(`
        SELECT 
          pca.*,
          COUNT(pae.id) as evidence_count
        FROM pokemon_card_authentication pca
        LEFT JOIN pokemon_authentication_evidence pae ON pca.id = pae.auth_id
        WHERE pca.card_id = ?
        GROUP BY pca.id
        ORDER BY pca.created_at DESC
      `, [cardId])

      res.json({
        success: true,
        data: records,
        cardId
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/authentication/statistics
   * Get authentication statistics
   */
  router.get('/statistics', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [stats] = await connection.execute(`
        SELECT 
          status,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM pokemon_card_authentication), 2) as percentage
        FROM pokemon_card_authentication
        GROUP BY status
      `)

      const [recentVerifications] = await connection.execute(`
        SELECT 
          DATE(verified_at) as date,
          COUNT(*) as verified_count,
          SUM(CASE WHEN status = 'Verified' THEN 1 ELSE 0 END) as authentic,
          SUM(CASE WHEN status = 'Counterfeit' THEN 1 ELSE 0 END) as counterfeit
        FROM pokemon_card_authentication
        WHERE verified_at IS NOT NULL
        GROUP BY DATE(verified_at)
        ORDER BY date DESC
        LIMIT 30
      `)

      res.json({
        success: true,
        data: {
          statusBreakdown: stats,
          recentVerifications
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/pokemon/authentication/risk-assessment/:cardId
   * Get risk assessment for card
   */
  router.get('/risk-assessment/:cardId', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Pokemon'].getConnection()

    try {
      const [card] = await connection.execute(
        'SELECT * FROM pokemon_cards WHERE id = ?',
        [cardId]
      )

      if (card.length === 0) {
        throw new NotFoundError('Card not found')
      }

      const [authRecords] = await connection.execute(`
        SELECT 
          status,
          COUNT(*) as count
        FROM pokemon_card_authentication
        WHERE card_id = ?
        GROUP BY status
      `, [cardId])

      const [priceData] = await connection.execute(`
        SELECT usd_price FROM pokemon_card_prices WHERE card_id = ?
      `, [cardId])

      // Calculate risk score
      let riskScore = 0
      const counterfeitCount = authRecords.find(r => r.status === 'Counterfeit')?.count || 0
      const verifiedCount = authRecords.find(r => r.status === 'Verified')?.count || 0
      const totalRecords = authRecords.reduce((sum, r) => sum + r.count, 0)

      if (totalRecords > 0) {
        riskScore = (counterfeitCount / totalRecords) * 100
      }

      // High-value cards have higher risk
      if (priceData.length > 0 && priceData[0].usd_price > 1000) {
        riskScore += 10
      }

      const riskLevel = riskScore < 5 ? 'Low' : riskScore < 20 ? 'Medium' : 'High'

      res.json({
        success: true,
        data: {
          cardId,
          riskScore: riskScore.toFixed(2),
          riskLevel,
          authenticationRecords: {
            verified: verifiedCount,
            counterfeit: counterfeitCount,
            pending: authRecords.find(r => r.status === 'Pending')?.count || 0,
            total: totalRecords
          },
          recommendations: riskLevel === 'High' ? [
            'Request professional grading',
            'Verify with multiple authentication services',
            'Check for known counterfeits'
          ] : []
        }
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createPokemonCardAuthenticationRoutes
}
