#!/usr/bin/env node

/**
 * Task 1886: Seed Initial SEO Research Data for Denick
 * Populates seo_keywords, seo_competitors, and seo_gaps tables
 * with relevant true crime / Dark History America data.
 */

import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'tex7275_Auth',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0
})

const SITE_ID = 3 // Denick

const KEYWORDS = [
  { keyword: 'serial killers in america', volume: 'High', difficulty: 'High', intent: 'Informational', page: '/' },
  { keyword: 'unsolved cold cases', volume: 'High', difficulty: 'Medium', intent: 'Informational', page: '/cases' },
  { keyword: 'true crime database', volume: 'High', difficulty: 'Medium', intent: 'Navigational', page: '/' },
  { keyword: 'famous serial killers list', volume: 'High', difficulty: 'High', intent: 'Informational', page: '/browse' },
  { keyword: 'cold case investigations', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '/cases' },
  { keyword: 'serial killer timeline', volume: 'Medium', difficulty: 'Low', intent: 'Informational', page: '/phase1/timeline' },
  { keyword: 'true crime map', volume: 'Medium', difficulty: 'Low', intent: 'Transactional', page: '/phase1/map' },
  { keyword: 'serial killer profiles', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '/browse' },
  { keyword: 'unsolved murders by state', volume: 'Medium', difficulty: 'Low', intent: 'Informational', page: '/phase1/map' },
  { keyword: 'dark history america', volume: 'Low', difficulty: 'Low', intent: 'Navigational', page: '/' },
  { keyword: 'true crime documentaries guide', volume: 'Medium', difficulty: 'Medium', intent: 'Commercial', page: '/phase1/documentaries' },
  { keyword: 'serial killer evidence analysis', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '/phase1/evidence' },
  { keyword: 'victim advocacy resources', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '/resources' },
  { keyword: 'criminal profiling methods', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '/projects/serial-killer-profiling' },
  { keyword: 'true crime community', volume: 'Medium', difficulty: 'Medium', intent: 'Navigational', page: '/phase2/discussions' },
  { keyword: 'crime statistics by year', volume: 'Medium', difficulty: 'Low', intent: 'Informational', page: '/projects/crime-statistics' },
  { keyword: 'serial killer patterns and MO', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '/projects/serial-killer-profiling' },
  { keyword: 'cold case podcast recommendations', volume: 'Medium', difficulty: 'Medium', intent: 'Commercial', page: '/phase1/documentaries' },
]

const COMPETITORS = [
  {
    name: 'Murderpedia',
    url: 'https://murderpedia.org',
    strengths: 'Massive database of serial killers, high domain authority, extensive profiles',
    weaknesses: 'Outdated design, no interactive features, poor mobile experience, no community',
    opportunity: 'Better UX, interactive maps/timelines, community features, modern design'
  },
  {
    name: 'Crime Museum',
    url: 'https://www.crimemuseum.org',
    strengths: 'Institutional authority, educational focus, well-organized categories',
    weaknesses: 'Limited database size, paywalled content, no user interaction',
    opportunity: 'Free access, larger database, user contributions, better search'
  },
  {
    name: 'The Charley Project',
    url: 'https://charleyproject.org',
    strengths: 'Comprehensive missing persons database, regularly updated, reliable data',
    weaknesses: 'Narrow focus (missing persons only), basic UI, no analytics or visualization',
    opportunity: 'Broader scope (serial killers + cold cases), data visualization, predictive analytics'
  },
  {
    name: 'Radford University Serial Killer Database',
    url: 'https://www.radford.edu/content/chbs/home/itud.html',
    strengths: 'Academic credibility, research-grade data, peer-reviewed methodology',
    weaknesses: 'Not publicly accessible, academic-only audience, no public UI',
    opportunity: 'Public access, accessible UI, same rigor with better presentation'
  },
  {
    name: 'True Crime Garage (Podcast)',
    url: 'https://www.truecrimegarage.com',
    strengths: 'Large audience, strong community, engaging storytelling format',
    weaknesses: 'Audio-only, not searchable, no structured data or database',
    opportunity: 'Structured data companion to podcasts, searchable case database, visual content'
  },
  {
    name: 'Oxygen True Crime',
    url: 'https://www.oxygen.com/true-crime',
    strengths: 'Major media backing, video content, high production value',
    weaknesses: 'Entertainment-focused, not research-grade, ad-heavy, limited database',
    opportunity: 'Research-first approach, ad-free experience, deeper analysis, community input'
  },
]

