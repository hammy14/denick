/**
 * Reddit API Service
 * Frontend wrapper for the Reddit integration endpoints
 */

import { API_BASE } from '../config/api'
import { authFetch } from '../context/AuthContext'

const API = `${API_BASE}/api/reddit`

export const redditApi = {
  // Check connection status
  async getStatus() {
    const res = await authFetch(`${API}/status`)
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to fetch Reddit status')
    return res.json()
  },

  // Get subreddit info
  async getSubreddit(name) {
    const res = await authFetch(`${API}/subreddit/${encodeURIComponent(name)}`)
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to fetch subreddit')
    return res.json()
  },

  // Submit a post directly to Reddit
  async submitPost({ subreddit, title, body, url, post_type, site_id }) {
    const res = await authFetch(`${API}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subreddit, title, body, url, post_type, site_id })
    })
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to submit post')
    return res.json()
  },

  // Save a draft
  async saveDraft({ subreddit, title, body, url, post_type, site_id }) {
    const res = await authFetch(`${API}/drafts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subreddit, title, body, url, post_type, site_id })
    })
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to save draft')
    return res.json()
  },

  // Submit a saved draft
  async submitDraft(id) {
    const res = await authFetch(`${API}/drafts/${id}/submit`, { method: 'POST' })
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to submit draft')
    return res.json()
  },

  // List posts
  async getPosts({ site_id, status, subreddit } = {}) {
    const params = new URLSearchParams()
    if (site_id) params.set('site_id', site_id)
    if (status) params.set('status', status)
    if (subreddit) params.set('subreddit', subreddit)
    const res = await authFetch(`${API}/posts?${params}`)
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to fetch posts')
    return res.json()
  },

  // Update a draft
  async updateDraft(id, { subreddit, title, body, url, post_type }) {
    const res = await authFetch(`${API}/posts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subreddit, title, body, url, post_type })
    })
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to update draft')
    return res.json()
  },

  // Get metrics for a single post
  async getPostMetrics(id) {
    const res = await authFetch(`${API}/posts/${id}/metrics`)
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to fetch metrics')
    return res.json()
  },

  // Bulk refresh metrics for all submitted posts
  async refreshAllMetrics() {
    const res = await authFetch(`${API}/posts/refresh-metrics`, { method: 'POST' })
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to refresh metrics')
    return res.json()
  },

  // Delete a post
  async deletePost(id, { deleteFromReddit = false } = {}) {
    const params = deleteFromReddit ? '?reddit=true' : ''
    const res = await authFetch(`${API}/posts/${id}${params}`, { method: 'DELETE' })
    if (!res.ok) throw new Error((await res.json()).error || 'Failed to delete post')
    return res.json()
  }
}

// Target subreddits for card-related content
export const CARD_SUBREDDITS = [
  { name: 'sportscards', label: 'Sports Cards', description: 'General sports cards community' },
  { name: 'baseballcards', label: 'Baseball Cards', description: 'Baseball card collectors' },
  { name: 'basketballcards', label: 'Basketball Cards', description: 'Basketball card collectors' },
  { name: 'footballcards', label: 'Football Cards', description: 'Football card collectors' },
  { name: 'pokemontcg', label: 'Pokémon TCG', description: 'Pokémon trading card game' },
  { name: 'mtgfinance', label: 'MTG Finance', description: 'Magic: The Gathering market discussion' }
]

export default redditApi
