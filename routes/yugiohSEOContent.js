import { Router } from 'express'
import { asyncHandler, NotFoundError, ValidationError } from './errorHandler.js'

/**
 * Yu-Gi-Oh! SEO Content
 * Manages SEO-optimized content for cards and sets
 */

export function createYugiohSEOContentRoutes(pools) {
  const router = Router()

  /**
   * GET /api/yugioh/seo/content/:slug
   * Get SEO content by slug
   */
  router.get('/content/:slug', asyncHandler(async (req, res) => {
    const { slug } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [content] = await connection.execute(`
        SELECT * FROM yugioh_seo_content
        WHERE slug = ?
      `, [slug])

      if (content.length === 0) {
        throw new NotFoundError('Content not found')
      }

      res.json({
        success: true,
        data: content[0]
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/seo/cards/:cardId/content
   * Get SEO content for card
   */
  router.get('/cards/:cardId/content', asyncHandler(async (req, res) => {
    const { cardId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [content] = await connection.execute(`
        SELECT 
          id,
          title,
          meta_description,
          keywords,
          content,
          slug,
          published_at
        FROM yugioh_seo_content
        WHERE card_id = ?
        ORDER BY published_at DESC
      `, [cardId])

      res.json({
        success: true,
        data: content
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/seo/sets/:setId/content
   * Get SEO content for set
   */
  router.get('/sets/:setId/content', asyncHandler(async (req, res) => {
    const { setId } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [content] = await connection.execute(`
        SELECT 
          id,
          title,
          meta_description,
          keywords,
          content_type,
          slug,
          published_at
        FROM yugioh_seo_content
        WHERE set_id = ?
        ORDER BY published_at DESC
        LIMIT ? OFFSET ?
      `, [setId, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM yugioh_seo_content WHERE set_id = ?',
        [setId]
      )

      res.json({
        success: true,
        data: content,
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
   * POST /api/yugioh/seo/content
   * Create new SEO content
   */
  router.post('/content', asyncHandler(async (req, res) => {
    const { cardId, setId, contentType, title, metaDescription, keywords, content, slug } = req.body

    if (!title || !content || !slug) {
      throw new ValidationError('Missing required fields: title, content, slug')
    }

    if (!cardId && !setId) {
      throw new ValidationError('Either cardId or setId is required')
    }

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      // Check if slug already exists
      const [existing] = await connection.execute(
        'SELECT id FROM yugioh_seo_content WHERE slug = ?',
        [slug]
      )

      if (existing.length > 0) {
        throw new ValidationError('Slug already exists')
      }

      const [result] = await connection.execute(`
        INSERT INTO yugioh_seo_content (card_id, set_id, content_type, title, meta_description, keywords, content, slug)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [cardId || null, setId || null, contentType || 'guide', title, metaDescription || null, keywords || null, content, slug])

      res.json({
        success: true,
        data: {
          id: result.insertId,
          title,
          slug,
          contentType: contentType || 'guide'
        }
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * PUT /api/yugioh/seo/content/:contentId
   * Update SEO content
   */
  router.put('/content/:contentId', asyncHandler(async (req, res) => {
    const { contentId } = req.params
    const { title, metaDescription, keywords, content } = req.body

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      await connection.execute(`
        UPDATE yugioh_seo_content
        SET title = ?, meta_description = ?, keywords = ?, content = ?, updated_at = NOW()
        WHERE id = ?
      `, [title, metaDescription, keywords, content, contentId])

      res.json({
        success: true,
        message: 'Content updated successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * DELETE /api/yugioh/seo/content/:contentId
   * Delete SEO content
   */
  router.delete('/content/:contentId', asyncHandler(async (req, res) => {
    const { contentId } = req.params

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      await connection.execute(
        'DELETE FROM yugioh_seo_content WHERE id = ?',
        [contentId]
      )

      res.json({
        success: true,
        message: 'Content deleted successfully'
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/seo/content/type/:contentType
   * Get content by type
   */
  router.get('/content/type/:contentType', asyncHandler(async (req, res) => {
    const { contentType } = req.params
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20

    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const offset = (page - 1) * limit

      const [content] = await connection.execute(`
        SELECT 
          id,
          title,
          meta_description,
          keywords,
          slug,
          published_at
        FROM yugioh_seo_content
        WHERE content_type = ?
        ORDER BY published_at DESC
        LIMIT ? OFFSET ?
      `, [contentType, limit, offset])

      const [countResult] = await connection.execute(
        'SELECT COUNT(*) as total FROM yugioh_seo_content WHERE content_type = ?',
        [contentType]
      )

      res.json({
        success: true,
        data: content,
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
   * GET /api/yugioh/seo/sitemap
   * Get SEO sitemap data
   */
  router.get('/sitemap', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [content] = await connection.execute(`
        SELECT 
          slug,
          published_at as lastmod,
          CASE 
            WHEN content_type = 'guide' THEN 0.8
            WHEN content_type = 'review' THEN 0.7
            ELSE 0.6
          END as priority
        FROM yugioh_seo_content
        WHERE published_at IS NOT NULL
        ORDER BY published_at DESC
      `)

      res.json({
        success: true,
        data: content,
        count: content.length
      })
    } finally {
      await connection.release()
    }
  }))

  /**
   * GET /api/yugioh/seo/keywords
   * Get popular keywords
   */
  router.get('/keywords', asyncHandler(async (req, res) => {
    const connection = await pools['tex7275_Yugioh'].getConnection()

    try {
      const [keywords] = await connection.execute(`
        SELECT 
          keywords,
          COUNT(*) as usage_count
        FROM yugioh_seo_content
        WHERE keywords IS NOT NULL
        GROUP BY keywords
        ORDER BY usage_count DESC
        LIMIT 50
      `)

      res.json({
        success: true,
        data: keywords
      })
    } finally {
      await connection.release()
    }
  }))

  return router
}

export default {
  createYugiohSEOContentRoutes
}
