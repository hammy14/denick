/**
 * Multi-Channel Selling Integration Service
 * Task 910: Implement Multi-Channel Selling Integration
 * 
 * Provides multi-channel selling capabilities including:
 * - Multiple marketplace integrations
 * - Unified inventory management
 * - Cross-channel listing synchronization
 * - Multi-channel order management
 * - Channel-specific pricing
 * - Channel performance analytics
 */

import pool from '../db/pool.js'

class MultiChannelService {
  /**
   * Configure marketplace channel
   */
  async configureChannel(channelData) {
    const { name, channelType, apiKey, apiSecret, enabled = true } = channelData

    try {
      const conn = await pool.getConnection()

      const [result] = await conn.query(
        `INSERT INTO marketplace_channels (name, channel_type, api_key, api_secret, enabled, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [name, channelType, apiKey, apiSecret, enabled]
      )

      conn.release()

      return {
        id: result.insertId,
        name,
        channelType,
        enabled,
        createdAt: new Date()
      }
    } catch (error) {
      throw new Error(`Failed to configure channel: ${error.message}`)
    }
  }

  /**
   * Get all marketplace channels
   */
  async getChannels(filters = {}) {
    try {
      const conn = await pool.getConnection()

      let query = 'SELECT id, name, channel_type, enabled, created_at FROM marketplace_channels WHERE 1=1'
      const params = []

      if (filters.enabled !== undefined) {
        query += ' AND enabled = ?'
        params.push(filters.enabled)
      }

      if (filters.channelType) {
        query += ' AND channel_type = ?'
        params.push(filters.channelType)
      }

      query += ' ORDER BY name'

      const [channels] = await conn.query(query, params)

      conn.release()
      return channels
    } catch (error) {
      throw new Error(`Failed to get channels: ${error.message}`)
    }
  }

  /**
   * Get channel by ID
   */
  async getChannel(channelId) {
    try {
      const conn = await pool.getConnection()

      const [channels] = await conn.query(
        'SELECT * FROM marketplace_channels WHERE id = ?',
        [channelId]
      )

      if (channels.length === 0) {
        throw new Error('Channel not found')
      }

      conn.release()
      return channels[0]
    } catch (error) {
      throw new Error(`Failed to get channel: ${error.message}`)
    }
  }

  /**
   * Sync listings across channels
   */
  async syncListings(channelId, productIds = []) {
    try {
      const conn = await pool.getConnection()

      // Get channel
      const channel = await this.getChannel(channelId)

      // Get products to sync
      let query = 'SELECT * FROM products WHERE 1=1'
      const params = []

      if (productIds.length > 0) {
        query += ` AND id IN (${productIds.map(() => '?').join(',')})`
        params.push(...productIds)
      }

      const [products] = await conn.query(query, params)

      let syncedCount = 0
      const errors = []

      for (const product of products) {
        try {
          // Check if listing exists
          const [existingListings] = await conn.query(
            `SELECT * FROM channel_listings WHERE channel_id = ? AND product_id = ?`,
            [channelId, product.id]
          )

          if (existingListings.length > 0) {
            // Update existing listing
            await conn.query(
              `UPDATE channel_listings SET status = ?, updated_at = NOW() WHERE channel_id = ? AND product_id = ?`,
              ['synced', channelId, product.id]
            )
          } else {
            // Create new listing
            const channelSku = `${channel.channel_type}-${product.id}-${Date.now()}`
            await conn.query(
              `INSERT INTO channel_listings (channel_id, product_id, channel_sku, status, created_at)
               VALUES (?, ?, ?, ?, NOW())`,
              [channelId, product.id, channelSku, 'synced']
            )
          }

          syncedCount++
        } catch (error) {
          errors.push({ productId: product.id, error: error.message })
        }
      }

      // Update sync status
      await conn.query(
        `INSERT INTO channel_sync_status (channel_id, last_sync, status, error_message)
         VALUES (?, NOW(), ?, ?)
         ON DUPLICATE KEY UPDATE last_sync = NOW(), status = ?, error_message = ?`,
        [channelId, errors.length === 0 ? 'success' : 'partial', 
         errors.length > 0 ? JSON.stringify(errors) : null,
         errors.length === 0 ? 'success' : 'partial',
         errors.length > 0 ? JSON.stringify(errors) : null]
      )

      conn.release()

      return {
        channelId,
        syncedCount,
        totalCount: products.length,
        errors,
        status: errors.length === 0 ? 'success' : 'partial',
        syncedAt: new Date()
      }
    } catch (error) {
      throw new Error(`Failed to sync listings: ${error.message}`)
    }
  }

  /**
   * Get channel inventory
   */
  async getChannelInventory(channelId, filters = {}) {
    try {
      const conn = await pool.getConnection()

      let query = `SELECT ci.*, p.name as product_name, p.sku
                   FROM channel_inventory ci
                   JOIN products p ON ci.product_id = p.id
                   WHERE ci.channel_id = ?`
      const params = [channelId]

      if (filters.productId) {
        query += ' AND ci.product_id = ?'
        params.push(filters.productId)
      }

      if (filters.lowStock) {
        query += ' AND ci.quantity < ?'
        params.push(filters.lowStock)
      }

      query += ' ORDER BY p.name'

      const [inventory] = await conn.query(query, params)

      conn.release()
      return inventory
    } catch (error) {
      throw new Error(`Failed to get channel inventory: ${error.message}`)
    }
  }

  /**
   * Update channel inventory
   */
  async updateChannelInventory(channelId, productId, quantity) {
    try {
      const conn = await pool.getConnection()

      // Check if inventory exists
      const [existing] = await conn.query(
        `SELECT * FROM channel_inventory WHERE channel_id = ? AND product_id = ?`,
        [channelId, productId]
      )

      if (existing.length > 0) {
        await conn.query(
          `UPDATE channel_inventory SET quantity = ?, last_sync = NOW() WHERE channel_id = ? AND product_id = ?`,
          [quantity, channelId, productId]
        )
      } else {
        await conn.query(
          `INSERT INTO channel_inventory (channel_id, product_id, quantity, last_sync)
           VALUES (?, ?, ?, NOW())`,
          [channelId, productId, quantity]
        )
      }

      conn.release()

      return { channelId, productId, quantity, updatedAt: new Date() }
    } catch (error) {
      throw new Error(`Failed to update channel inventory: ${error.message}`)
    }
  }

  /**
   * Get channel orders
   */
  async getChannelOrders(channelId, filters = {}) {
    try {
      const conn = await pool.getConnection()

      let query = `SELECT co.*, o.total_amount, o.customer_email
                   FROM channel_orders co
                   JOIN orders o ON co.order_id = o.id
                   WHERE co.channel_id = ?`
      const params = [channelId]

      if (filters.status) {
        query += ' AND co.status = ?'
        params.push(filters.status)
      }

      if (filters.startDate) {
        query += ' AND co.created_at >= ?'
        params.push(filters.startDate)
      }

      if (filters.endDate) {
        query += ' AND co.created_at <= ?'
        params.push(filters.endDate)
      }

      query += ' ORDER BY co.created_at DESC'

      const [orders] = await conn.query(query, params)

      conn.release()
      return orders
    } catch (error) {
      throw new Error(`Failed to get channel orders: ${error.message}`)
    }
  }

  /**
   * Set channel-specific pricing
   */
  async setChannelPricing(channelId, pricingRules) {
    try {
      const conn = await pool.getConnection()

      for (const rule of pricingRules) {
        const { productId, price, discount, markup } = rule

        // Get base price
        const [products] = await conn.query(
          'SELECT price FROM products WHERE id = ?',
          [productId]
        )

        if (products.length === 0) {
          throw new Error(`Product ${productId} not found`)
        }

        const basePrice = products[0].price
        let finalPrice = basePrice

        if (price) {
          finalPrice = price
        } else if (discount) {
          finalPrice = basePrice * (1 - discount / 100)
        } else if (markup) {
          finalPrice = basePrice * (1 + markup / 100)
        }

        // Update or insert channel listing with pricing
        await conn.query(
          `UPDATE channel_listings SET price = ?, updated_at = NOW()
           WHERE channel_id = ? AND product_id = ?`,
          [finalPrice, channelId, productId]
        )
      }

      conn.release()

      return {
        channelId,
        rulesApplied: pricingRules.length,
        appliedAt: new Date()
      }
    } catch (error) {
      throw new Error(`Failed to set channel pricing: ${error.message}`)
    }
  }

  /**
   * Get channel analytics
   */
  async getChannelAnalytics(channelId, filters = {}) {
    try {
      const conn = await pool.getConnection()

      // Get channel info
      const channel = await this.getChannel(channelId)

      // Get sales data
      const [salesData] = await conn.query(
        `SELECT 
          COUNT(*) as total_orders,
          SUM(o.total_amount) as total_revenue,
          AVG(o.total_amount) as avg_order_value,
          COUNT(DISTINCT o.customer_id) as unique_customers
         FROM channel_orders co
         JOIN orders o ON co.order_id = o.id
         WHERE co.channel_id = ?`,
        [channelId]
      )

      // Get inventory data
      const [inventoryData] = await conn.query(
        `SELECT 
          COUNT(*) as total_products,
          SUM(quantity) as total_quantity,
          COUNT(CASE WHEN quantity = 0 THEN 1 END) as out_of_stock
         FROM channel_inventory WHERE channel_id = ?`,
        [channelId]
      )

      // Get listing data
      const [listingData] = await conn.query(
        `SELECT 
          COUNT(*) as total_listings,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_listings,
          COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive_listings
         FROM channel_listings WHERE channel_id = ?`,
        [channelId]
      )

      conn.release()

      return {
        channel,
        sales: salesData[0],
        inventory: inventoryData[0],
        listings: listingData[0],
        analyticsDate: new Date()
      }
    } catch (error) {
      throw new Error(`Failed to get channel analytics: ${error.message}`)
    }
  }

  /**
   * Sync all channels
   */
  async syncAllChannels() {
    try {
      const channels = await this.getChannels({ enabled: true })

      const results = []

      for (const channel of channels) {
        try {
          const result = await this.syncListings(channel.id)
          results.push({ channelId: channel.id, ...result })
        } catch (error) {
          results.push({ channelId: channel.id, error: error.message })
        }
      }

      return {
        totalChannels: channels.length,
        syncResults: results,
        syncedAt: new Date()
      }
    } catch (error) {
      throw new Error(`Failed to sync all channels: ${error.message}`)
    }
  }
}

export default new MultiChannelService()
