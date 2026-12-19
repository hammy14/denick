/**
 * Crowdsourced Data Verification Routes
 * 
 * Endpoints for managing community-contributed crime data with verification
 * workflows, quality scoring, and user reputation tracking.
 */

import { Router } from 'express';
import { requireAuth } from './_helpers.js';
import crowdsourcedDataService from '../src/services/crowdsourcedDataService.js';

export default function crowdsourcedDataRoutes(pools) {
  const router = Router();

  /**
   * POST /api/crowdsourced/submit
   * Submit crowdsourced data
   * 
   * Body Parameters:
   * - crime_type: type of crime (required)
   * - location: location of crime (required)
   * - date: date of crime (required)
   * - description: crime description (optional)
   * - evidence_url: URL to evidence (optional)
   */
  router.post('/crowdsourced/submit', requireAuth, async (req, res) => {
    try {
      const { crime_type, location, date, description, evidence_url } = req.body;
      const userId = req.user?.id || req.headers['x-user-id'];

      if (!userId) {
        return res.status(401).json({
          ok: false,
          error: 'User ID is required'
        });
      }

      const data = {
        crime_type,
        location,
        date,
        description,
        evidence_url
      };

      const result = await crowdsourcedDataService.submitData(userId, data);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/submit endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to submit data'
      });
    }
  });

  /**
   * GET /api/crowdsourced/pending
   * Get pending submissions for verification
   * 
   * Query Parameters:
   * - limit: number of results (default: 50)
   * - offset: pagination offset (default: 0)
   */
  router.get('/crowdsourced/pending', requireAuth, async (req, res) => {
    try {
      const { limit, offset } = req.query;

      const filters = {};
      if (limit) filters.limit = parseInt(limit);
      if (offset) filters.offset = parseInt(offset);

      const result = await crowdsourcedDataService.getPendingSubmissions(filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/pending endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get pending submissions'
      });
    }
  });

  /**
   * PUT /api/crowdsourced/:id/verify
   * Verify a submission
   * 
   * URL Parameters:
   * - id: submission ID (required)
   * 
   * Body Parameters:
   * - approved: approval status (required)
   * - quality_score: quality score 0-100 (required)
   * - notes: verification notes (optional)
   */
  router.put('/crowdsourced/:id/verify', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { approved, quality_score, notes } = req.body;
      const verifierId = req.user?.id || req.headers['x-user-id'];

      if (!verifierId) {
        return res.status(401).json({
          ok: false,
          error: 'User ID is required'
        });
      }

      const verification = {
        approved,
        quality_score,
        notes
      };

      const result = await crowdsourcedDataService.verifySubmission(id, verifierId, verification);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/:id/verify endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to verify submission'
      });
    }
  });

  /**
   * GET /api/crowdsourced/user-stats
   * Get user statistics
   * 
   * Query Parameters:
   * - user_id: user ID (required)
   */
  router.get('/crowdsourced/user-stats', requireAuth, async (req, res) => {
    try {
      const { user_id } = req.query;

      if (!user_id) {
        return res.status(400).json({
          ok: false,
          error: 'User ID is required'
        });
      }

      const result = await crowdsourcedDataService.getUserStats(user_id);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/user-stats endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get user stats'
      });
    }
  });

  /**
   * GET /api/crowdsourced/leaderboard
   * Get leaderboard
   * 
   * Query Parameters:
   * - limit: number of results (default: 100)
   * - period: time period (all, month, week)
   */
  router.get('/crowdsourced/leaderboard', requireAuth, async (req, res) => {
    try {
      const { limit, period } = req.query;

      const filters = {};
      if (limit) filters.limit = parseInt(limit);
      if (period) filters.period = period;

      const result = await crowdsourcedDataService.getLeaderboard(filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/leaderboard endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get leaderboard'
      });
    }
  });

  /**
   * GET /api/crowdsourced/:id
   * Get submission details
   * 
   * URL Parameters:
   * - id: submission ID (required)
   */
  router.get('/crowdsourced/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;

      const result = await crowdsourcedDataService.getSubmissionDetails(id);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/:id endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get submission details'
      });
    }
  });

  /**
   * GET /api/crowdsourced/user/:user_id
   * Get user submissions
   * 
   * URL Parameters:
   * - user_id: user ID (required)
   * 
   * Query Parameters:
   * - status: filter by status (optional)
   * - limit: number of results (default: 50)
   * - offset: pagination offset (default: 0)
   */
  router.get('/crowdsourced/user/:user_id', requireAuth, async (req, res) => {
    try {
      const { user_id } = req.params;
      const { status, limit, offset } = req.query;

      const filters = {};
      if (status) filters.status = status;
      if (limit) filters.limit = parseInt(limit);
      if (offset) filters.offset = parseInt(offset);

      const result = await crowdsourcedDataService.getUserSubmissions(user_id, filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/user/:user_id endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get user submissions'
      });
    }
  });

  /**
   * GET /api/crowdsourced/stats/verification
   * Get verification statistics
   */
  router.get('/crowdsourced/stats/verification', requireAuth, async (req, res) => {
    try {
      const result = await crowdsourcedDataService.getVerificationStats();

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /crowdsourced/stats/verification endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get verification stats'
      });
    }
  });

  return router;
}
