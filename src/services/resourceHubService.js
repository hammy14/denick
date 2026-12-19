/**
 * Law Enforcement Resource Hub Service
 * 
 * Provides comprehensive resource management for law enforcement agencies
 * including training materials, best practices, and resource recommendations.
 * 
 * Features:
 * - Resource management
 * - Training material organization
 * - Best practices database
 * - Resource recommendations
 * - Usage tracking
 * - Search functionality
 */

export class ResourceHubService {
  constructor(database) {
    this.db = database;
    this.cache = new Map();
    this.cacheTTL = 3600000; // 1 hour
  }

  /**
   * Get from cache
   */
  getFromCache(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }
    return item.value;
  }

  /**
   * Set in cache
   */
  setInCache(key, value) {
    this.cache.set(key, {
      value,
      expiry: Date.now() + this.cacheTTL
    });
  }

  /**
   * List all resources
   * @param {Object} filters - Filters (category, type, limit, offset)
   * @returns {Promise<Object>} Resources list
   */
  async listResources(filters = {}) {
    try {
      const cacheKey = `resources:list:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      let query = 'SELECT * FROM resources WHERE 1=1';
      const params = [];

      if (filters.category) {
        query += ' AND category = ?';
        params.push(filters.category);
      }
      if (filters.type) {
        query += ' AND resource_type = ?';
        params.push(filters.type);
      }

      query += ' ORDER BY created_at DESC';

      const limit = filters.limit || 50;
      const offset = filters.offset || 0;
      query += ` LIMIT ${limit} OFFSET ${offset}`;

      const [resources] = await this.db.query(query, params);

      const result = {
        resources: resources || [],
        count: resources?.length || 0,
        limit,
        offset,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error listing resources:', error);
      throw new Error(`Failed to list resources: ${error.message}`);
    }
  }

  /**
   * Search resources
   * @param {String} query - Search query
   * @param {Object} filters - Additional filters
   * @returns {Promise<Object>} Search results
   */
  async searchResources(query, filters = {}) {
    try {
      const cacheKey = `resources:search:${query}:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      let sql = `
        SELECT * FROM resources 
        WHERE (title LIKE ? OR description LIKE ? OR category LIKE ?)
      `;
      const params = [`%${query}%`, `%${query}%`, `%${query}%`];

      if (filters.category) {
        sql += ' AND category = ?';
        params.push(filters.category);
      }
      if (filters.type) {
        sql += ' AND resource_type = ?';
        params.push(filters.type);
      }

      sql += ' ORDER BY created_at DESC LIMIT 100';

      const [results] = await this.db.query(sql, params);

      const result = {
        query,
        results: results || [],
        count: results?.length || 0,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error searching resources:', error);
      throw new Error(`Failed to search resources: ${error.message}`);
    }
  }

  /**
   * Get training materials
   * @param {String} category - Training category
   * @param {Object} filters - Additional filters
   * @returns {Promise<Object>} Training materials
   */
  async getTrainingMaterials(category, filters = {}) {
    try {
      const cacheKey = `training:${category}:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      let query = `
        SELECT * FROM resources 
        WHERE resource_type = 'training' AND category = ?
      `;
      const params = [category];

      if (filters.level) {
        query += ' AND title LIKE ?';
        params.push(`%${filters.level}%`);
      }

      query += ' ORDER BY created_at DESC';

      const [materials] = await this.db.query(query, params);

      const result = {
        category,
        materials: materials || [],
        count: materials?.length || 0,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting training materials:', error);
      throw new Error(`Failed to get training materials: ${error.message}`);
    }
  }

  /**
   * Get best practices
   * @param {String} category - Best practices category
   * @param {Object} filters - Additional filters
   * @returns {Promise<Object>} Best practices
   */
  async getBestPractices(category, filters = {}) {
    try {
      const cacheKey = `practices:${category}:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      let query = `
        SELECT * FROM resources 
        WHERE resource_type = 'best_practice' AND category = ?
      `;
      const params = [category];

      if (filters.level) {
        query += ' AND title LIKE ?';
        params.push(`%${filters.level}%`);
      }

      query += ' ORDER BY created_at DESC';

      const [practices] = await this.db.query(query, params);

      const result = {
        category,
        practices: practices || [],
        count: practices?.length || 0,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting best practices:', error);
      throw new Error(`Failed to get best practices: ${error.message}`);
    }
  }

  /**
   * Add resource
   * @param {Object} resource - Resource data
   * @returns {Promise<Object>} Added resource
   */
  async addResource(resource) {
    try {
      const {
        title,
        description,
        category,
        resource_type,
        url
      } = resource;

      if (!title || !category || !resource_type) {
        throw new Error('Missing required fields: title, category, resource_type');
      }

      const resource_id = `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const query = `
        INSERT INTO resources (resource_id, title, description, category, resource_type, url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
      `;

      await this.db.query(query, [
        resource_id,
        title,
        description || null,
        category,
        resource_type,
        url || null
      ]);

      // Clear cache
      this.cache.clear();

      return {
        resource_id,
        title,
        description,
        category,
        resource_type,
        url,
        created_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error adding resource:', error);
      throw new Error(`Failed to add resource: ${error.message}`);
    }
  }

  /**
   * Update resource
   * @param {String} id - Resource ID
   * @param {Object} updates - Update data
   * @returns {Promise<Object>} Updated resource
   */
  async updateResource(id, updates) {
    try {
      const allowedFields = ['title', 'description', 'category', 'resource_type', 'url'];
      const updateFields = [];
      const params = [];

      for (const field of allowedFields) {
        if (field in updates) {
          updateFields.push(`${field} = ?`);
          params.push(updates[field]);
        }
      }

      if (updateFields.length === 0) {
        throw new Error('No valid fields to update');
      }

      updateFields.push('updated_at = NOW()');
      params.push(id);

      const query = `UPDATE resources SET ${updateFields.join(', ')} WHERE resource_id = ?`;
      await this.db.query(query, params);

      // Clear cache
      this.cache.clear();

      return {
        resource_id: id,
        ...updates,
        updated_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error updating resource:', error);
      throw new Error(`Failed to update resource: ${error.message}`);
    }
  }

  /**
   * Delete resource
   * @param {String} id - Resource ID
   * @returns {Promise<Object>} Deletion result
   */
  async deleteResource(id) {
    try {
      const query = 'DELETE FROM resources WHERE resource_id = ?';
      const result = await this.db.query(query, [id]);

      // Clear cache
      this.cache.clear();

      return {
        resource_id: id,
        deleted: true,
        deleted_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error deleting resource:', error);
      throw new Error(`Failed to delete resource: ${error.message}`);
    }
  }

  /**
   * Get resource recommendations
   * @param {String} userId - User ID
   * @param {Object} filters - Additional filters
   * @returns {Promise<Object>} Recommendations
   */
  async getRecommendations(userId, filters = {}) {
    try {
      const cacheKey = `recommendations:${userId}:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      // Get all resources and score them
      const [resources] = await this.db.query('SELECT * FROM resources ORDER BY created_at DESC LIMIT 100');

      // Score resources based on various factors
      const scored = (resources || []).map(r => ({
        ...r,
        score: this._calculateRecommendationScore(r, filters),
        reason: this._generateRecommendationReason(r, filters)
      }));

      // Sort by score and return top recommendations
      const recommendations = scored
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      const result = {
        user_id: userId,
        recommendations,
        count: recommendations.length,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting recommendations:', error);
      throw new Error(`Failed to get recommendations: ${error.message}`);
    }
  }

  /**
   * Get resource categories
   * @returns {Promise<Object>} Categories
   */
  async getCategories() {
    try {
      const cacheKey = 'resources:categories';
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      const query = `
        SELECT DISTINCT category, COUNT(*) as count 
        FROM resources 
        GROUP BY category 
        ORDER BY count DESC
      `;

      const [categories] = await this.db.query(query);

      const result = {
        categories: categories || [],
        count: categories?.length || 0,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting categories:', error);
      throw new Error(`Failed to get categories: ${error.message}`);
    }
  }

  /**
   * Get resource types
   * @returns {Promise<Object>} Resource types
   */
  async getResourceTypes() {
    try {
      const cacheKey = 'resources:types';
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      const query = `
        SELECT DISTINCT resource_type, COUNT(*) as count 
        FROM resources 
        GROUP BY resource_type 
        ORDER BY count DESC
      `;

      const [types] = await this.db.query(query);

      const result = {
        types: types || [],
        count: types?.length || 0,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting resource types:', error);
      throw new Error(`Failed to get resource types: ${error.message}`);
    }
  }

  /**
   * Get resource statistics
   * @returns {Promise<Object>} Statistics
   */
  async getStatistics() {
    try {
      const cacheKey = 'resources:statistics';
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      const [stats] = await this.db.query(`
        SELECT 
          COUNT(*) as total_resources,
          COUNT(DISTINCT category) as total_categories,
          COUNT(DISTINCT resource_type) as total_types,
          MAX(created_at) as latest_resource,
          MIN(created_at) as oldest_resource
        FROM resources
      `);

      const result = {
        statistics: stats?.[0] || {},
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting statistics:', error);
      throw new Error(`Failed to get statistics: ${error.message}`);
    }
  }

  // ============ HELPER METHODS ============

  /**
   * Calculate recommendation score
   */
  _calculateRecommendationScore(resource, filters) {
    let score = 50; // Base score

    // Category match
    if (filters.category && resource.category === filters.category) {
      score += 30;
    }

    // Type match
    if (filters.type && resource.resource_type === filters.type) {
      score += 20;
    }

    // Recency bonus
    const daysSinceCreated = (Date.now() - new Date(resource.created_at)) / (1000 * 60 * 60 * 24);
    if (daysSinceCreated < 30) {
      score += 10;
    } else if (daysSinceCreated < 90) {
      score += 5;
    }

    // Has URL bonus
    if (resource.url) {
      score += 5;
    }

    return score;
  }

  /**
   * Generate recommendation reason
   */
  _generateRecommendationReason(resource, filters) {
    const reasons = [];

    if (filters.category && resource.category === filters.category) {
      reasons.push('Matches your category preference');
    }

    if (filters.type && resource.resource_type === filters.type) {
      reasons.push('Matches your resource type preference');
    }

    const daysSinceCreated = (Date.now() - new Date(resource.created_at)) / (1000 * 60 * 60 * 24);
    if (daysSinceCreated < 30) {
      reasons.push('Recently added');
    }

    if (resource.url) {
      reasons.push('Has external link');
    }

    return reasons.length > 0 ? reasons.join(', ') : 'Recommended resource';
  }
}

export default new ResourceHubService();