const GAPS = [
  { topic: 'Interactive crime map with filters', status: 'Partial', page: '/phase1/map', priority: 'High' },
  { topic: 'Victim-centered storytelling pages', status: 'Missing', page: '', priority: 'High' },
  { topic: 'State-by-state unsolved case directories', status: 'Missing', page: '', priority: 'High' },
  { topic: 'True crime documentary reviews and ratings', status: 'Missing', page: '/phase1/documentaries', priority: 'Medium' },
  { topic: 'Criminal profiling methodology explainers', status: 'Partial', page: '/projects/serial-killer-profiling', priority: 'Medium' },
  { topic: 'Cold case submission portal for tips', status: 'Missing', page: '', priority: 'Medium' },
  { topic: 'Evidence analysis deep-dive articles', status: 'Partial', page: '/phase1/evidence', priority: 'Medium' },
  { topic: 'Serial killer comparison tool', status: 'Covered', page: '/projects/comparative-analysis', priority: 'Low' },
  { topic: 'Crime statistics dashboard', status: 'Covered', page: '/projects/crime-statistics', priority: 'Low' },
  { topic: 'Predictive analytics for cold case resolution', status: 'Covered', page: '/projects/crime-prediction', priority: 'Low' },
  { topic: 'Podcast episode companion guides', status: 'Missing', page: '', priority: 'Low' },
  { topic: 'Law enforcement resource directory', status: 'Partial', page: '/projects/law-enforcement-hub', priority: 'Medium' },
  { topic: 'Monthly case spotlight newsletter', status: 'Missing', page: '/phase1/newsletter', priority: 'Medium' },
  { topic: 'Community discussion forums', status: 'Partial', page: '/phase2/discussions', priority: 'High' },
  { topic: 'Mobile-optimized case reading experience', status: 'Missing', page: '', priority: 'High' },
]

async function main() {
  let connection
  try {
    console.log('Seeding SEO Research data for Denick (site_id: 3)...\n')
    connection = await pool.getConnection()

    // Clear existing seed data for this site (idempotent)
    await connection.query('DELETE FROM seo_keywords WHERE site_id = ?', [SITE_ID])
    await connection.query('DELETE FROM seo_competitors WHERE site_id = ?', [SITE_ID])
    await connection.query('DELETE FROM seo_gaps WHERE site_id = ?', [SITE_ID])

    // Insert keywords
    let kwCount = 0
    for (const kw of KEYWORDS) {
      await connection.query(
        'INSERT INTO seo_keywords (site_id, keyword, volume, difficulty, intent, page) VALUES (?,?,?,?,?,?)',
        [SITE_ID, kw.keyword, kw.volume, kw.difficulty, kw.intent, kw.page]
      )
      kwCount++
    }
    console.log(`  Keywords: ${kwCount} inserted`)

    // Insert competitors
    let compCount = 0
    for (const c of COMPETITORS) {
      await connection.query(
        'INSERT INTO seo_competitors (site_id, name, url, strengths, weaknesses, opportunity) VALUES (?,?,?,?,?,?)',
        [SITE_ID, c.name, c.url, c.strengths, c.weaknesses, c.opportunity]
      )
      compCount++
    }
    console.log(`  Competitors: ${compCount} inserted`)

    // Insert gaps
    let gapCount = 0
    for (const g of GAPS) {
      await connection.query(
        'INSERT INTO seo_gaps (site_id, topic, status, page, priority) VALUES (?,?,?,?,?)',
        [SITE_ID, g.topic, g.status, g.page, g.priority]
      )
      gapCount++
    }
    console.log(`  Content Gaps: ${gapCount} inserted`)

    console.log(`\nDone. Total: ${kwCount + compCount + gapCount} records seeded.`)
    connection.release()
    await pool.end()
  } catch (error) {
    console.error('Error:', error.message)
    if (connection) connection.release()
    await pool.end()
    process.exit(1)
  }
}

main()
