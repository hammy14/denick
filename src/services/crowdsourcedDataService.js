/**
 * Crowdsourced Data Verification Service
 * 
 * Manages community-contributed crime data with verification workflows,
 * quality scoring, and user reputation tracking.
 * 
 * Features:
 * - Data submission handling
 * - Verification workflow
 * - Quality scoring
 * - User reputation system
 * - Conflict resolution
 * - Leaderboard management
 */

export class CrowdsourcedDataService {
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
   * Submit crowdsourced data
   * @param {String} userId - User ID
   * @param {Object} data - Data to submit
   * @returns {Promise<Object>} Submission result
   */
  async submitData(userId, data) {
    try {
      const {
        crime_type,
        location,
        date,
        description,
        evidence_url
      } = data;

      if (!crime_type || !location || !date) {
        throw new Error('Missing required fields: crime_type, location, date');
      }

      const submission_id = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const query = `
        INSERT INTO crowdsourced_data 
        (submission_id, user_id, crime_type, location, date, description, evidence_url, status, quality_score, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `;

      await this.db.query(query, [
        submission_id,
        userId,
        crime_type,
        location,
        date,
        description || null,
        evidence_url || null,
        'pending',
        0
      ]);

      // Clear cache
      this.cache.clear();

      return {
        submission_id,
        status: 'pending',
        created_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error submitting data:', error);
      throw new Error(`Failed to submit data: ${error.message}`);
    }
  }

  /**
   * Get pending submissions
   * @param {Object} filters - Filters (limit, offset)
   * @returns {Promise<Object>} Pending submissions
   */
  async getPendingSubmissions(filters = {}) {
    try {
      const cacheKey = `pending:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      let query = `
        SELECT * FROM crowdsourced_data 
        WHERE status = 'pending'
        ORDER BY created_at DESC
      `;

      const limit = filters.limit || 50;
      const offset = filters.offset || 0;
      query += ` LIMIT ${limit} OFFSET ${offset}`;

      const [submissions] = await this.db.query(query);

      const result = {
        submissions: submissions || [],
        count: submissions?.length || 0,
        limit,
        offset,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting pending submissions:', error);
      throw new Error(`Failed to get pending submissions: ${error.message}`);
    }
  }

  /**
   * Verify submission
   * @param {String} submissionId - Submission ID
   * @param {String} verifierId - Verifier user ID
   * @param {Object} verification - Verification data
   * @returns {Promise<Object>} Verification result
   */
  async verifySubmission(submissionId, verifierId, verification) {
    try {
      const {
        approved,
        quality_score,
        notes
      } = verification;

      if (typeof approved !== 'boolean' || quality_score === undefined) {
        throw new Error('Missing required fields: approved, quality_score');
      }

      const status = approved ? 'verified' : 'rejected';

      const query = `
        UPDATE crowdsourced_data 
        SET status = ?, quality_score = ?, verified_by = ?, verified_at = NOW(), verification_notes = ?
        WHERE submission_id = ?
      `;

      await this.db.query(query, [
        status,
        quality_score,
        verifierId,
        notes || null,
        submissionId
      ]);

      // Update user reputation
      if (approved) {
        await this._updateUserReputation(verifierId, 10); // +10 points for verification
      }

      // Clear cache
      this.cache.clear();

      return {
        submission_id: submissionId,
        status,
        quality_score,
        verified_at: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error verifying submission:', error);
      throw new Error(`Failed to verify submission: ${error.message}`);
    }
  }

  /**
   * Get user statistics
   * @param {String} userId - User ID
   * @returns {Promise<Object>} User statistics
   */
  async getUserStats(userId) {
    try {
      const cacheKey = `user-stats:${userId}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      const [stats] = await this.db.query(`
        SELECT 
          COUNT(*) as total_submissions,
          SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as verified_count,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
          AVG(quality_score) as avg_quality_score,
          MAX(quality_score) as best_quality_score
        FROM crowdsourced_data
        WHERE user_id = ?
      `, [userId]);

      const [reputation] = await this.db.query(`
        SELECT reputation_score, rank FROM user_reputation WHERE user_id = ?
      `, [userId]);

      const result = {
        user_id: userId,
        submissions: stats?.[0] || {},
        reputation: reputation?.[0] || { reputation_score: 0, rank: 'novice' },
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting user stats:', error);
      throw new Error(`Failed to get user stats: ${error.message}`);
    }
  }

  /**
   * Get leaderboard
   * @param {Object} filters - Filters (limit, period)
   * @returns {Promise<Object>} Leaderboard data
   */
  async getLeaderboard(filters = {}) {
    try {
      const cacheKey = `leaderboard:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      const limit = filters.limit || 100;
      const period = filters.period || 'all'; // all, month, week

      let dateFilter = '';
      if (period === 'month') {
        dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)';
      } else if (period === 'week') {
        dateFilter = 'AND created_at >= DATE_SUB(NOW(), INTERVAL 1 WEEK)';
      }

      const [leaderboard] = await this.db.query(`
        SELECT 
          u.user_id,
          u.username,
          COUNT(cd.submission_id) as submissions,
          SUM(CASE WHEN cd.status = 'verified' THEN 1 ELSE 0 END) as verified,
          AVG(cd.quality_score) as avg_quality,
          ur.reputation_score,
          ur.rank
        FROM crowdsourced_data cd
        JOIN users u ON cd.user_id = u.user_id
        LEFT JOIN user_reputation ur ON u.user_id = ur.user_id
        WHERE 1=1 ${dateFilter}
        GROUP BY u.user_id, u.username, ur.reputation_score, ur.rank
        ORDER BY ur.reputation_score DESC, verified DESC
        LIMIT ?
      `, [limit]);

      const result = {
        leaderboard: leaderboard || [],
        count: leaderboard?.length || 0,
        period,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      throw new Error(`Failed to get leaderboard: ${error.message}`);
    }
  }

  /**
   * Get submission details
   * @param {String} submissionId - Submission ID
   * @returns {Promise<Object>} Submission details
   */
  async getSubmissionDetails(submissionId) {
    try {
      const [submission] = await this.db.query(`
        SELECT * FROM crowdsourced_data WHERE submission_id = ?
      `, [submissionId]);

      if (!submission || submission.length === 0) {
        throw new Error('Submission not found');
      }

      return submission[0];
    } catch (error) {
      console.error('Error getting submission details:', error);
      throw new Error(`Failed to get submission details: ${error.message}`);
    }
  }

  /**
   * Get user submissions
   * @param {String} userId - User ID
   * @param {Object} filters - Filters (status, limit, offset)
   * @returns {Promise<Object>} User submissions
   */
  async getUserSubmissions(userId, filters = {}) {
    try {
      const cacheKey = `user-submissions:${userId}:${JSON.stringify(filters)}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      let query = 'SELECT * FROM crowdsourced_data WHERE user_id = ?';
      const params = [userId];

      if (filters.status) {
        query += ' AND status = ?';
        params.push(filters.status);
      }

      query += ' ORDER BY created_at DESC';

      const limit = filters.limit || 50;
      const offset = filters.offset || 0;
      query += ` LIMIT ${limit} OFFSET ${offset}`;

      const [submissions] = await this.db.query(query, params);

      const result = {
        user_id: userId,
        submissions: submissions || [],
        count: submissions?.length || 0,
        limit,
        offset,
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting user submissions:', error);
      throw new Error(`Failed to get user submissions: ${error.message}`);
    }
  }

  /**
   * Get verification statistics
   * @returns {Promise<Object>} Verification statistics
   */
  async getVerificationStats() {
    try {
      const cacheKey = 'verification-stats';
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      const [stats] = await this.db.query(`
        SELECT 
          COUNT(*) as total_submissions,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
          SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as verified_count,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
          AVG(quality_score) as avg_quality_score,
          COUNT(DISTINCT user_id) as total_contributors
        FROM crowdsourced_data
      `);

      const result = {
        statistics: stats?.[0] || {},
        generated_at: new Date().toISOString()
      };

      this.setInCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error getting verification stats:', error);
      throw new Error(`Failed to get verification stats: ${error.message}`);
    }
  }

  // ============ HELPER METHODS ============

  /**
   * Update user reputation
   */
  async _updateUserReputation(userId, points) {
    try {
      // Get current reputation
      const [current] = await this.db.query(
        'SELECT reputation_score FROM user_reputation WHERE user_id = ?',
        [userId]
      );

      const newScore = (current?.[0]?.reputation_score || 0) + points;
      const rank = this._calculateRank(newScore);

      // Update or insert reputation
      await this.db.query(`
        INSERT INTO user_reputation (user_id, reputation_score, rank, updated_at)
        VALUES (?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE 
          reputation_score = ?,
          rank = ?,
          updated_at = NOW()
      `, [userId, newScore, rank, newScore, rank]);
    } catch (error) {
      console.error('Error updating user reputation:', error);
    }
  }

  /**
   * Calculate user rank based on reputation score
   */
  _calculateRank(score) {
    if (score < 50) return 'novice';
    if (score < 100) return 'contributor';
    if (score < 250) return 'verified_contributor';
    if (score < 500) return 'expert';
    return 'master';
  }
}

export default new CrowdsourcedDataService();
