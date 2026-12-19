#!/usr/bin/env node

/**
 * Task 1886: Seed Initial SEO Research Data for Denick (site_id=3)
 * 
 * Populates seo_keywords, seo_competitors, and seo_gaps tables
 * with relevant true crime / dark history content data.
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
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 5
})

const SITE_ID = 3 // Denick

const KEYWORDS = [
  { keyword: 'serial killers in america', volume: 'High', difficulty: 'High', intent: 'Informational', page: '/' },
  { keyword: 'unsolved murders united states', volume: 'High', difficulty: 'Medium', intent: 'Informational', page: '/phase1/browse-hubs' },
  { keyword: 'cold case files database', volume: 'Medium', difficulty: 'Low', intent: 'Navigational', page: '/phase1/search' },
  { keyword: 'true crime timeline', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '/phase1/timeline' },
  { keyword: 'serial killer map', volume: 'High', difficulty: 'Medium', intent: 'Informational', page: '/phase1/map' },
  { keyword: 'famous serial killers list', volume: 'High', difficulty: 'High', intent: 'Informational', page: '/phase1/browse-hubs' },
  { keyword: 'dark history america', volume: 'Low', difficulty: 'Low', intent: 'Navigational', page: '/' },
  { keyword: 'unsolved cases near me', volume: 'Medium', difficulty: 'Low', intent: 'Local', page: '/phase1/map' },
  { keyword: 'true crime documentaries guide', volume: 'Medium', difficulty: 'Medium', intent: 'Commercial', page: '/phase1/documentaries' },
  { keyword: 'serial killer evidence analysis', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '/phase1/evidence' },
  { keyword: 'victim advocacy resources', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '' },
  { keyword: 'cold case investigation methods', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '' },
  { keyword: 'true crime podcast companion', volume: 'Medium', difficulty: 'Low', intent: 'Commercial', page: '' },
  { keyword: 'serial killer psychology profiles', volume: 'High', difficulty: 'High', intent: 'Informational', page: '' },
  { keyword: 'missing persons database free', volume: 'Medium', difficulty: 'Medium', intent: 'Navigational', page: '' },
  { keyword: 'crime statistics by state', volume: 'High', difficulty: 'Medium', intent: 'Informational', page: '/projects/crime-statistics' },
  { keyword: 'how to help solve cold cases', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '' },
  { keyword: 'true crime case studies', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '/phase1/case-page' },
  { keyword: 'serial killer patterns and methods', volume: 'Medium', difficulty: 'Medium', intent: 'Informational', page: '' },
  { keyword: 'compare serial killers', volume: 'Low', difficulty: 'Low', intent: 'Informational', page: '/phase1/related-cases' },
]

const COMPETITORS = [
  {
    name: 'Murder Pedia',
    url: 'https://murderpedia.org',
    strengths: 'Comprehensive database of serial killers worldwide, strong SEO authority, massive content library',
    weaknesses: 'Outdated design, no interactive features, poor mobile experience, no community features',
    opportunity: 'Modern UX, interactive maps/timelines, community engagement, better content organization',
    domain_authority: 55,
    traffic_estimate: '500K/month'
  },
  {
    name: 'Crime Museum',
    url: 'https://www.crimemuseum.org',
    strengths: 'Educational focus, well-organized categories, museum authority, media partnerships',
    weaknesses: 'Limited interactivity, no user accounts, no personalization, thin content on individual cases',
    opportunity: 'Deep-dive case pages, user collections, personalized recommendations, richer case data',
    domain_authority: 48,
    traffic_estimate: '200K/month'
  },
  {
    name: 'The Charley Project',
    url: 'https://charleyproject.org',
    strengths: 'Missing persons focus, regularly updated, volunteer-driven, comprehensive case files',
    weaknesses: 'Narrow focus (missing persons only), basic design, no analytics/visualizations',
    opportunity: 'Broader scope covering serial killers + cold cases, data visualizations, interactive maps',
    domain_authority: 42,
    traffic_estimate: '150K/month'
  },
  {
    name: 'Radford University Serial Killer Database',
    url: 'https://www.radford.edu/content/cjus/home/serial-killer-information-center.html',
    strengths: 'Academic authority, research-backed data, scholarly credibility',
    weaknesses: 'Very difficult to access, not user-friendly, behind academic walls, no public browsing',
    opportunity: 'Make research-grade data accessible to general public with better UX',
    domain_authority: 70,
    traffic_estimate: '50K/month'
  },
  {
    name: 'Serial Killer Calendar',
    url: 'https://serialkillercalendar.com',
    strengths: 'Unique angle (timeline/calendar format), active community, regular content',
    weaknesses: 'Niche focus, limited depth per case, commercialized with products',
    opportunity: 'Deeper case analysis, free access, better search, no paywall on content',
    domain_authority: 35,
    traffic_estimate: '80K/month'
  },
  {
    name: 'Oxygen True Crime',
    url: 'https://www.oxygen.com/true-crime',
    strengths: 'Major media backing, video content, high production value, celebrity involvement',
    weaknesses: 'Entertainment-focused not educational, ad-heavy, shallow case coverage, paywalled content',
    opportunity: 'Educational depth, ad-free experience, community-driven research, data-first approach',
    domain_authority: 80,
    traffic_estimate: '2M/month'
  }
]

const GAPS = [
  { topic: 'Victim advocacy and support resources', status: 'Missing', page: '', priority: 'High' },
  { topic: 'Cold case investigation methodology explainer', status: 'Missing', page: '', priority: 'High' },
  { topic: 'How to submit tips on cold cases', status: 'Missing', page: '', priority: 'High' },
  { topic: 'Serial killer psychology and behavioral analysis', status: 'Partial', page: '/phase1/evidence', priority: 'High' },
  { topic: 'State-by-state unsolved cases directory', status: 'Partial', page: '/phase1/map', priority: 'Medium' },
  { topic: 'True crime documentary reviews and ratings', status: 'Partial', page: '/phase1/documentaries', priority: 'Medium' },
  { topic: 'Missing persons awareness and resources', status: 'Missing', page: '', priority: 'High' },
  { topic: 'Crime prevention education content', status: 'Missing', page: '', priority: 'Medium' },
  { topic: 'Historical crime statistics and trends', status: 'Partial', page: '/projects/crime-statistics', priority: 'Medium' },
  { topic: 'Forensic science explainers for public', status: 'Missing', page: '', priority: 'Medium' },
  { topic: 'Case comparison and pattern analysis tools', status: 'Partial', page: '/phase1/related-cases', priority: 'Low' },
  { topic: 'True crime book recommendations and reviews', status: 'Missing', page: '', priority: 'Low' },
  { topic: 'Podcast episode companion guides', status: 'Missing', page: '', priority: 'Low' },
  { topic: 'Glossary of criminal justice terms', status: 'Covered', page: '/phase1/explainers', priority: 'Low' },
  { topic: 'Interactive crime mapping by decade', status: 'Partial', page: '/phase1/map', priority: 'Medium' },
]

async function main() {
  let connection
  try {
    console.log('Seeding SEO Research data for Denick (site_id=3)...\n')
    connection = await pool.getConnection()

    // Insert keywords
    let kwCount = 0
    for (const kw of KEYWORDS) {
      await connection.query(
        `INSERT INTO seo_keywords (site_id, keyword, volume, difficulty, intent, page) VALUES (?, ?, ?, ?, ?, ?)`,
        [SITE_ID, kw.keyword, kw.volume, kw.difficulty, kw.intent, kw.page]
      )
      kwCount++
    }
    console.log(`  Keywords: ${kwCount} inserted`)

    // Insert competitors
    let compCount = 0
    for (const c of COMPETITORS) {
      await connection.query(
        `INSERT INTO seo_competitors (site_id, name, url, strengths, weaknesses, opportunity, domain_authority, traffic_estimate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [SITE_ID, c.name, c.url, c.strengths, c.weaknesses, c.opportunity, c.domain_authority, c.traffic_estimate]
      )
      compCount++
    }
    console.log(`  Competitors: ${compCount} inserted`)

    // Insert gaps
    let gapCount = 0
    for (const g of GAPS) {
      await connection.query(
        `INSERT INTO seo_gaps (site_id, topic, status, page, priority) VALUES (?, ?, ?, ?, ?)`,
        [SITE_ID, g.topic, g.status, g.page, g.priority]
      )
      gapCount++
    }
    console.log(`  Content Gaps: ${gapCount} inserted`)

    console.log(`\nDone! Total: ${kwCount + compCount + gapCount} records seeded.`)
    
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
