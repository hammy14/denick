/**
 * Affiliates API Service
 * Affiliate cards are a site-scoped content type stored in Denick
 * (tex7275_Content), so Denick is the single source of truth. CardSparky
 * reads them read-only via the public content endpoint.
 */

import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API_BASE_URL = `${API_BASE}/api`

export const affiliatesApi = {
  /**
   * Get all affiliate cards with optional filters
   * @param {Object} filters - { site_id, page }
   * @returns {Promise<Array>}
   */
  getAll: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.site_id) params.append('site_id', filters.site_id)
    if (filters.page) params.append('page', filters.page)

    const response = await authFetch(`${API_BASE_URL}/affiliates?${params}`)
    if (!response.ok) throw new Error('Failed to fetch affiliate cards')
    return response.json()
  },

  /**
   * Create a new affiliate card
   * @param {Object} data - { site_id, page, icon, title, description, cta, href, tag, sort_order }
   * @returns {Promise<Object>}
   */
  create: async (data) => {
    const response = await authFetch(`${API_BASE_URL}/affiliates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
    if (!response.ok) throw new Error('Failed to create affiliate card')
    return response.json()
  },

  /**
   * Update an affiliate card
   * @param {number} id
   * @param {Object} data - { site_id, page, icon, title, description, cta, href, tag, sort_order }
   * @returns {Promise<Object>}
   */
  update: async (id, data) => {
    const response = await authFetch(`${API_BASE_URL}/affiliates/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
    if (!response.ok) throw new Error('Failed to update affiliate card')
    return response.json()
  },

  /**
   * Delete an affiliate card
   * @param {number} id
   * @returns {Promise<Object>}
   */
  delete: async (id) => {
    const response = await authFetch(`${API_BASE_URL}/affiliates/${id}`, {
      method: 'DELETE'
    })
    if (!response.ok) throw new Error('Failed to delete affiliate card')
    return response.json()
  },

  /**
   * Upload an affiliate image (base64 data URL). Returns { url }.
   */
  uploadImage: async (dataUrl) => {
    const response = await authFetch(`${API_BASE_URL}/affiliates/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl })
    })
    if (!response.ok) {
      const e = await response.json().catch(() => ({}))
      throw new Error(e.error || 'Failed to upload image')
    }
    return response.json()
  },
  /**
   * Get per-site affiliate tracking IDs. Returns { site_id, settings: {network: value} }.
   */
  getSettings: async (siteId) => {
    const response = await authFetch(`${API_BASE_URL}/affiliate-settings?site_id=${siteId}`)
    if (!response.ok) throw new Error('Failed to load affiliate settings')
    return response.json()
  },
  /**
   * Save per-site affiliate tracking IDs. settings = { network: value, ... }.
   */
  saveSettings: async (siteId, settings) => {
    const response = await authFetch(`${API_BASE_URL}/affiliate-settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site_id: siteId, settings })
    })
    if (!response.ok) throw new Error('Failed to save affiliate settings')
    return response.json()
  }
}

export default affiliatesApi
