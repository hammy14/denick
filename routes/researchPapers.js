/**
 * Research Paper Integration & Publication Routes
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'

const router = Router()

// Mock service for now
const researchPaperService = {
  getPapers: async () => ({ papers: [], count: 0 }),
  getPaperById: async () => ({}),
  searchPapers: async () => ({ papers: [], count: 0 }),
  getCitations: async () => ({}),
  addPaper: async () => ({}),
  updatePaper: async () => ({}),
  getPublicationStats: async () => ({}),
  getAuthorProfile: async () => ({}),
  getRecommendations: async () => ({ recommendations: [] }),
  exportPapersToCSV: async () => ''
}

router.get('/papers', requireAuth, async (req, res) => {
  try {
    const result = await researchPaperService.getPapers()
    res.json({ ok: true, data: result })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch papers' })
  }
})

router.get('/papers/:paperId', requireAuth, async (req, res) => {
  try {
    const paper = await researchPaperService.getPaperById(req.params.paperId)
    res.json({ ok: true, data: paper })
  } catch (error) {
    res.status(404).json({ ok: false, error: 'Paper not found' })
  }
})

router.post('/papers', requireAuth, async (req, res) => {
  try {
    const result = await researchPaperService.addPaper(req.body)
    res.status(201).json({ ok: true, data: result })
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message })
  }
})

router.get('/search', requireAuth, async (req, res) => {
  try {
    const result = await researchPaperService.searchPapers(req.query.q)
    res.json({ ok: true, data: result })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to search papers' })
  }
})

router.get('/citations/:paperId', requireAuth, async (req, res) => {
  try {
    const citations = await researchPaperService.getCitations(req.params.paperId)
    res.json({ ok: true, data: { citations } })
  } catch (error) {
    res.status(404).json({ ok: false, error: 'Paper not found' })
  }
})

router.put('/papers/:paperId', requireAuth, async (req, res) => {
  try {
    const result = await researchPaperService.updatePaper(req.params.paperId, req.body)
    res.json({ ok: true, data: result })
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message })
  }
})

router.get('/stats', requireAuth, async (req, res) => {
  try {
    const stats = await researchPaperService.getPublicationStats()
    res.json({ ok: true, data: stats })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch statistics' })
  }
})

router.get('/authors/:authorName', requireAuth, async (req, res) => {
  try {
    const profile = await researchPaperService.getAuthorProfile(req.params.authorName)
    res.json({ ok: true, data: profile })
  } catch (error) {
    res.status(404).json({ ok: false, error: 'Author not found' })
  }
})

router.get('/recommendations/:paperId', requireAuth, async (req, res) => {
  try {
    const recommendations = await researchPaperService.getRecommendations(req.params.paperId)
    res.json({ ok: true, data: recommendations })
  } catch (error) {
    res.status(404).json({ ok: false, error: 'Paper not found' })
  }
})

router.get('/export', requireAuth, async (req, res) => {
  try {
    const csv = await researchPaperService.exportPapersToCSV()
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="research_papers.csv"')
    res.send(csv)
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to export papers' })
  }
})

export default function researchPapersRoutes() {
  return router
}
