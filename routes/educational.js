/**
 * Educational Curriculum & Learning Modules Routes
 */

import { Router } from 'express'
import { requireAuth } from './_helpers.js'

const router = Router()

// Mock service for now
const educationalService = {
  getCourses: async () => ({ courses: [], count: 0 }),
  getCourseById: async () => ({}),
  getModules: async () => ({ modules: [], count: 0 }),
  enrollCourse: async () => ({}),
  getCertificates: async () => ({ certificates: [] }),
  getProgress: async () => ({})
}

router.get('/courses', requireAuth, async (req, res) => {
  try {
    const result = await educationalService.getCourses()
    res.json({ ok: true, data: result })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch courses' })
  }
})

router.get('/courses/:courseId', requireAuth, async (req, res) => {
  try {
    const course = await educationalService.getCourseById(req.params.courseId)
    res.json({ ok: true, data: course })
  } catch (error) {
    res.status(404).json({ ok: false, error: 'Course not found' })
  }
})

router.get('/modules', requireAuth, async (req, res) => {
  try {
    const result = await educationalService.getModules()
    res.json({ ok: true, data: result })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch modules' })
  }
})

router.post('/enroll', requireAuth, async (req, res) => {
  try {
    const result = await educationalService.enrollCourse(req.body)
    res.status(201).json({ ok: true, data: result })
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message })
  }
})

router.get('/certificates', requireAuth, async (req, res) => {
  try {
    const result = await educationalService.getCertificates()
    res.json({ ok: true, data: result })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch certificates' })
  }
})

router.get('/progress/:courseId', requireAuth, async (req, res) => {
  try {
    const progress = await educationalService.getProgress(req.params.courseId)
    res.json({ ok: true, data: progress })
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch progress' })
  }
})

export default function educationalRoutes() {
  return router
}
