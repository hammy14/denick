/**
 * Law Enforcement Resource Hub Routes
 * 
 * Endpoints for managing and accessing law enforcement resources,
 * training materials, and best practices.
 */

import { Router } from 'express';
import { requireAuth } from './_helpers.js';
import resourceHubService from '../src/services/resourceHubService.js';

export default function resourceHubRoutes(pools) {
  const router = Router();

  /**
   * GET /api/resources/list
   * List all resources with optional filtering
   * 
   * Query Parameters:
   * - category: filter by category (optional)
   * - type: filter by resource type (optional)
   * - limit: number of results (default: 50)
   * - offset: pagination offset (default: 0)
   */
  router.get('/resources/list', requireAuth, async (req, res) => {
    try {
      const { category, type, limit, offset } = req.query;

      const filters = {};
      if (category) filters.category = category;
      if (type) filters.type = type;
      if (limit) filters.limit = parseInt(limit);
      if (offset) filters.offset = parseInt(offset);

      const result = await resourceHubService.listResources(filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/list endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to list resources'
      });
    }
  });

  /**
   * GET /api/resources/search
   * Search resources by query
   * 
   * Query Parameters:
   * - q: search query (required)
   * - category: filter by category (optional)
   * - type: filter by resource type (optional)
   */
  router.get('/resources/search', requireAuth, async (req, res) => {
    try {
      const { q, category, type } = req.query;

      if (!q) {
        return res.status(400).json({
          ok: false,
          error: 'Search query (q) is required'
        });
      }

      const filters = {};
      if (category) filters.category = category;
      if (type) filters.type = type;

      const result = await resourceHubService.searchResources(q, filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/search endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to search resources'
      });
    }
  });

  /**
   * GET /api/resources/training
   * Get training materials by category
   * 
   * Query Parameters:
   * - category: training category (required)
   * - level: training level (optional)
   */
  router.get('/resources/training', requireAuth, async (req, res) => {
    try {
      const { category, level } = req.query;

      if (!category) {
        return res.status(400).json({
          ok: false,
          error: 'Category is required'
        });
      }

      const filters = {};
      if (level) filters.level = level;

      const result = await resourceHubService.getTrainingMaterials(category, filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/training endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get training materials'
      });
    }
  });

  /**
   * GET /api/resources/practices
   * Get best practices by category
   * 
   * Query Parameters:
   * - category: best practices category (required)
   * - level: practice level (optional)
   */
  router.get('/resources/practices', requireAuth, async (req, res) => {
    try {
      const { category, level } = req.query;

      if (!category) {
        return res.status(400).json({
          ok: false,
          error: 'Category is required'
        });
      }

      const filters = {};
      if (level) filters.level = level;

      const result = await resourceHubService.getBestPractices(category, filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/practices endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get best practices'
      });
    }
  });

  /**
   * POST /api/resources/add
   * Add a new resource
   * 
   * Body Parameters:
   * - title: resource title (required)
   * - description: resource description (optional)
   * - category: resource category (required)
   * - resource_type: type of resource (required)
   * - url: external URL (optional)
   */
  router.post('/resources/add', requireAuth, async (req, res) => {
    try {
      const { title, description, category, resource_type, url } = req.body;

      if (!title || !category || !resource_type) {
        return res.status(400).json({
          ok: false,
          error: 'Missing required fields: title, category, resource_type'
        });
      }

      const resource = {
        title,
        description,
        category,
        resource_type,
        url
      };

      const result = await resourceHubService.addResource(resource);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/add endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to add resource'
      });
    }
  });

  /**
   * PUT /api/resources/:id
   * Update a resource
   * 
   * URL Parameters:
   * - id: resource ID (required)
   * 
   * Body Parameters:
   * - title: resource title (optional)
   * - description: resource description (optional)
   * - category: resource category (optional)
   * - resource_type: type of resource (optional)
   * - url: external URL (optional)
   */
  router.put('/resources/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      if (!id) {
        return res.status(400).json({
          ok: false,
          error: 'Resource ID is required'
        });
      }

      const result = await resourceHubService.updateResource(id, updates);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/:id endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to update resource'
      });
    }
  });

  /**
   * DELETE /api/resources/:id
   * Delete a resource
   * 
   * URL Parameters:
   * - id: resource ID (required)
   */
  router.delete('/resources/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          ok: false,
          error: 'Resource ID is required'
        });
      }

      const result = await resourceHubService.deleteResource(id);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/:id DELETE endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to delete resource'
      });
    }
  });

  /**
   * GET /api/resources/recommendations
   * Get resource recommendations for a user
   * 
   * Query Parameters:
   * - user_id: user ID (required)
   * - category: preferred category (optional)
   * - type: preferred resource type (optional)
   */
  router.get('/resources/recommendations', requireAuth, async (req, res) => {
    try {
      const { user_id, category, type } = req.query;

      if (!user_id) {
        return res.status(400).json({
          ok: false,
          error: 'User ID is required'
        });
      }

      const filters = {};
      if (category) filters.category = category;
      if (type) filters.type = type;

      const result = await resourceHubService.getRecommendations(user_id, filters);

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/recommendations endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get recommendations'
      });
    }
  });

  /**
   * GET /api/resources/categories
   * Get all resource categories
   */
  router.get('/resources/categories', requireAuth, async (req, res) => {
    try {
      const result = await resourceHubService.getCategories();

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/categories endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get categories'
      });
    }
  });

  /**
   * GET /api/resources/types
   * Get all resource types
   */
  router.get('/resources/types', requireAuth, async (req, res) => {
    try {
      const result = await resourceHubService.getResourceTypes();

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/types endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get resource types'
      });
    }
  });

  /**
   * GET /api/resources/statistics
   * Get resource hub statistics
   */
  router.get('/resources/statistics', requireAuth, async (req, res) => {
    try {
      const result = await resourceHubService.getStatistics();

      res.json({
        ok: true,
        data: result
      });
    } catch (error) {
      console.error('Error in /resources/statistics endpoint:', error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Failed to get statistics'
      });
    }
  });

  return router;
}
